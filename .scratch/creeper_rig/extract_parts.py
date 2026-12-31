"""Extract, clean, and joint-cap Creeper Engineer parts from Gemini_Generated_Image.png."""
import json
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

OUT_DIR = ".scratch/creeper_rig/parts"
os.makedirs(OUT_DIR, exist_ok=True)

INK = (18, 20, 22, 255)
SHIRT_BLUE = (182, 226, 248, 255)
SHIRT_SHADOW = (145, 200, 232, 255)
SKIN_GREEN = (126, 200, 82, 255)
PANTS_KHAKI = (228, 214, 166, 255)


def remove_white_bg(rgb: np.ndarray) -> Image.Image:
    """Flood-fill white background with smooth dark-ink-preserving anti-aliased edges."""
    h, w, _ = rgb.shape
    f = rgb.astype(np.float32)
    dist_white = np.linalg.norm(255.0 - f, axis=2)
    is_bg = dist_white < 42.0

    lbl, _ = ndimage.label(is_bg)
    seed = np.zeros((h, w), dtype=bool)
    seed[0, :] = seed[-1, :] = seed[:, 0] = seed[:, -1] = True
    bg_labels = set(np.unique(lbl[seed & is_bg]).tolist()) - {0}
    bg_mask = np.isin(lbl, list(bg_labels))
    fg_mask = ~bg_mask

    comp, num = ndimage.label(fg_mask)
    if num > 0:
        sizes = ndimage.sum(fg_mask, comp, range(1, num + 1))
        keep = [i + 1 for i, sz in enumerate(sizes) if sz >= 100]
        fg_mask = np.isin(comp, keep)

    outer = ndimage.binary_dilation(~fg_mask, iterations=1) & fg_mask
    lum = 0.299 * f[..., 0] + 0.587 * f[..., 1] + 0.114 * f[..., 2]

    alpha = np.where(fg_mask, 255, 0).astype(np.uint8)
    bright_outer = outer & (lum > 140.0)
    alpha[bright_outer] = np.clip((245.0 - lum[bright_outer]) / 105.0 * 255.0, 40, 255).astype(np.uint8)

    rgba = np.dstack([rgb, alpha])
    decontam = outer & (lum > 110.0)
    rgba[..., :3][decontam] = (f[decontam] * 0.35).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def paint_joint_cap(part_img: Image.Image, center: tuple[int, int], rx: int, ry: int, fill_color: tuple, outline_w: int = 0) -> Image.Image:
    """Paint an anti-aliased rounded joint cap BEHIND existing part pixels so rotations never show gaps."""
    cap = Image.new("RGBA", part_img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(cap)
    cx, cy = center
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=fill_color, outline=INK if outline_w > 0 else None, width=outline_w)
    # Composite existing part ON TOP of the cap so original artwork & ink lines dominate
    cap.alpha_composite(part_img)
    return cap


def save_part(rgba: np.ndarray, mask: np.ndarray, name: str, pivot: tuple[int, int], cap_fn=None) -> dict:
    """Crop part with padding for joint caps, keep main component, apply cap_fn, and return metadata."""
    part = rgba.copy()
    # Keep only the largest connected component so no stray cut-edge specks float
    comp, num = ndimage.label(mask)
    if num > 1:
        sizes = ndimage.sum(mask, comp, range(1, num + 1))
        best = int(np.argmax(sizes)) + 1
        mask = comp == best
    part[~mask, 3] = 0
    ys, xs = np.where(part[..., 3] > 0)
    pad = 24
    x0 = max(0, int(xs.min()) - pad)
    y0 = max(0, int(ys.min()) - pad)
    x1 = min(part.shape[1], int(xs.max()) + 1 + pad)
    y1 = min(part.shape[0], int(ys.max()) + 1 + pad)
    cropped = Image.fromarray(part[y0:y1, x0:x1], "RGBA")
    local_pivot = [pivot[0] - x0, pivot[1] - y0]
    if cap_fn is not None:
        cropped = cap_fn(cropped, local_pivot)

    # Re-tighten bbox after cap
    arr2 = np.array(cropped)
    ys2, xs2 = np.where(arr2[..., 3] > 0)
    tx0, ty0, tx1, ty1 = int(xs2.min()), int(ys2.min()), int(xs2.max()) + 1, int(ys2.max()) + 1
    tight = cropped.crop((tx0, ty0, tx1, ty1))
    tight.save(os.path.join(OUT_DIR, f"{name}.png"))
    gx0, gy0 = x0 + tx0, y0 + ty0
    return {
        "file": f"{name}.png",
        "bbox": [gx0, gy0, x0 + tx1, y0 + ty1],
        "pivot_global": list(pivot),
        "pivot_local": [pivot[0] - gx0, pivot[1] - gy0],
    }


