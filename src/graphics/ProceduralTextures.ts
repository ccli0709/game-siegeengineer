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
  // 1. Human Engineer Sheet (72x84 x 12 frames):
  // 0-1: idle | 2-5: run | 6: jump up | 7: fall | 8-9: attack | 10-11: kneel & crawl (悲催跪爬)
  makeSheetTex(scene, 'form_human', 72, 84, 12, (ctx, f, ox) => {
    if (f === 10 || f === 11) {
      // === 悲催工程師跪地爬行 (與站立相同頭身比例: 頭22x16, 軀幹30x18, 跪姿高度48px) ===
      const step = f === 11 ? 4 : -4;
      const headBob = f === 11 ? 2 : 0;

      // Sweating / crying tears
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 45, 36 + headBob, 3, 5);
      ctx.fillRect(ox + 64, 42 + headBob, 3, 4);

      // Slumped Head (same ~22x16 scale as standing)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 43, 34 + headBob, 22, 8);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ox + 45, 32 + headBob, 16, 4);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(ox + 44, 41 + headBob, 21, 15);
      ctx.fillStyle = '#e2ac87';
      ctx.fillRect(ox + 44, 53 + headBob, 21, 3);
      // Glasses & miserable eyes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 53, 44 + headBob, 10, 5);
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(ox + 55, 45 + headBob, 7, 3);
      ctx.fillStyle = '#9a5b47';
      ctx.fillRect(ox + 54, 52 + headBob, 7, 2);

      // White collar
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(ox + 40, 44, 5, 10);

      // Horizontal hunched torso (中鋼淺藍上衣 30x18)
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(ox + 14, 42, 30, 18);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(ox + 16, 43, 26, 13);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(ox + 18, 43, 20, 4);
      // Dangling ID Badge on lanyard
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(ox + 37, 56, 2, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 34, 65, 8, 9);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ox + 35, 67, 6, 2);

      // Mechanical Keyboard strapped on back
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ox + 18, 36, 18, 6);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 20, 38, 10, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ox + 31, 38, 3, 2);

      // Khaki pants kneeling (knees touching floor at y=78)
      ctx.fillStyle = '#a68a57';
      ctx.fillRect(ox + 10, 50, 12, 20);
      ctx.fillStyle = '#c2a673';
      ctx.fillRect(ox + 10 + step, 64, 15, 14);
      // Safety shoes trailing behind
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(ox + 2 + step, 74, 12, 8);

      // Hands & arms crawling on floor (y=77..83)
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(ox + 38 - step, 58, 7, 18);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(ox + 38 - step, 76, 9, 6);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(ox + 48 + step, 58, 7, 18);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(ox + 48 + step, 76, 9, 6);
      return;
    }

    // Center upright character in 72px frame (cx offset = +8)
    const cx = ox + 8;
    const isJump = f === 6;
    const isFall = f === 7;
    const bob = isJump ? -5 : isFall ? 2 : f === 1 || f === 3 || f === 5 ? 2 : 0;
    const legOffsets: Record<number, [number, number]> = {
      0: [0, 0],
      1: [0, 0],
      2: [-6, 6],
      3: [-2, 2],
      4: [6, -6],
      5: [2, -2],
      6: [4, -4],
      7: [-4, 4],
      8: [-3, 3],
      9: [5, -4],
    };
    const [lLeg, rLeg] = legOffsets[f] ?? [0, 0];
    const armSwing = f >= 2 && f <= 5 ? lLeg : 0;
    const atkExtend = f === 9 ? 11 : f === 8 ? -6 : 0;

    // Hair & Head
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx + 16, 3 + bob, 24, 9);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx + 14, 7 + bob, 28, 7);
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx + 18, 5 + bob, 16, 3);

    // Face
    ctx.fillStyle = '#f3c6a5';
    ctx.fillRect(cx + 16, 12 + bob, 24, 17);
    ctx.fillStyle = '#e2ac87';
    ctx.fillRect(cx + 16, 25 + bob, 24, 4);
    // Glasses
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx + 19, 17 + bob, 8, 6);
    ctx.fillRect(cx + 30, 17 + bob, 8, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx + 18, 16 + bob, 10, 2);
    ctx.fillRect(cx + 29, 16 + bob, 10, 2);
    ctx.fillRect(cx + 28, 18 + bob, 2, 2);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(cx + 20, 18 + bob, 5, 3);
    ctx.fillRect(cx + 31, 18 + bob, 5, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx + 21, 18 + bob, 2, 1);
    ctx.fillRect(cx + 32, 18 + bob, 2, 1);
    ctx.fillStyle = '#9a5b47';
    ctx.fillRect(cx + 25, 25 + bob, 7, 2);

    // White collar + lanyard
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx + 22, 29 + bob, 12, 5);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(cx + 23, 30 + bob, 2, 16);
    ctx.fillRect(cx + 31, 30 + bob, 2, 16);

    // CSC Light Blue Work Shirt
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(cx + 12, 31 + bob, 32, 24);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(cx + 16, 31 + bob, 24, 22);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(cx + 18, 32 + bob, 18, 4);

    // Left arm (raised high on jump/fall!)
    ctx.fillStyle = '#60a5fa';
    if (isJump || isFall) {
      ctx.fillRect(cx + 3, 18 + bob, 9, 16);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(cx + 3, 13 + bob, 7, 6);
    } else {
      ctx.fillRect(cx + 7 + armSwing * 0.4, 32 + bob, 6, 16);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(cx + 7 + armSwing * 0.4, 48 + bob, 6, 5);
    }

    // Right arm + Mechanical Keyboard
    if (isJump) {
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(cx + 42, 16 + bob, 8, 17);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(cx + 43, 11 + bob, 7, 6);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx + 39, 3 + bob, 17, 10);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx + 41, 5 + bob, 10, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx + 41, 9 + bob, 4, 2);
    } else {
      const kx = cx + 38 + atkExtend - armSwing * 0.4;
      const ky = f === 8 ? 28 : isFall ? 30 + bob : 44 + bob;
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(cx + 42 + atkExtend * 0.5, (isFall ? 24 : 32) + bob, 7, 16);
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(cx + 43 + atkExtend * 0.6, (isFall ? 20 : 48) + bob, 6, 5);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(kx, ky, 17, 10);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(kx + 2, ky + 2, 3, 2);
      ctx.fillRect(kx + 6, ky + 2, 3, 2);
      ctx.fillRect(kx + 10, ky + 2, 5, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(kx + 2, ky + 6, 4, 2);
    }

    // Pocket + Pens + ID Badge
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(cx + 16, 38 + bob, 9, 9);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx + 18, 35 + bob, 2, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(cx + 20, 35 + bob, 2, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx + 28, 42 + bob, 9, 11);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(cx + 29, 43 + bob, 7, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx + 30, 48 + bob, 5, 3);

    // Belt
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx + 13, 54 + bob, 30, 4);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(cx + 25, 54 + bob, 6, 4);

    // Khaki Pants & Safety Shoes (Jump tucks front knee high up!)
    const lLift = isJump ? -4 : isFall ? -2 : 0;
    const rLift = isJump ? -14 : isFall ? -6 : 0;
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(cx + 14 + lLeg, 58 + lLift, 12, isJump ? 15 : 18);
    ctx.fillRect(cx + 30 + rLeg, 58 + rLift, 12, isJump ? 13 : 18);
    ctx.fillStyle = '#a68a57';
    ctx.fillRect(cx + 14 + lLeg, 58 + lLift, 3, isJump ? 15 : 18);
    ctx.fillRect(cx + 30 + rLeg, 58 + rLift, 3, isJump ? 13 : 18);

    ctx.fillStyle = '#1f2937';
    ctx.fillRect(cx + 12 + lLeg, (isJump ? 73 : 76) + lLift, 15, 7);
    ctx.fillRect(cx + 29 + rLeg, (isJump ? 71 : 76) + rLift, 15, 7);
  });

  // 2. Ox Form Sheet (80x94 x 8 frames): 0-1 idle | 2-5 run | 6-7 attack
  makeSheetTex(scene, 'form_ox', 80, 94, 8, (ctx, f, ox) => {
    const bob = f === 1 || f === 3 || f === 5 ? 2 : 0;
    const legShift = f === 2 ? -5 : f === 4 ? 5 : f === 3 ? -2 : f === 5 ? 2 : 0;
    const armPunch = f === 7 ? 10 : f === 6 ? -5 : 0;

    // Horns
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(ox + 10, 8 + bob, 10, 6);
    ctx.fillRect(ox + 60, 8 + bob, 10, 6);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(ox + 16, 12 + bob, 8, 8);
    ctx.fillRect(ox + 56, 12 + bob, 8, 8);

    // Head
    ctx.fillStyle = '#5c2808';
    ctx.fillRect(ox + 24, 10 + bob, 32, 22);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 27, 12 + bob, 26, 18);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 30, 17 + bob, 6, 4);
    ctx.fillRect(ox + 44, 17 + bob, 6, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 32, 18 + bob, 2, 2);
    ctx.fillRect(ox + 46, 18 + bob, 2, 2);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(ox + 31, 24 + bob, 18, 8);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(ox + 36, 29 + bob, 8, 5);

    // Server Rack on back
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 4, 24 + bob, 18, 40);
    ctx.fillStyle = '#334155';
    ctx.fillRect(ox + 6, 26 + bob, 14, 36);
    for (let y = 29; y < 58; y += 7) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 8, y + bob, 10, 4);
      ctx.fillStyle = (y + f) % 2 === 0 ? '#22c55e' : '#f59e0b';
      ctx.fillRect(ox + 9, y + 1 + bob, 3, 2);
    }

    // Ripped CSC Blue Shirt
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(ox + 19, 32 + bob, 44, 31);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(ox + 23, 32 + bob, 36, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 46, 40 + bob, 10, 12);

    // Muscular Arm
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 62 + armPunch, 33 + bob, 13, 24);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(ox + 62 + armPunch, 33 + bob, 12, 8);
    ctx.fillStyle = '#5c2808';
    ctx.fillRect(ox + 63 + armPunch, 55 + bob, 12, 9);

    // Belt + Khaki Pants
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 21, 62 + bob, 40, 5);
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(ox + 21 + legShift, 67, 17, 20);
    ctx.fillRect(ox + 43 - legShift, 67, 17, 20);
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 19 + legShift, 87, 20, 7);
    ctx.fillRect(ox + 42 - legShift, 87, 20, 7);
  });

  // 3. Horse Form Sheet (86x72 x 8 frames): 0-1 idle | 2-5 gallop | 6-7 attack
  makeSheetTex(scene, 'form_horse', 86, 72, 8, (ctx, f, ox) => {
    const bob = f === 1 || f === 3 || f === 5 ? 2 : 0;
    const gallop = f === 2 ? -6 : f === 3 ? -2 : f === 4 ? 6 : f === 5 ? 2 : 0;
    const lunge = f === 7 ? 6 : 0;

    // Tail
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 4, 24 + bob + (f % 2), 10, 20);

    // Body
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 14 + lunge, 26 + bob, 46, 22);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(ox + 17 + lunge, 27 + bob, 40, 16);

    // CSC Blue Saddle
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(ox + 24 + lunge, 24 + bob, 26, 17);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(ox + 26 + lunge, 24 + bob, 22, 13);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ox + 24 + lunge, 34 + bob, 26, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 35 + lunge, 26 + bob, 8, 7);

    // Neck & Head
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 52 + lunge, 11 + bob, 16, 22);
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 47 + lunge, 11 + bob, 6, 18);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(ox + 57 + lunge, 8 + bob, 22, 14);
    ctx.fillRect(ox + 67 + lunge, 12 + bob, 14, 10);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 65 + lunge, 11 + bob, 4, 3);
    // Timecard
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 75 + lunge, 18 + bob, 10, 7);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 77 + lunge, 20 + bob, 6, 2);

    // Galloping Legs
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(ox + 18 + gallop, 48, 8, 17);
    ctx.fillRect(ox + 30 - gallop * 0.6, 48, 7, 15);
    ctx.fillRect(ox + 48 - gallop, 48, 8, 17);
    ctx.fillRect(ox + 58 + gallop * 0.6, 46 - (f === 7 ? 8 : 0), 7, 16);
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 17 + gallop, 65, 10, 6);
    ctx.fillRect(ox + 47 - gallop, 65, 10, 6);
  });

  // 4. Dog Form Sheet (64x46 x 8 frames): 0-1 idle | 2-5 run | 6-7 bite
  makeSheetTex(scene, 'form_dog', 64, 46, 8, (ctx, f, ox) => {
    const bob = f === 1 || f === 3 || f === 5 ? 1 : 0;
    const paw = f === 2 ? -4 : f === 4 ? 4 : f === 3 ? -2 : f === 5 ? 2 : 0;
    const tailUp = f % 2 === 0 ? -2 : 2;
    const lunge = f === 7 ? 5 : 0;

    // Wagging Tail
    ctx.fillStyle = '#b45309';
    ctx.fillRect(ox + 3, 14 + tailUp, 8, 6);
    ctx.fillRect(ox + 6, 18 + bob, 6, 5);

    // Body
    ctx.fillStyle = '#d97706';
    ctx.fillRect(ox + 10 + lunge, 18 + bob, 32, 16);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(ox + 12 + lunge, 19 + bob, 28, 10);

    // CSC Blue Vest
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(ox + 16 + lunge, 18 + bob, 20, 15);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(ox + 18 + lunge, 19 + bob, 16, 6);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ox + 16 + lunge, 28 + bob, 20, 2);

    // Head + Helmet
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(ox + 38 + lunge, 12 + bob, 20, 16);
    ctx.fillRect(ox + 52 + lunge, 17 + bob, 9, f === 7 ? 11 : 9);
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 58 + lunge, 17 + bob, 4, 3);
    ctx.fillRect(ox + 47 + lunge, 16 + bob, 3, 3);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(ox + 53 + lunge, 25 + bob, 4, f === 1 || f === 7 ? 7 : 5);

    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox + 37 + lunge, 4 + bob, 21, 9);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 40 + lunge, 5 + bob, 12, 3);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(ox + 36 + lunge, 11 + bob, 24, 3);

    // Collar + ID
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 37 + lunge, 25 + bob, 6, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 38 + lunge, 29 + bob, 5, 5);

    // Paws
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(ox + 13 + paw, 34, 7, 10);
    ctx.fillRect(ox + 23 - paw * 0.5, 34, 6, 10);
    ctx.fillRect(ox + 36 - paw, 34, 7, 10);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 13 + paw, 42, 8, 4);
    ctx.fillRect(ox + 36 - paw, 42, 8, 4);
  });

  // Enemy: PM (50x78)
  makeCanvasTex(scene, 'enemy_pm', 50, 78, (ctx) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(14, 4, 22, 8);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(15, 12, 20, 15);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(17, 16, 7, 4);
    ctx.fillRect(27, 16, 7, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(19, 17, 3, 2);
    ctx.fillRect(29, 17, 3, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(11, 27, 28, 26);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(14, 28, 22, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(22, 28, 6, 18);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(36, 38, 11, 14);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 53, 9, 21);
    ctx.fillRect(27, 53, 9, 21);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(13, 73, 11, 5);
    ctx.fillRect(26, 73, 11, 5);
  });

  // Enemy: Jammed Printer (62x56)
  makeCanvasTex(scene, 'enemy_printer', 62, 56, (ctx) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(16, 4, 30, 14);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(20, 7, 18, 2);
    ctx.fillRect(22, 11, 14, 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(6, 16, 50, 34);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(8, 18, 46, 10);
    ctx.fillStyle = '#334155';
    ctx.fillRect(14, 28, 34, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 32, 26, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(46, 20, 6, 6);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(12, 20, 12, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(10, 50, 10, 6);
    ctx.fillRect(42, 50, 10, 6);
  });

  // Enemy: Audit Knight (60x84)
  makeCanvasTex(scene, 'enemy_audit', 60, 84, (ctx) => {
    ctx.fillStyle = '#475569';
    ctx.fillRect(16, 6, 28, 20);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(18, 8, 24, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(20, 15, 20, 4);
    ctx.fillStyle = '#475569';
    ctx.fillRect(12, 26, 36, 32);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(16, 28, 28, 12);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(3, 26, 12, 34);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(5, 28, 8, 30);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(7, 39, 4, 6);
    ctx.fillStyle = '#334155';
    ctx.fillRect(16, 58, 11, 22);
    ctx.fillRect(33, 58, 11, 22);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(15, 78, 13, 6);
    ctx.fillRect(32, 78, 13, 6);
  });

  // Enemy: Urgent Ticket Ghost (52x60)
  makeCanvasTex(scene, 'enemy_ticket_ghost', 52, 60, (ctx) => {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(8, 10, 36, 38);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(12, 6, 28, 36);
    ctx.fillRect(10, 42, 8, 10);
    ctx.fillRect(22, 42, 8, 12);
    ctx.fillRect(34, 42, 8, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(17, 18, 6, 6);
    ctx.fillRect(29, 18, 6, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(19, 20, 3, 3);
    ctx.fillRect(31, 20, 3, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(15, 30, 22, 6);
  });

  // Boss: COBOL Legacy Mainframe (148x196)
  makeCanvasTex(scene, 'boss_mainframe', 148, 196, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(8, 10, 132, 180);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 16, 120, 168);
    ctx.fillStyle = '#334155';
    ctx.fillRect(20, 22, 108, 156);

    for (const rx of [44, 104]) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx - 18, 30, 36, 36);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(rx - 12, 36, 24, 24);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(rx - 4, 44, 8, 8);
    }

    ctx.fillStyle = '#022c22';
    ctx.fillRect(28, 76, 92, 50);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(42, 90, 18, 11);
    ctx.fillRect(88, 90, 18, 11);
    ctx.fillRect(50, 110, 48, 6);

    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#22c55e';
      ctx.fillRect(30 + i * 12, 136, 8, 8);
    }

    ctx.fillStyle = '#0f172a';
    for (let y = 152; y <= 170; y += 6) {
      ctx.fillRect(30, y, 88, 3);
    }
  });

  // Soul Orb: Iced Americano (32x38)
  makeCanvasTex(scene, 'orb_coffee', 32, 38, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(18, 2, 4, 10);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(6, 10, 20, 5);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(7, 15, 18, 20);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(9, 16, 14, 8);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(10, 16, 5, 5);
    ctx.fillRect(17, 18, 5, 5);
  });

  // Projectiles
  makeCanvasTex(scene, 'proj_change_req', 26, 26, (ctx) => {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(3, 3, 20, 20);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(17, 3, 6, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(6, 8, 12, 3);
    ctx.fillRect(6, 14, 10, 3);
  });

  makeCanvasTex(scene, 'proj_toner', 22, 22, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(3, 3, 16, 16);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(6, 6, 10, 10);
    ctx.fillStyle = '#e9d5ff';
    ctx.fillRect(8, 8, 4, 4);
  });

  // Hazards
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

  // Tileset (128x32)
  makeCanvasTex(scene, 'office_tiles', 128, 32, (ctx) => {
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(1, 1, 30, 5);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 1, 32);
    ctx.fillRect(15, 6, 2, 26);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(32, 0, 32, 32);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(35, 5, 11, 7);
    ctx.fillRect(50, 17, 10, 10);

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
