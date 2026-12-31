"""Slice 1x6 white-bg comic sprite strips, remove bg with zero halo/noise, align feet, and pack 7x6 sheet."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

NB_DIR = Path(".scratch/creeper_nb")
OUT_DIR = Path("public/sprites/creeper_man_grid")

ACTIONS = ["idle", "walk", "jump", "attack", "hurt", "ult", "transform"]
COLS = 6
CELL_SIZE = 256
BOTTOM_MARGIN = 12


def find_strip_file(action: str) -> Path | None:
    for ext in (".png", ".jpeg", ".jpg", ".webp"):
        p = NB_DIR / f"{action}{ext}"
        if p.exists():
            return p
    return None


def slice_strip_by_components(clean_strip: Image.Image, cols: int = 6) -> list[Image.Image]:
    """Slice a transparent full-strip RGBA image into `cols` frames using connected-component clustering.
    Prevents vertical straight cuts from clipping raised hands or punch arcs that overlap in X.
    """
    arr = np.array(clean_strip)
    h, w, _ = arr.shape
    fg = arr[..., 3] > 20

    # Dilate slightly (5px) so thin outlines/adjacent sparks near a limb group naturally
    grouped = ndimage.binary_dilation(fg, iterations=5)
    lbl, num = ndimage.label(grouped)
    if num < cols:
        return [clean_strip.crop((int(w * i / cols), 0, int(w * (i + 1) / cols), h)) for i in range(cols)]

    sizes = ndimage.sum(fg, lbl, range(1, num + 1))
    # Top `cols` largest components are the `cols` character bodies
    body_ids = sorted(np.argsort(sizes)[::-1][:cols] + 1, key=lambda cid: float(np.where(lbl == cid)[1].mean()))
    body_centroids = []
    for cid in body_ids:
        ys, xs = np.where((lbl == cid) & fg)
        body_centroids.append((float(xs.mean()), float(ys.mean())))

    # Assign every component to its nearest character body (horizontal distance weighted)
    owner = np.zeros((h, w), dtype=np.int32)
    for cid in range(1, num + 1):
        if cid in body_ids:
            idx = body_ids.index(cid) + 1
            owner[lbl == cid] = idx
        else:
            ys, xs = np.where((lbl == cid) & fg)
            if len(xs) == 0:
                continue
            cx, cy = float(xs.mean()), float(ys.mean())
            # Weight X distance more strongly for horizontal strip
            dists = [((cx - bx) ** 2 + 0.25 * (cy - by) ** 2) for (bx, by) in body_centroids]
            idx = int(np.argmin(dists)) + 1
            owner[lbl == cid] = idx

    frames = []
    for idx in range(1, cols + 1):
        mask = (owner == idx) & fg
        ys, xs = np.where(mask)
        if len(xs) == 0:
            frames.append(Image.new("RGBA", (64, h), (0, 0, 0, 0)))
            continue
        x0, x1 = int(xs.min()), int(xs.max()) + 1
        sub_arr = arr[:, x0:x1, :].copy()
        sub_mask = mask[:, x0:x1]
        sub_arr[~sub_mask, 3] = 0
        frames.append(Image.fromarray(sub_arr, "RGBA"))
    return frames


def remove_white_bg_clean(rgb: np.ndarray) -> Image.Image:
    """Flood-fill white exterior + enclosed white pockets, remove JPEG specks, decontaminate edge."""
    h, w, _ = rgb.shape
    f = rgb.astype(np.float32)
    dist_white = np.linalg.norm(255.0 - f, axis=2)
    lum = 0.299 * f[..., 0] + 0.587 * f[..., 1] + 0.114 * f[..., 2]

    # Exterior flood-fill
    is_bg = dist_white < 34.0
    lbl, _ = ndimage.label(is_bg)
    seed = np.zeros((h, w), dtype=bool)
    seed[0, :] = seed[-1, :] = seed[:, 0] = seed[:, -1] = True
    ext_labels = set(np.unique(lbl[seed & is_bg]).tolist()) - {0}
    bg_mask = np.isin(lbl, list(ext_labels))

    # Also remove enclosed pure-white pockets (between legs, arms, or inside lightning/aura loops)
    pocket_cand = (dist_white < 26.0) & (~bg_mask)
    plbl, pnum = ndimage.label(pocket_cand)
    if pnum > 0:
        psizes = ndimage.sum(pocket_cand, plbl, range(1, pnum + 1))
        # Keep tiny white comic highlights (e.g. eye/shoe shine < 35 px); drop real background pockets
        drop_pockets = [i + 1 for i, sz in enumerate(psizes) if sz >= 35]
        bg_mask |= np.isin(plbl, drop_pockets)

    fg_mask = ~bg_mask

    # Drop tiny JPEG compression noise specks (< 16 px) while keeping comic sparks
    comp, num = ndimage.label(fg_mask)
    if num > 0:
        sizes = ndimage.sum(fg_mask, comp, range(1, num + 1))
        keep = [i + 1 for i, sz in enumerate(sizes) if sz >= 16]
        fg_mask = np.isin(comp, keep)

    # Anti-aliased 1px outer fringe + RGB decontamination against white halo
    outer = ndimage.binary_dilation(~fg_mask, iterations=1) & fg_mask
    alpha = np.where(fg_mask, 255, 0).astype(np.uint8)
    bright_edge = outer & (lum > 145.0)
    alpha[bright_edge] = np.clip((242.0 - lum[bright_edge]) / 97.0 * 255.0, 25, 255).astype(np.uint8)

    rgba = np.dstack([rgb, alpha])
    decontam = outer & (lum > 115.0)
    rgba[..., :3][decontam] = (f[decontam] * 0.35).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def find_shoe_bottom_y(img: Image.Image) -> int:
    """Find the bottom-most dark shoe pixel (ignoring bright ground sparks/aura)."""
    arr = np.array(img)
    alpha = arr[..., 3] > 80
    lum = 0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]
    dark = alpha & (lum < 95.0)
    ys, _ = np.where(dark)
    if len(ys) > 0:
        return int(ys.max())
    ys_any, _ = np.where(alpha)
    return int(ys_any.max()) if len(ys_any) > 0 else img.height - 1


def find_fg_bbox(img: Image.Image) -> tuple[int, int, int, int]:
    arr = np.array(img)
    ys, xs = np.where(arr[..., 3] > 20)
    if len(xs) == 0:
        return (0, 0, img.width, img.height)
    return (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)


def make_fallback_hurt(idle_frames: list[Image.Image]) -> list[Image.Image]:
    """Temporary fallback hurt row (knockback tilt) if hurt.png/jpeg is not yet provided."""
    angles = [10.0, 18.0, 14.0, 8.0, 4.0, 0.0]
    out = []
    for idx, ang in enumerate(angles):
        src = idle_frames[idx % len(idle_frames)]
        if abs(ang) < 0.1:
            out.append(src.copy())
        else:
            out.append(src.rotate(ang, resample=Image.BICUBIC, expand=True))
    return out


def main():
    raw_rows: dict[str, list[Image.Image]] = {}
    for action in ACTIONS:
        p = find_strip_file(action)
        if p is None:
            continue
        im = Image.open(p).convert("RGB")
        arr = np.array(im)
        clean_strip = remove_white_bg_clean(arr)
        frames = slice_strip_by_components(clean_strip, COLS)
        raw_rows[action] = frames
        print(f"Sliced {action} from {p.name}: {im.size} -> {len(frames)} frames")

    if "hurt" not in raw_rows and "idle" in raw_rows:
        print("Note: hurt strip not found in .scratch/creeper_nb/; generating temporary fallback hurt row.")
        raw_rows["hurt"] = make_fallback_hurt(raw_rows["idle"])

    # Compute uniform global scale based on idle standing height, clamped so tallest pose fits 256px cell
    idle_heights = [find_fg_bbox(f)[3] - find_fg_bbox(f)[1] for f in raw_rows["idle"]]
    avg_idle_h = float(np.mean(idle_heights))

    # Measure normalized height ratio relative to each strip's own idle/frame0 height
    # Note: attack.jpg is 1344x756 while others are 2986x1280, so each strip needs its own relative scale
    # normalized to its own character height!
    strip_scales: dict[str, float] = {}
    for action, frames in raw_rows.items():
        # Frame 0 (or Frame 5) in every prompt is a grounded/ready pose; use max of grounded frame height
        if action in ("idle", "walk"):
            ref_h = float(np.mean([find_fg_bbox(f)[3] - find_fg_bbox(f)[1] for f in frames]))
        elif action == "attack":
            # Frame 0 and 5 are ready stance
            ref_h = float(np.mean([find_fg_bbox(frames[0])[3] - find_fg_bbox(frames[0])[1],
                                   find_fg_bbox(frames[5])[3] - find_fg_bbox(frames[5])[1]]))
        elif action == "transform":
            ref_h = float(find_fg_bbox(frames[5])[3] - find_fg_bbox(frames[5])[1])
        elif action == "ult":
            # Frame 5 is grounded power stance
            ref_h = float(find_fg_bbox(frames[5])[3] - find_fg_bbox(frames[5])[1])
        elif action == "jump":
            # Frame 0 is crouch, ~82% of standing height; use 1.16x crouch height or check max
            crouch_h = float(find_fg_bbox(frames[0])[3] - find_fg_bbox(frames[0])[1])
            ref_h = crouch_h * 1.16
        else:
            ref_h = float(find_fg_bbox(frames[0])[3] - find_fg_bbox(frames[0])[1])

        # Target standing character height = 192px inside 256x256 cell (leaves headroom for ULT/JUMP!)
        s = 192.0 / max(1.0, ref_h)
        # Ensure no frame in this strip exceeds 240px tall or 244px wide
        max_h = max(find_fg_bbox(f)[3] - find_fg_bbox(f)[1] for f in frames)
        max_w = max(find_fg_bbox(f)[2] - find_fg_bbox(f)[0] for f in frames)
        s = min(s, 238.0 / max(1.0, max_h), 244.0 / max(1.0, max_w))
        strip_scales[action] = s

    num_rows = len(ACTIONS)
    sheet = Image.new("RGBA", (COLS * CELL_SIZE, num_rows * CELL_SIZE), (0, 0, 0, 0))
    header_h = 34
    preview = Image.new("RGBA", (COLS * CELL_SIZE, num_rows * (CELL_SIZE + header_h)), (44, 48, 56, 255))
    draw = ImageDraw.Draw(preview)

    meta_rows = {}
    for r_idx, action in enumerate(ACTIONS):
        frames = raw_rows[action]
        s = strip_scales[action]
        row_y_prev = r_idx * (CELL_SIZE + header_h)
        draw.text((8, row_y_prev + 8), f"{action.upper()} ({COLS} frames)", fill=(235, 240, 245, 255))

        # Ground baseline for airborne strips (jump, ult): use Frame 0 / Frame 5 shoe bottom in strip Y
        if action == "jump":
            ground_y = find_shoe_bottom_y(frames[0])
        elif action == "ult":
            ground_y = find_shoe_bottom_y(frames[5])
        else:
            ground_y = None

        meta_frames = []
        for c_idx, f in enumerate(frames):
            bx0, by0, bx1, by1 = find_fg_bbox(f)
            cropped = f.crop((bx0, by0, bx1, by1))
            nw = max(1, int(round(cropped.width * s)))
            nh = max(1, int(round(cropped.height * s)))
            resized = cropped.resize((nw, nh), Image.LANCZOS)

            cell = Image.new("RGBA", (CELL_SIZE, CELL_SIZE), (0, 0, 0, 0))
            px = (CELL_SIZE - nw) // 2

            if ground_y is not None:
                # Preserve airborne arc relative to ground_y, clamped to cell bounds
                shoe_y_strip = find_shoe_bottom_y(f)
                lift_px = int(round((ground_y - shoe_y_strip) * s))
                shoe_y_in_cropped = int(round((shoe_y_strip - by0) * s))
                py = (CELL_SIZE - BOTTOM_MARGIN - lift_px) - shoe_y_in_cropped
                py = max(2, min(CELL_SIZE - nh - 2, py))
            else:
                shoe_y_strip = find_shoe_bottom_y(f)
                shoe_y_in_cropped = int(round((shoe_y_strip - by0) * s))
                py = (CELL_SIZE - BOTTOM_MARGIN) - shoe_y_in_cropped
                py = max(2, min(CELL_SIZE - nh - 2, py))

            cell.alpha_composite(resized, (px, py))
            sheet.paste(cell, (c_idx * CELL_SIZE, r_idx * CELL_SIZE), cell)

            cx, cy = c_idx * CELL_SIZE, row_y_prev + header_h
            draw.rectangle((cx, cy, cx + CELL_SIZE - 1, cy + CELL_SIZE - 1), fill=(64, 70, 82, 255), outline=(95, 102, 118, 255))
            preview.paste(cell, (cx, cy), cell)
            draw.text((cx + 6, cy + 4), str(c_idx + 1), fill=(210, 215, 225, 255))

            meta_frames.append({"index": c_idx, "x": c_idx * CELL_SIZE, "y": r_idx * CELL_SIZE, "w": CELL_SIZE, "h": CELL_SIZE})

        meta_rows[action] = {"row": r_idx, "frameCount": COLS, "frames": meta_frames}

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_DIR / "spritesheet.png", "PNG", optimize=True)
    preview.save(OUT_DIR / "spritesheet_preview.png", "PNG", optimize=True)
    (OUT_DIR / "spritesheet.json").write_text(
        json.dumps({"cellSize": CELL_SIZE, "cols": COLS, "rows": meta_rows}, indent=2),
        encoding="utf-8",
    )
    print(f"Packed {OUT_DIR / 'spritesheet.png'} ({sheet.size})")


if __name__ == "__main__":
    main()
