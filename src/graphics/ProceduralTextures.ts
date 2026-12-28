import Phaser from 'phaser';

function makeCanvasTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx, w, h);
  tex.refresh();
}

function makeSheetTex(
  scene: Phaser.Scene,
  key: string,
  fw: number,
  fh: number,
  frames: number,
  drawFrame: (ctx: CanvasRenderingContext2D, frame: number, ox: number) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, fw * frames, fh);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < frames; i++) {
    drawFrame(ctx, i, i * fw);
  }
  tex.refresh();
  for (let i = 0; i < frames; i++) {
    tex.add(i, 0, i * fw, 0, fw, fh);
  }
}

export function generateAllTextures(scene: Phaser.Scene): void {
  // 1. Human Engineer Sheet (84x112 x 12 frames) — 7-head-tall 16-bit Altered Beast proportions
  // 0-1: idle | 2-5: run | 6: jump up | 7: fall | 8-9: attack | 10-11: kneel & crawl
  makeSheetTex(scene, 'form_human', 84, 112, 12, (ctx, f, ox) => {
    if (f === 10 || f === 11) {
      // === 悲催跪地爬行 (等比例頭身: 頭20x16, 軀幹38x20, 高度50px) ===
      const step = f === 11 ? 5 : -5;
      const headBob = f === 11 ? 2 : 0;

      // Tears / sweat
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 56, 63 + headBob, 3, 5);
      ctx.fillRect(ox + 75, 69 + headBob, 3, 4);

      // Head (20x16)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 54, 60 + headBob, 21, 7);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(ox + 55, 66 + headBob, 20, 14);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 64, 69 + headBob, 9, 4);
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(ox + 65, 70 + headBob, 7, 2);
      ctx.fillStyle = '#9a5b47';
      ctx.fillRect(ox + 65, 77 + headBob, 6, 2);

      // Hunched CSC Light-Blue Torso
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(ox + 18, 66, 38, 20);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(ox + 20, 67, 34, 15);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(ox + 22, 67, 26, 4);
      // Lanyard & ID Badge
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(ox + 48, 82, 2, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 45, 91, 8, 9);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ox + 46, 92, 6, 2);

      // Keyboard on back
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ox + 22, 60, 22, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ox + 24, 62, 4, 2);

      // Kneeling Khaki Legs
      ctx.fillStyle = '#a68a57';
      ctx.fillRect(ox + 12, 74, 14, 24);
      ctx.fillStyle = '#c2a673';
      ctx.fillRect(ox + 12 + step, 92, 18, 12);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(ox + 3 + step, 101, 13, 9);

      // Crawling Arms
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(ox + 48 - step, 84, 8, 18);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(ox + 48 - step, 102, 10, 8);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(ox + 58 + step, 84, 8, 18);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(ox + 58 + step, 102, 10, 8);
      return;
    }

    // 7-head-tall heroic fighter stance centered in 84px width (cx = ox + 16)
    const cx = ox + 16;
    const isJump = f === 6;
    const isFall = f === 7;
    const bob = isJump ? -6 : isFall ? 3 : f === 1 || f === 3 || f === 5 ? 2 : 0;
    const legMap: Record<number, [number, number]> = {
      0: [-4, 4],
      1: [-4, 4],
      2: [-10, 10],
      3: [-3, 3],
      4: [10, -10],
      5: [3, -3],
      6: [5, -6],
      7: [-6, 6],
      8: [-6, 4],
      9: [7, -6],
    };
    const [lLeg, rLeg] = legMap[f] ?? [0, 0];
    const armSwing = f >= 2 && f <= 5 ? lLeg * 0.6 : 0;
    const atk = f === 9 ? 14 : f === 8 ? -7 : 0;

    // Head (20x16 — realistic 7-head proportion)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx + 16, 4 + bob, 20, 7);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx + 15, 7 + bob, 22, 5);
    ctx.fillStyle = '#f3c6a5';
    ctx.fillRect(cx + 16, 11 + bob, 20, 14);
    ctx.fillStyle = '#e2ac87';
    ctx.fillRect(cx + 16, 22 + bob, 20, 3);
    // Glasses
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx + 19, 14 + bob, 7, 4);
    ctx.fillRect(cx + 28, 14 + bob, 7, 4);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(cx + 20, 15 + bob, 5, 2);
    ctx.fillRect(cx + 29, 15 + bob, 5, 2);
    ctx.fillStyle = '#9a5b47';
    ctx.fillRect(cx + 23, 21 + bob, 6, 2);

    // Neck & White Undershirt Collar
    ctx.fillStyle = '#e2ac87';
    ctx.fillRect(cx + 21, 25 + bob, 10, 4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx + 19, 28 + bob, 14, 5);

    // Broad Muscular Shoulders & Torso (中鋼淺藍工作襯衫 38x32)
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(cx + 7, 30 + bob, 38, 32);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(cx + 11, 30 + bob, 30, 29);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(cx + 12, 31 + bob, 28, 6);
    // Chest shading
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx + 13, 44 + bob, 26, 3);

    // Lanyard + Pocket + ID Badge
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(cx + 21, 30 + bob, 2, 16);
    ctx.fillRect(cx + 29, 30 + bob, 2, 16);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(cx + 12, 38 + bob, 9, 10);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx + 14, 35 + bob, 2, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx + 26, 44 + bob, 9, 11);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(cx + 27, 45 + bob, 7, 3);

    // Back/Left Arm (fighting guard or raised on jump)
    if (isJump || isFall) {
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(cx - 2, 16 + bob, 9, 18);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(cx - 2, 10 + bob, 8, 7);
    } else {
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(cx + 1 + armSwing, 31 + bob, 8, 17);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(cx + 1 + armSwing, 48 + bob, 8, 12);
    }

    // Front/Right Arm + Mechanical Keyboard
    if (isJump) {
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(cx + 44, 14 + bob, 9, 19);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(cx + 45, 8 + bob, 8, 7);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx + 40, 0, 20, 10);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx + 42, 2, 12, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx + 42, 6, 4, 2);
    } else {
      const kx = cx + 40 + atk - armSwing;
      const ky = f === 8 ? 28 : isFall ? 28 + bob : 46 + bob;
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(cx + 43 + atk * 0.5, (isFall ? 22 : 31) + bob, 9, 17);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(cx + 44 + atk * 0.6, (isFall ? 16 : 48) + bob, 8, 11);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(kx, ky, 20, 11);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(kx + 2, ky + 2, 4, 2);
      ctx.fillRect(kx + 7, ky + 2, 4, 2);
      ctx.fillRect(kx + 12, ky + 2, 5, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(kx + 2, ky + 7, 4, 2);
    }

    // Belt
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx + 11, 61 + bob, 30, 5);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(cx + 23, 61 + bob, 6, 5);

    // Muscular Thighs & Calves (卡其褲 66..104)
    const lLift = isJump ? -6 : isFall ? -2 : 0;
    const rLift = isJump ? -18 : isFall ? -8 : 0;
    // Left leg
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(cx + 11 + lLeg, 66 + lLift, 14, 20);
    ctx.fillStyle = '#a68a57';
    ctx.fillRect(cx + 11 + lLeg, 66 + lLift, 4, 20);
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(cx + 12 + lLeg, 86 + lLift, 11, isJump ? 14 : 18);
    // Right leg
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(cx + 27 + rLeg, 66 + rLift, 14, 20);
    ctx.fillStyle = '#a68a57';
    ctx.fillRect(cx + 27 + rLeg, 66 + rLift, 4, 20);
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(cx + 28 + rLeg, 86 + rLift, 11, isJump ? 12 : 18);

    // Safety Shoes
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(cx + 10 + lLeg, (isJump ? 100 : 104) + lLift, 16, 8);
    ctx.fillRect(cx + 27 + rLeg, (isJump ? 98 : 104) + rLift, 16, 8);
  });

  // 2. Ox Form Sheet (96x132 x 8 frames) — Towering Altered-Beast-style muscular brute
  makeSheetTex(scene, 'form_ox', 96, 132, 8, (ctx, f, ox) => {
    const bob = f === 1 || f === 3 || f === 5 ? 2 : 0;
    const legShift = f === 2 ? -8 : f === 4 ? 8 : f === 3 ? -3 : f === 5 ? 3 : 0;
    const armPunch = f === 7 ? 14 : f === 6 ? -6 : 0;

    // Horns
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(ox + 16, 8 + bob, 12, 7);
    ctx.fillRect(ox + 68, 8 + bob, 12, 7);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(ox + 22, 13 + bob, 9, 10);
    ctx.fillRect(ox + 65, 13 + bob, 9, 10);

    // Head (26x24)
    ctx.fillStyle = '#5c2808';
    ctx.fillRect(ox + 35, 11 + bob, 26, 24);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 38, 13 + bob, 20, 20);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 40, 19 + bob, 6, 4);
    ctx.fillRect(ox + 52, 19 + bob, 6, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(ox + 44, 30 + bob, 8, 5);

    // Server Rack on back
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 4, 30 + bob, 20, 52);
    ctx.fillStyle = '#334155';
    ctx.fillRect(ox + 6, 32 + bob, 16, 48);
    for (let y = 36; y < 74; y += 8) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 8, y + bob, 12, 4);
      ctx.fillStyle = (y + f) % 2 === 0 ? '#22c55e' : '#f59e0b';
      ctx.fillRect(ox + 10, y + 1 + bob, 4, 2);
    }

    // Broad Muscular Chest (Ripped CSC Light Blue Shirt)
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(ox + 22, 35 + bob, 52, 42);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(ox + 26, 35 + bob, 44, 38);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(ox + 28, 38 + bob, 18, 14);
    ctx.fillRect(ox + 50, 38 + bob, 18, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 54, 54 + bob, 10, 12);

    // Muscular Arm & Fist
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 73 + armPunch, 36 + bob, 16, 32);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(ox + 73 + armPunch, 36 + bob, 15, 10);
    ctx.fillStyle = '#5c2808';
    ctx.fillRect(ox + 74 + armPunch, 66 + bob, 15, 12);

    // Belt + Muscular Thighs & Calves (Khaki)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 25, 76 + bob, 46, 6);
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(ox + 25 + legShift, 82, 20, 22);
    ctx.fillRect(ox + 51 - legShift, 82, 20, 22);
    ctx.fillStyle = '#a68a57';
    ctx.fillRect(ox + 27 + legShift, 104, 16, 20);
    ctx.fillRect(ox + 53 - legShift, 104, 16, 20);
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 24 + legShift, 124, 22, 8);
    ctx.fillRect(ox + 51 - legShift, 124, 22, 8);
  });

  // 3. Horse Form Sheet (110x88 x 8 frames)
  makeSheetTex(scene, 'form_horse', 110, 88, 8, (ctx, f, ox) => {
    const bob = f === 1 || f === 3 || f === 5 ? 2 : 0;
    const gallop = f === 2 ? -8 : f === 3 ? -3 : f === 4 ? 8 : f === 5 ? 3 : 0;
    const lunge = f === 7 ? 8 : 0;

    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 4, 28 + bob + (f % 2), 12, 24);

    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 16 + lunge, 30 + bob, 60, 28);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(ox + 20 + lunge, 32 + bob, 52, 20);

    // CSC Blue Saddle
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(ox + 30 + lunge, 28 + bob, 32, 20);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(ox + 32 + lunge, 28 + bob, 28, 14);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ox + 30 + lunge, 40 + bob, 32, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 43 + lunge, 31 + bob, 9, 8);

    // Neck & Head
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 68 + lunge, 12 + bob, 18, 28);
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 62 + lunge, 12 + bob, 7, 22);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(ox + 73 + lunge, 9 + bob, 26, 16);
    ctx.fillRect(ox + 85 + lunge, 14 + bob, 16, 11);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 82 + lunge, 13 + bob, 5, 4);
    // Timecard
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 95 + lunge, 21 + bob, 12, 8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 97 + lunge, 24 + bob, 8, 2);

    // Muscular Galloping Legs
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(ox + 22 + gallop, 58, 10, 22);
    ctx.fillRect(ox + 37 - gallop * 0.6, 58, 9, 20);
    ctx.fillRect(ox + 62 - gallop, 58, 10, 22);
    ctx.fillRect(ox + 74 + gallop * 0.6, 56 - (f === 7 ? 10 : 0), 9, 20);
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 21 + gallop, 80, 12, 8);
    ctx.fillRect(ox + 61 - gallop, 80, 12, 8);
  });

  // 4. Dog Form Sheet (86x52 x 8 frames) — sleek low-slung hound (44px hitbox fits under duct!)
  makeSheetTex(scene, 'form_dog', 86, 52, 8, (ctx, f, ox) => {
    const bob = f === 1 || f === 3 || f === 5 ? 1 : 0;
    const paw = f === 2 ? -5 : f === 4 ? 5 : f === 3 ? -2 : f === 5 ? 2 : 0;
    const tailUp = f % 2 === 0 ? -3 : 2;
    const lunge = f === 7 ? 6 : 0;

    ctx.fillStyle = '#b45309';
    ctx.fillRect(ox + 4, 16 + tailUp, 12, 7);
    ctx.fillRect(ox + 9, 21 + bob, 8, 6);

    ctx.fillStyle = '#d97706';
    ctx.fillRect(ox + 15 + lunge, 20 + bob, 42, 18);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(ox + 17 + lunge, 21 + bob, 36, 12);

    ctx.fillStyle = '#2563eb';
    ctx.fillRect(ox + 23 + lunge, 20 + bob, 26, 17);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(ox + 25 + lunge, 21 + bob, 22, 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ox + 23 + lunge, 32 + bob, 26, 3);

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(ox + 53 + lunge, 13 + bob, 22, 18);
    ctx.fillRect(ox + 68 + lunge, 19 + bob, 12, f === 7 ? 12 : 9);
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 76 + lunge, 19 + bob, 5, 4);
    ctx.fillRect(ox + 63 + lunge, 17 + bob, 4, 3);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(ox + 70 + lunge, 28 + bob, 5, f === 1 || f === 7 ? 7 : 5);

    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox + 52 + lunge, 5 + bob, 23, 9);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 55 + lunge, 6 + bob, 14, 3);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(ox + 50 + lunge, 12 + bob, 26, 3);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 51 + lunge, 28 + bob, 7, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 52 + lunge, 32 + bob, 6, 6);

    ctx.fillStyle = '#c2a673';
    ctx.fillRect(ox + 18 + paw, 38, 9, 10);
    ctx.fillRect(ox + 32 - paw * 0.5, 38, 8, 10);
    ctx.fillRect(ox + 49 - paw, 38, 9, 10);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 18 + paw, 47, 10, 5);
    ctx.fillRect(ox + 49 - paw, 47, 10, 5);
  });

  // Enemy: PM (64x106)
  makeCanvasTex(scene, 'enemy_pm', 64, 106, (ctx) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(21, 5, 22, 9);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(22, 14, 20, 16);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(24, 18, 7, 4);
    ctx.fillRect(33, 18, 7, 4);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(14, 31, 36, 34);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(18, 32, 28, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(29, 32, 6, 22);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(46, 46, 13, 18);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(18, 65, 12, 33);
    ctx.fillRect(34, 65, 12, 33);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(17, 98, 14, 8);
    ctx.fillRect(33, 98, 14, 8);
  });

  // Enemy: Jammed Printer (76x68)
  makeCanvasTex(scene, 'enemy_printer', 76, 68, (ctx) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(20, 4, 36, 18);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(25, 8, 22, 3);
    ctx.fillRect(27, 14, 18, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(6, 20, 64, 41);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(10, 23, 56, 12);
    ctx.fillStyle = '#334155';
    ctx.fillRect(18, 36, 40, 14);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(22, 41, 32, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(58, 25, 7, 7);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(14, 25, 14, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(12, 61, 12, 7);
    ctx.fillRect(52, 61, 12, 7);
  });

  // Enemy: Audit Knight (76x114)
  makeCanvasTex(scene, 'enemy_audit', 76, 114, (ctx) => {
    ctx.fillStyle = '#475569';
    ctx.fillRect(23, 6, 30, 22);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(25, 9, 26, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(27, 17, 22, 5);
    ctx.fillStyle = '#475569';
    ctx.fillRect(16, 29, 44, 40);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(20, 32, 36, 15);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(4, 29, 15, 44);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(6, 32, 11, 38);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(9, 47, 5, 8);
    ctx.fillStyle = '#334155';
    ctx.fillRect(20, 69, 14, 36);
    ctx.fillRect(42, 69, 14, 36);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(19, 105, 16, 9);
    ctx.fillRect(41, 105, 16, 9);
  });

  // Enemy: Urgent Ticket Ghost (68x76)
  makeCanvasTex(scene, 'enemy_ticket_ghost', 68, 76, (ctx) => {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(10, 12, 48, 48);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(15, 7, 38, 46);
    ctx.fillRect(12, 54, 11, 14);
    ctx.fillRect(28, 54, 11, 16);
    ctx.fillRect(44, 54, 11, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(22, 22, 8, 8);
    ctx.fillRect(38, 22, 8, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(24, 25, 4, 4);
    ctx.fillRect(40, 25, 4, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(19, 38, 30, 8);
  });

  // Boss: COBOL Legacy Mainframe Colossus (192x256) — Towering 16-bit Arcade Boss
  makeCanvasTex(scene, 'boss_mainframe', 192, 256, (ctx) => {
    // Massive dark chassis
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10, 12, 172, 236);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(18, 20, 156, 220);
    ctx.fillStyle = '#334155';
    ctx.fillRect(26, 28, 140, 204);

    // Top Giant Tape Reels
    for (const rx of [58, 134]) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx - 24, 38, 48, 48);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(rx - 16, 46, 32, 32);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(rx - 6, 56, 12, 12);
    }

    // Angry CRT Terminal Face
    ctx.fillStyle = '#022c22';
    ctx.fillRect(36, 98, 120, 64);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(54, 114, 24, 14);
    ctx.fillRect(114, 114, 24, 14);
    ctx.fillRect(64, 140, 64, 8);

    // Blinkenlights & Warning Panels
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#22c55e';
      ctx.fillRect(36 + i * 12, 174, 8, 10);
    }

    // Tangled Boss Base & Cooling Vents
    ctx.fillStyle = '#0f172a';
    for (let y = 194; y <= 222; y += 8) {
      ctx.fillRect(36, y, 120, 4);
    }
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(20, 232, 152, 8);
  });

  // Soul Orb: Classic Glowing Blue Spirit Capsule / Iced Americano (36x42)
  makeCanvasTex(scene, 'orb_coffee', 36, 42, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(20, 2, 4, 11);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(6, 11, 24, 6);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(8, 17, 20, 22);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(10, 19, 16, 10);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(12, 20, 5, 5);
    ctx.fillRect(19, 22, 5, 5);
  });

  // Projectiles
  makeCanvasTex(scene, 'proj_change_req', 28, 28, (ctx) => {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(3, 3, 22, 22);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(19, 3, 6, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(6, 9, 14, 3);
    ctx.fillRect(6, 16, 11, 3);
  });

  makeCanvasTex(scene, 'proj_toner', 24, 24, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(3, 3, 18, 18);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(6, 6, 12, 12);
    ctx.fillStyle = '#e9d5ff';
    ctx.fillRect(9, 9, 4, 4);
  });

  // Hazards
  makeCanvasTex(scene, 'hazard_forklift', 96, 76, (ctx) => {
    // Mast & Forks
    ctx.fillStyle = '#334155';
    ctx.fillRect(72, 10, 8, 60);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(78, 56, 18, 6);
    // Yellow body
    ctx.fillStyle = '#eab308';
    ctx.fillRect(14, 34, 58, 28);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(18, 36, 48, 12);
    // Roll cage & flashing beacon
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(22, 14, 6, 22);
    ctx.fillRect(52, 14, 6, 22);
    ctx.fillRect(22, 12, 36, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(36, 6, 8, 6);
    // Wheels
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(16, 56, 18, 18);
    ctx.fillRect(52, 56, 18, 18);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(21, 61, 8, 8);
    ctx.fillRect(57, 61, 8, 8);
  });

  makeCanvasTex(scene, 'proj_slag', 24, 24, (ctx) => {
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(3, 3, 18, 18);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(7, 7, 10, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 10, 4, 4);
  });

  // Boss 2: 紫爆廢氣鍋爐巨像 (192x256)
  makeCanvasTex(scene, 'boss_furnace', 192, 256, (ctx) => {
    // Twin smokestack shoulders
    ctx.fillStyle = '#334155';
    ctx.fillRect(20, 6, 30, 56);
    ctx.fillRect(142, 6, 30, 56);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(18, 12, 34, 6);
    ctx.fillRect(140, 12, 34, 6);
    // Massive furnace body
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 52, 160, 194);
    ctx.fillStyle = '#475569';
    ctx.fillRect(24, 60, 144, 178);
    // Glowing purple/orange furnace core
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(42, 82, 108, 74);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(52, 92, 88, 54);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(62, 104, 22, 14); // left eye
    ctx.fillRect(108, 104, 22, 14); // right eye
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(68, 132, 56, 8); // furnace grate mouth
    // Pressure gauges & pipes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(36, 176, 120, 44);
    ctx.fillStyle = '#a855f7';
    for (let x = 44; x < 148; x += 18) {
      ctx.fillRect(x, 184, 10, 28);
    }
  });

  makeCanvasTex(scene, 'hazard_cables', 96, 26, (ctx) => {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 16, 96, 10);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(4, 11, 28, 5);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(28, 9, 32, 5);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(56, 12, 34, 5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(14, 8, 6, 5);
  });

  makeCanvasTex(scene, 'hazard_drip', 16, 28, (ctx) => {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(5, 2, 6, 10);
    ctx.fillRect(3, 10, 10, 14);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(6, 13, 3, 7);
  });

  // Tileset (128x32) — 16-bit carved stone/concrete & office floor look
  makeCanvasTex(scene, 'office_tiles', 128, 32, (ctx) => {
    // 1: Weathered stone-concrete office floor with bright top edge
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 32, 5);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 16, 32, 16);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 1, 32);
    ctx.fillRect(15, 6, 2, 26);

    // 2: Subfloor carved stone blocks
    ctx.fillStyle = '#334155';
    ctx.fillRect(32, 0, 32, 32);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(34, 4, 12, 9);
    ctx.fillRect(49, 17, 12, 11);

    // 3: File stack platform
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(64, 0, 32, 10);
    ctx.fillStyle = '#f5f5f4';
    ctx.fillRect(64, 10, 32, 10);
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(64, 20, 32, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(68, 3, 10, 3);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(82, 13, 9, 3);

    // 4: Overhead AC duct with warning stripes
    ctx.fillStyle = '#334155';
    ctx.fillRect(96, 0, 32, 32);
    ctx.fillStyle = '#475569';
    ctx.fillRect(96, 3, 32, 7);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(96, 26, 32, 6);
    ctx.fillStyle = '#111827';
    ctx.fillRect(100, 26, 8, 6);
    ctx.fillRect(116, 26, 8, 6);
  });
}
