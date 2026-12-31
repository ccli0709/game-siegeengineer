"""Procedural 2D skeletal rig renderer for Creeper Engineer 7x12 sprite sheet."""
import json
import math
import os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

PARTS_DIR = Path(".scratch/creeper_rig/parts")
OUT_DIR = Path("public/sprites/creeper_man_grid")

CELL_SIZE = 256
COLS = 12
STAGE_W, STAGE_H = 1040, 1260
# Character rest foot Y in original ref coords is ~1048, center X ~245
STAGE_CX = 520
STAGE_OX = STAGE_CX - 245  # offset to place character X=245 at stage center
STAGE_OY = 80              # top padding in stage
FOOT_Y_STAGE = STAGE_OY + 1048  # ~1128 -> plenty of room below for bent/dropped feet
# Fixed uniform scale so rest height (~884px) fits comfortably in 256x256 with 14px bottom margin
UNIFORM_SCALE = 212.0 / 884.0
BOTTOM_MARGIN = 14


def rot_pt(pt: tuple[float, float], origin: tuple[float, float], deg_ccw: float) -> tuple[float, float]:
    """Rotate point around origin by deg_ccw (matches PIL.Image.rotate)."""
    rad = math.radians(deg_ccw)
    dx = pt[0] - origin[0]
    dy = pt[1] - origin[1]
    c, s = math.cos(rad), math.sin(rad)
    return (origin[0] + dx * c + dy * s, origin[1] - dx * s + dy * c)


def blit_part(
    canvas: Image.Image,
    part_img: Image.Image,
    pivot_local: tuple[float, float],
    target_pos: tuple[float, float],
    deg_ccw: float,
):
    """Rotate part around pivot_local and composite onto canvas at target_pos."""
    if abs(deg_ccw) < 0.05:
        x = int(round(target_pos[0] - pivot_local[0]))
        y = int(round(target_pos[1] - pivot_local[1]))
        canvas.alpha_composite(part_img, (x, y))
        return

    w, h = part_img.size
    # Pad to bounding-circle radius around pivot_local so rotation at ANY angle never clips
    cx, cy = pivot_local
    r = int(math.ceil(math.hypot(max(cx, w - cx), max(cy, h - cy)))) + 6
    padded = Image.new("RGBA", (r * 2, r * 2), (0, 0, 0, 0))
    padded.paste(part_img, (int(round(r - cx)), int(round(r - cy))))
    rotated = padded.rotate(deg_ccw, resample=Image.BICUBIC, expand=False)
    x = int(round(target_pos[0] - r))
    y = int(round(target_pos[1] - r))
    canvas.alpha_composite(rotated, (x, y))


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def eval_keyframes(kfs: list[tuple[float, dict]], t: float) -> dict:
    """Linear/smoothstep interpolation over keyframe list [(t0, dict), ...]."""
    if t <= kfs[0][0]:
        return dict(kfs[0][1])
    if t >= kfs[-1][0]:
        return dict(kfs[-1][1])
    for i in range(len(kfs) - 1):
        t0, d0 = kfs[i]
        t1, d1 = kfs[i + 1]
        if t0 <= t <= t1:
            u = (t - t0) / max(1e-6, t1 - t0)
            # Smoothstep easing
            u = u * u * (3.0 - 2.0 * u)
            keys = set(d0.keys()) | set(d1.keys())
            return {k: lerp(d0.get(k, 0.0), d1.get(k, 0.0), u) for k in keys}
    return dict(kfs[-1][1])