def main():
    im = Image.open("public/maps/assets/Gemini_Generated_Image.png").convert("RGB")
    arr = np.array(im)
    mid_cols = arr[:, 420:480, :].mean(axis=(0, 2))
    div_x = 420 + int(np.argmin(mid_cols))
    left_rgb = arr[:, : div_x - 6, :]

    clean = remove_white_bg(left_rgb)
    rgba = np.array(clean)
    h, w, _ = rgba.shape
    yy, xx = np.mgrid[0:h, 0:w]
    fg = rgba[..., 3] > 0

    # 1. Head: 3D creeper cube
    head_mask = fg & (yy <= 426) & ~((yy >= 420) & (xx >= 210) & (xx <= 295))
    head_mask |= fg & (yy <= 428) & ((xx < 210) | (xx > 295))

    # 2. Back arm (viewer's left)
    back_arm_bound = xx < (132 - (yy - 450) * 0.14)
    back_arm_region = fg & (yy >= 448) & (yy <= 775) & (back_arm_bound | ((xx < 140) & (yy < 515)))
    arm_back_upper_mask = back_arm_region & (yy <= 596)
    arm_back_lower_mask = back_arm_region & (yy >= 572)

    # 3. Front arm (viewer's right)
    front_arm_bound = xx > (334 + (yy - 450) * 0.12)
    front_arm_region = fg & (yy >= 448) & (yy <= 765) & (front_arm_bound | ((xx > 330) & (yy < 515)))
    arm_front_upper_mask = front_arm_region & (yy <= 604)
    arm_front_lower_mask = front_arm_region & (yy >= 578)

    # 4. Legs
    back_leg_region = fg & (yy >= 660) & (xx < 252) & ~back_arm_region
    leg_back_upper_mask = back_leg_region & (yy <= 865)
    leg_back_lower_mask = back_leg_region & (yy >= 835)

    front_leg_region = fg & (yy >= 660) & (xx >= 242) & ~front_arm_region
    leg_front_upper_mask = front_leg_region & (yy <= 855)
    leg_front_lower_mask = front_leg_region & (yy >= 825)

    # 5. Torso (cleanly trimmed under head outline & above leg splits)
    torso_mask = (
        fg
        & ((yy >= 429) | ((yy >= 418) & (xx >= 210) & (xx <= 295)))
        & (yy <= 730)
        & ~head_mask
        & ~back_arm_region
        & ~front_arm_region
        & ~((yy >= 695) & (xx < 205))
        & ~((yy >= 695) & (xx > 290))
    )

    meta = {}
    meta["head"] = save_part(rgba, head_mask, "head", (248, 420))

    def cap_torso(img, _piv):
        # Seamless pelvis fill at bottom center only (no protruding side ellipses)
        base = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(base)
        w_t, h_t = img.size
        d.ellipse([w_t // 2 - 42, h_t - 62, w_t // 2 + 38, h_t - 18], fill=PANTS_KHAKI)
        base.alpha_composite(img)
        return base

    meta["torso"] = save_part(rgba, torso_mask, "torso", (245, 650), cap_torso)

    meta["arm_back_upper"] = save_part(
        rgba, arm_back_upper_mask, "arm_back_upper", (122, 480),
        lambda img, p: paint_joint_cap(img, (p[0] - 2, p[1] + 10), 22, 26, SHIRT_BLUE, 4),
    )
    meta["arm_back_lower"] = save_part(
        rgba, arm_back_lower_mask, "arm_back_lower", (92, 585),
        lambda img, p: paint_joint_cap(img, (p[0], p[1] + 4), 18, 18, SKIN_GREEN, 0),
    )
    meta["arm_front_upper"] = save_part(
        rgba, arm_front_upper_mask, "arm_front_upper", (342, 485),
        lambda img, p: paint_joint_cap(img, (p[0] + 6, p[1] + 12), 24, 28, SHIRT_BLUE, 4),
    )
    meta["arm_front_lower"] = save_part(
        rgba, arm_front_lower_mask, "arm_front_lower", (382, 592),
        lambda img, p: paint_joint_cap(img, (p[0], p[1] + 4), 18, 18, SKIN_GREEN, 0),
    )
    meta["leg_back_upper"] = save_part(
        rgba, leg_back_upper_mask, "leg_back_upper", (182, 680),
        lambda img, p: paint_joint_cap(img, (p[0], p[1] + 6), 34, 26, PANTS_KHAKI, 0),
    )
    meta["leg_back_lower"] = save_part(
        rgba, leg_back_lower_mask, "leg_back_lower", (158, 848),
        lambda img, p: paint_joint_cap(img, (p[0], p[1]), 30, 28, PANTS_KHAKI, 4),
    )
    meta["leg_front_upper"] = save_part(
        rgba, leg_front_upper_mask, "leg_front_upper", (290, 680),
        lambda img, p: paint_joint_cap(img, (p[0], p[1] + 6), 34, 26, PANTS_KHAKI, 0),
    )
    meta["leg_front_lower"] = save_part(
        rgba, leg_front_lower_mask, "leg_front_lower", (298, 838),
        lambda img, p: paint_joint_cap(img, (p[0] + 6, p[1] - 2), 34, 32, PANTS_KHAKI, 4),
    )

    with open(os.path.join(OUT_DIR, "rig_meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print("Extracted and joint-capped", len(meta), "parts.")


if __name__ == "__main__":
    main()