def draw_attack_slash(canvas: Image.Image, progress: float, center: tuple[float, float]):
    """Crisp comic-style cyan punch shockwave arc."""
    if progress <= 0.0 or progress >= 1.0:
        return
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    cx, cy = center
    alpha = int(235 * math.sin(progress * math.pi))
    r = 90 + progress * 95
    # Outer cyan arc + inner white core arc
    bbox = [cx - r, cy - r * 0.72, cx + r, cy + r * 0.72]
    d.arc(bbox, start=-58, end=52, fill=(56, 210, 255, alpha), width=20)
    bbox2 = [cx - r + 12, cy - r * 0.72 + 8, cx + r - 12, cy + r * 0.72 - 8]
    d.arc(bbox2, start=-48, end=42, fill=(235, 252, 255, alpha), width=8)
    # Speed lines
    for dy_off, length in [(-42, 90), (0, 115), (42, 85)]:
        lx = cx + r * 0.65
        d.line([(lx - length, cy + dy_off), (lx, cy + dy_off)], fill=(180, 245, 255, alpha), width=7)
    canvas.alpha_composite(overlay)


def draw_energy_aura(canvas: Image.Image, progress: float, center: tuple[float, float], color_outer: tuple, color_inner: tuple, lightning: bool = False):
    """Crisp comic-style energy burst / electric arcs (no thin messy ovals)."""
    if progress <= 0.0 or progress >= 1.0:
        return
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    cx, cy = center
    alpha = int(225 * math.sin(progress * math.pi))
    c_out = (*color_outer, alpha)
    c_in = (*color_inner, alpha)

    # Dynamic radial energy spikes
    num_spikes = 10
    base_r = 250 + progress * 150
    for i in range(num_spikes):
        ang = math.radians(i * (360 / num_spikes) + progress * 35)
        r0 = base_r * 0.72
        r1 = base_r * (1.08 if i % 2 == 0 else 0.92)
        p0 = (cx + math.cos(ang) * r0, cy + math.sin(ang) * r0 * 1.15)
        p1 = (cx + math.cos(ang) * r1, cy + math.sin(ang) * r1 * 1.15)
        d.line([p0, p1], fill=c_out, width=14)
        d.line([p0, p1], fill=c_in, width=6)

    if lightning:
        # Bold jagged green lightning bolts around body
        for side in (-1, 1):
            bx = cx + side * (175 + progress * 55)
            pts = [
                (bx - side * 20, cy - 260),
                (bx + side * 35, cy - 120),
                (bx - side * 18, cy - 40),
                (bx + side * 42, cy + 120),
                (bx - side * 10, cy + 250),
            ]
            d.line(pts, fill=c_out, width=16, joint="curve")
            d.line(pts, fill=c_in, width=6, joint="curve")
    else:
        # Golden ground shockwave ring
        rw = 210 + progress * 140
        rh = 42 + progress * 22
        gy = FOOT_Y_STAGE - 15
        d.ellipse([cx - rw, gy - rh, cx + rw, gy + rh], outline=c_out, width=14)
        d.ellipse([cx - rw + 8, gy - rh + 4, cx + rw - 8, gy + rh - 4], outline=c_in, width=5)

    canvas.alpha_composite(overlay)


def build_pose_table() -> dict[str, list[dict]]:
    """Define 12-frame pose parameters for each of the 7 animations."""
    rows: dict[str, list[dict]] = {}

    # 0. IDLE: smooth breathing + subtle arm/head sway
    rows["idle"] = []
    for i in range(12):
        ph = 2 * math.pi * i / 12
        rows["idle"].append({
            "dx": 0.0,
            "dy": -6.0 * (0.5 - 0.5 * math.cos(ph)),
            "torso": 1.2 * math.sin(ph),
            "head": 2.2 * math.sin(ph - 0.4),
            "arm_f_u": 3.5 * math.sin(ph),
            "arm_f_l": 4.5 * math.sin(ph - 0.5),
            "arm_b_u": -3.0 * math.sin(ph),
            "arm_b_l": -4.0 * math.sin(ph - 0.5),
            "leg_f_u": 0.0, "leg_f_l": 0.0,
            "leg_b_u": 0.0, "leg_b_l": 0.0,
        })

    # 1. WALK: crisp 2-step cycle
    rows["walk"] = []
    for i in range(12):
        ph = 2 * math.pi * i / 12
        s = math.sin(ph)
        c = math.cos(ph)
        # Knee bends on backswing / lift (negative angle bends shin backward)
        knee_f = -36.0 * max(0.0, -c) - 8.0 * max(0.0, s)
        knee_b = -36.0 * max(0.0, c) - 8.0 * max(0.0, -s)
        rows["walk"].append({
            "dx": 0.0,
            "dy": -14.0 * abs(math.sin(ph)),
            "torso": -6.0 + 2.0 * math.cos(2 * ph),
            "head": 4.0 + 1.5 * math.sin(2 * ph),
            "leg_f_u": 32.0 * s,
            "leg_f_l": knee_f,
            "leg_b_u": -32.0 * s,
            "leg_b_l": knee_b,
            "arm_f_u": -26.0 * s,
            "arm_f_l": 18.0 + 12.0 * max(0.0, -s),
            "arm_b_u": 28.0 * s,
            "arm_b_l": 16.0 + 12.0 * max(0.0, s),
        })

    # 2. JUMP: crouch -> launch -> apex tuck -> land recover
    jump_kfs = [
        (0.00, {"dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0}),
        (0.18, {"dy": 32, "torso": -12, "head": 8, "leg_f_u": 28, "leg_f_l": -48, "leg_b_u": 24, "leg_b_l": -45, "arm_f_u": -28, "arm_f_l": 15, "arm_b_u": -32, "arm_b_l": 15}),
        (0.42, {"dy": -92, "torso": -4, "head": 4, "leg_f_u": 42, "leg_f_l": -55, "leg_b_u": -22, "leg_b_l": -25, "arm_f_u": 122, "arm_f_l": 12, "arm_b_u": -52, "arm_b_l": 24}),
        (0.62, {"dy": -105, "torso": 2, "head": -2, "leg_f_u": 48, "leg_f_l": -62, "leg_b_u": -18, "leg_b_l": -32, "arm_f_u": 130, "arm_f_l": 16, "arm_b_u": -58, "arm_b_l": 28}),
        (0.84, {"dy": 26, "torso": -10, "head": 6, "leg_f_u": 24, "leg_f_l": -42, "leg_b_u": 20, "leg_b_l": -38, "arm_f_u": 20, "arm_f_l": 18, "arm_b_u": -15, "arm_b_l": 15}),
        (1.00, {"dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0}),
    ]
    rows["jump"] = [eval_keyframes(jump_kfs, i / 11.0) for i in range(12)]

    # 3. ATTACK: windup -> lunge punch + cyan shockwave -> recover
    atk_kfs = [
        (0.00, {"dx": 0, "dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0, "fx": 0}),
        (0.20, {"dx": -18, "dy": 14, "torso": 10, "head": -4, "leg_f_u": 10, "leg_f_l": -18, "leg_b_u": -14, "leg_b_l": -14, "arm_f_u": -42, "arm_f_l": 65, "arm_b_u": 28, "arm_b_l": 32, "fx": 0}),
        (0.38, {"dx": 38, "dy": 10, "torso": -15, "head": 10, "leg_f_u": 34, "leg_f_l": -28, "leg_b_u": -32, "leg_b_l": -8, "arm_f_u": 88, "arm_f_l": 4, "arm_b_u": -44, "arm_b_l": 25, "fx": 0.45}),
        (0.56, {"dx": 44, "dy": 8, "torso": -16, "head": 11, "leg_f_u": 36, "leg_f_l": -28, "leg_b_u": -34, "leg_b_l": -8, "arm_f_u": 92, "arm_f_l": 2, "arm_b_u": -48, "arm_b_l": 28, "fx": 0.88}),
        (0.80, {"dx": 14, "dy": 4, "torso": -5, "head": 3, "leg_f_u": 12, "leg_f_l": -10, "leg_b_u": -12, "leg_b_l": -4, "arm_f_u": 32, "arm_f_l": 16, "arm_b_u": -18, "arm_b_l": 10, "fx": 0}),
        (1.00, {"dx": 0, "dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0, "fx": 0}),
    ]
    rows["attack"] = []
    for i in range(12):
        p = eval_keyframes(atk_kfs, i / 11.0)
        p["fx"] = (i - 3) / 4.0 if 3 <= i <= 6 else 0.0
        rows["attack"].append(p)

    # 4. HURT: knockback recoil -> recover
    hurt_kfs = [
        (0.00, {"dx": 0, "dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0}),
        (0.25, {"dx": -34, "dy": -12, "torso": 22, "head": 16, "leg_f_u": 26, "leg_f_l": -22, "leg_b_u": -16, "leg_b_l": -28, "arm_f_u": 55, "arm_f_l": 25, "arm_b_u": -42, "arm_b_l": 35}),
        (0.55, {"dx": -22, "dy": 10, "torso": 12, "head": 8, "leg_f_u": 14, "leg_f_l": -18, "leg_b_u": -12, "leg_b_l": -16, "arm_f_u": 25, "arm_f_l": 18, "arm_b_u": -22, "arm_b_l": 18}),
        (1.00, {"dx": 0, "dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0}),
    ]
    rows["hurt"] = [eval_keyframes(hurt_kfs, i / 11.0) for i in range(12)]

    # 5. ULT: crouch charge -> rising golden uppercut + golden burst -> land
    ult_kfs = [
        (0.00, {"dx": 0, "dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0}),
        (0.24, {"dx": -10, "dy": 28, "torso": -14, "head": 10, "leg_f_u": 26, "leg_f_l": -44, "leg_b_u": 22, "leg_b_l": -42, "arm_f_u": -25, "arm_f_l": 65, "arm_b_u": -20, "arm_b_l": 55}),
        (0.55, {"dx": 22, "dy": -68, "torso": 8, "head": 10, "leg_f_u": 36, "leg_f_l": -48, "leg_b_u": -26, "leg_b_l": -18, "arm_f_u": 148, "arm_f_l": 12, "arm_b_u": -55, "arm_b_l": 30}),
        (0.76, {"dx": 16, "dy": -45, "torso": 5, "head": 6, "leg_f_u": 28, "leg_f_l": -35, "leg_b_u": -20, "leg_b_l": -12, "arm_f_u": 135, "arm_f_l": 15, "arm_b_u": -40, "arm_b_l": 20}),
        (1.00, {"dx": 0, "dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0}),
    ]
    rows["ult"] = []
    for i in range(12):
        p = eval_keyframes(ult_kfs, i / 11.0)
        p["fx"] = (i - 2) / 7.0 if 2 <= i <= 8 else 0.0
        rows["ult"].append(p)

    # 6. TRANSFORM: charge crouch -> green lightning awakening -> empowered stance
    xfm_kfs = [
        (0.00, {"dx": 0, "dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0}),
        (0.28, {"dx": 0, "dy": 22, "torso": -10, "head": -8, "leg_f_u": 20, "leg_f_l": -36, "leg_b_u": 18, "leg_b_l": -34, "arm_f_u": 35, "arm_f_l": 55, "arm_b_u": -35, "arm_b_l": -55}),
        (0.58, {"dx": 0, "dy": -26, "torso": 6, "head": 10, "leg_f_u": 16, "leg_f_l": -12, "leg_b_u": -18, "leg_b_l": -12, "arm_f_u": 115, "arm_f_l": 12, "arm_b_u": -115, "arm_b_l": -12}),
        (0.82, {"dx": 0, "dy": -12, "torso": 4, "head": 6, "leg_f_u": 10, "leg_f_l": -8, "leg_b_u": -12, "leg_b_l": -8, "arm_f_u": 85, "arm_f_l": 14, "arm_b_u": -85, "arm_b_l": -14}),
        (1.00, {"dx": 0, "dy": 0, "torso": 0, "head": 0, "leg_f_u": 0, "leg_f_l": 0, "leg_b_u": 0, "leg_b_l": 0, "arm_f_u": 0, "arm_f_l": 0, "arm_b_u": 0, "arm_b_l": 0}),
    ]
    rows["transform"] = []
    for i in range(12):
        p = eval_keyframes(xfm_kfs, i / 11.0)
        p["fx"] = (i - 2) / 8.0 if 2 <= i <= 9 else 0.0
        rows["transform"].append(p)

    return rows


def render_pose(parts: dict, meta: dict, pose: dict, action: str) -> Image.Image:
    stage = Image.new("RGBA", (STAGE_W, STAGE_H), (0, 0, 0, 0))
    dx, dy = pose.get("dx", 0.0), pose.get("dy", 0.0)
    torso_ang = pose.get("torso", 0.0)

    def g2s(pt):
        return (pt[0] + STAGE_OX + dx, pt[1] + STAGE_OY + dy)

    pelvis_piv = g2s(meta["torso"]["pivot_global"])

    # Compute transformed joint positions on torso
    def torso_child(name: str):
        p_global = g2s(meta[name]["pivot_global"])
        return rot_pt(p_global, pelvis_piv, torso_ang)

    head_pos = torso_child("head")
    sh_b_pos = torso_child("arm_back_upper")
    sh_f_pos = torso_child("arm_front_upper")
    hip_b_pos = torso_child("leg_back_upper")
    hip_f_pos = torso_child("leg_front_upper")

    # Compute elbows & knees
    el_b_rest = g2s(meta["arm_back_lower"]["pivot_global"])
    sh_b_rest = g2s(meta["arm_back_upper"]["pivot_global"])
    el_b_base = (sh_b_pos[0] + (el_b_rest[0] - sh_b_rest[0]), sh_b_pos[1] + (el_b_rest[1] - sh_b_rest[1]))
    el_b_pos = rot_pt(el_b_base, sh_b_pos, torso_ang + pose.get("arm_b_u", 0.0))

    el_f_rest = g2s(meta["arm_front_lower"]["pivot_global"])
    sh_f_rest = g2s(meta["arm_front_upper"]["pivot_global"])
    el_f_base = (sh_f_pos[0] + (el_f_rest[0] - sh_f_rest[0]), sh_f_pos[1] + (el_f_rest[1] - sh_f_rest[1]))
    el_f_pos = rot_pt(el_f_base, sh_f_pos, torso_ang + pose.get("arm_f_u", 0.0))

    kn_b_rest = g2s(meta["leg_back_lower"]["pivot_global"])
    hip_b_rest = g2s(meta["leg_back_upper"]["pivot_global"])
    kn_b_base = (hip_b_pos[0] + (kn_b_rest[0] - hip_b_rest[0]), hip_b_pos[1] + (kn_b_rest[1] - hip_b_rest[1]))
    kn_b_pos = rot_pt(kn_b_base, hip_b_pos, pose.get("leg_b_u", 0.0))

    kn_f_rest = g2s(meta["leg_front_lower"]["pivot_global"])
    hip_f_rest = g2s(meta["leg_front_upper"]["pivot_global"])
    kn_f_base = (hip_f_pos[0] + (kn_f_rest[0] - hip_f_rest[0]), hip_f_pos[1] + (kn_f_rest[1] - hip_f_rest[1]))
    kn_f_pos = rot_pt(kn_f_base, hip_f_pos, pose.get("leg_f_u", 0.0))

    # Draw behind-body aura for ult/transform
    fx = pose.get("fx", 0.0)
    if action == "ult" and fx > 0.0:
        draw_energy_aura(stage, fx, (pelvis_piv[0], pelvis_piv[1] - 60), (255, 196, 30), (255, 250, 190), lightning=False)
    elif action == "transform" and fx > 0.0:
        draw_energy_aura(stage, fx, (pelvis_piv[0], pelvis_piv[1] - 60), (45, 225, 95), (210, 255, 225), lightning=True)

    # Hierarchical draw order
    blit_part(stage, parts["arm_back_lower"], meta["arm_back_lower"]["pivot_local"], el_b_pos, torso_ang + pose.get("arm_b_u", 0.0) + pose.get("arm_b_l", 0.0))
    blit_part(stage, parts["arm_back_upper"], meta["arm_back_upper"]["pivot_local"], sh_b_pos, torso_ang + pose.get("arm_b_u", 0.0))

    blit_part(stage, parts["leg_back_lower"], meta["leg_back_lower"]["pivot_local"], kn_b_pos, pose.get("leg_b_u", 0.0) + pose.get("leg_b_l", 0.0))
    blit_part(stage, parts["leg_back_upper"], meta["leg_back_upper"]["pivot_local"], hip_b_pos, pose.get("leg_b_u", 0.0))

    blit_part(stage, parts["leg_front_lower"], meta["leg_front_lower"]["pivot_local"], kn_f_pos, pose.get("leg_f_u", 0.0) + pose.get("leg_f_l", 0.0))
    blit_part(stage, parts["leg_front_upper"], meta["leg_front_upper"]["pivot_local"], hip_f_pos, pose.get("leg_f_u", 0.0))

    blit_part(stage, parts["torso"], meta["torso"]["pivot_local"], pelvis_piv, torso_ang)

    blit_part(stage, parts["head"], meta["head"]["pivot_local"], head_pos, torso_ang + pose.get("head", 0.0))

    blit_part(stage, parts["arm_front_lower"], meta["arm_front_lower"]["pivot_local"], el_f_pos, torso_ang + pose.get("arm_f_u", 0.0) + pose.get("arm_f_l", 0.0))
    blit_part(stage, parts["arm_front_upper"], meta["arm_front_upper"]["pivot_local"], sh_f_pos, torso_ang + pose.get("arm_f_u", 0.0))

    # Draw foreground punch shockwave for attack
    if action == "attack" and fx > 0.0:
        draw_attack_slash(stage, fx, (sh_f_pos[0] + 150, sh_f_pos[1] - 10))

    # Scale with UNIFORM_SCALE and anchor stage foot baseline to (CELL_SIZE - BOTTOM_MARGIN)
    nw = int(round(STAGE_W * UNIFORM_SCALE))
    nh = int(round(STAGE_H * UNIFORM_SCALE))
    scaled = stage.resize((nw, nh), Image.LANCZOS)

    cell = Image.new("RGBA", (CELL_SIZE, CELL_SIZE), (0, 0, 0, 0))
    foot_scaled_y = int(round(FOOT_Y_STAGE * UNIFORM_SCALE))
    px = (CELL_SIZE - nw) // 2
    py = (CELL_SIZE - BOTTOM_MARGIN) - foot_scaled_y
    cell.alpha_composite(scaled, (px, py))
    return cell


def main():
    meta = json.loads((PARTS_DIR / "rig_meta.json").read_text(encoding="utf-8"))
    parts = {k: Image.open(PARTS_DIR / v["file"]).convert("RGBA") for k, v in meta.items()}

    pose_table = build_pose_table()
    actions = ["idle", "walk", "jump", "attack", "hurt", "ult", "transform"]
    num_rows = len(actions)

    sheet = Image.new("RGBA", (COLS * CELL_SIZE, num_rows * CELL_SIZE), (0, 0, 0, 0))
    header_h = 34
    preview = Image.new("RGBA", (COLS * CELL_SIZE, num_rows * (CELL_SIZE + header_h)), (44, 48, 56, 255))
    draw = ImageDraw.Draw(preview)

    meta_rows = {}
    for r_idx, action in enumerate(actions):
        row_y_prev = r_idx * (CELL_SIZE + header_h)
        draw.text((8, row_y_prev + 8), f"{action.upper()} (12 frames)", fill=(235, 240, 245, 255))
        meta_frames = []
        for c_idx in range(COLS):
            cell = render_pose(parts, meta, pose_table[action][c_idx], action)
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
    print(f"Generated {OUT_DIR / 'spritesheet.png'} ({sheet.size})")


if __name__ == "__main__":
    main()
