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

export function generateAllTextures(scene: Phaser.Scene): void {
  // 1. Human Engineer (56x84) — 中鋼藍作業服 + 領口白內搭 + 口袋原子筆 + 識別證掛繩 + 卡其褲 + 機械鍵盤
  makeCanvasTex(scene, 'form_human', 56, 84, (ctx) => {
    // Outline shadow / hair
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(16, 3, 24, 9);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 7, 28, 7);
    ctx.fillStyle = '#334155';
    ctx.fillRect(18, 5, 16, 3); // hair highlight

    // Head & Face
    ctx.fillStyle = '#f3c6a5';
    ctx.fillRect(16, 12, 24, 17);
    ctx.fillStyle = '#e2ac87';
    ctx.fillRect(16, 25, 24, 4); // jaw shadow
    // Tired dark circles & Glasses
    ctx.fillStyle = '#475569';
    ctx.fillRect(19, 17, 8, 6);
    ctx.fillRect(30, 17, 8, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 16, 10, 2);
    ctx.fillRect(29, 16, 10, 2);
    ctx.fillRect(28, 18, 2, 2); // bridge
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(20, 18, 5, 3);
    ctx.fillRect(31, 18, 5, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(21, 18, 2, 1);
    ctx.fillRect(32, 18, 2, 1);
    // Mouth
    ctx.fillStyle = '#9a5b47';
    ctx.fillRect(25, 25, 7, 2);

    // White undershirt collar + lanyard
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(22, 29, 12, 5);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(23, 30, 2, 16);
    ctx.fillRect(31, 30, 2, 16);

    // CSC Light Blue Work Shirt (中鋼淺藍襯衫 + 陰影 + 高光)
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(12, 31, 32, 24);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(16, 31, 24, 22);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(18, 32, 18, 4); // shoulder highlight
    // Left arm & hand holding keyboard
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(7, 32, 6, 16);
    ctx.fillStyle = '#f3c6a5';
    ctx.fillRect(7, 48, 6, 5);
    // Right arm
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(43, 32, 7, 16);
    ctx.fillStyle = '#f3c6a5';
    ctx.fillRect(44, 48, 6, 5);
    // Mechanical Keyboard weapon in front/right hand
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(38, 44, 17, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(40, 46, 3, 2);
    ctx.fillRect(44, 46, 3, 2);
    ctx.fillRect(48, 46, 5, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(40, 50, 4, 2); // ESC key

    // Shirt pocket + pens + CSC ID Badge
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(16, 38, 9, 9);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(18, 35, 2, 4); // red pen
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(20, 35, 2, 4); // silver pen
    // ID Badge
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(28, 42, 9, 11);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(29, 43, 7, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(30, 48, 5, 3);

    // Belt + Buckle
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(13, 54, 30, 4);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(25, 54, 6, 4);

    // Khaki Pants (with fold shading)
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(14, 58, 12, 18);
    ctx.fillRect(30, 58, 12, 18);
    ctx.fillStyle = '#a68a57';
    ctx.fillRect(14, 58, 3, 18);
    ctx.fillRect(30, 58, 3, 18);
    ctx.fillRect(16, 66, 9, 2); // knee crease
    ctx.fillRect(32, 66, 9, 2);

    // Safety Shoes
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(12, 76, 15, 7);
    ctx.fillRect(29, 76, 15, 7);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(13, 76, 11, 2);
    ctx.fillRect(30, 76, 11, 2);
  });

  // 2. Ox Form (80x94) — 社畜蠻牛：巨大尖角、爆衣中鋼藍襯衫、肩扛閃爍伺服器機櫃、卡其褲流蘇
  makeCanvasTex(scene, 'form_ox', 80, 94, (ctx) => {
    // Curved Horns
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(10, 8, 10, 6);
    ctx.fillRect(60, 8, 10, 6);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(16, 12, 8, 8);
    ctx.fillRect(56, 12, 8, 8);

    // Ox Head & Snout
    ctx.fillStyle = '#5c2808';
    ctx.fillRect(24, 10, 32, 22);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(27, 12, 26, 18);
    // Angry glowing eyes
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(30, 17, 6, 4);
    ctx.fillRect(44, 17, 6, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(32, 18, 2, 2);
    ctx.fillRect(46, 18, 2, 2);
    // Nose + Gold Nose Ring
    ctx.fillStyle = '#92400e';
    ctx.fillRect(31, 24, 18, 8);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(36, 29, 8, 5);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(38, 29, 4, 2);

    // Server Rack strapped to back
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 24, 18, 40);
    ctx.fillStyle = '#334155';
    ctx.fillRect(6, 26, 14, 36);
    // Server blades & LEDs
    for (let y = 29; y < 58; y += 7) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(8, y, 10, 4);
      ctx.fillStyle = y % 14 === 1 ? '#22c55e' : '#f59e0b';
      ctx.fillRect(9, y + 1, 3, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(14, y + 1, 2, 2);
    }

    // Muscular Ripped CSC Blue Shirt
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(19, 32, 44, 31);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(23, 32, 36, 28);
    // Chest muscle highlights
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(25, 35, 14, 10);
    ctx.fillRect(42, 35, 14, 10);
    // Hanging ID Badge
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(46, 40, 10, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(48, 42, 6, 3);
    // Muscular Arms
    ctx.fillStyle = '#78350f';
    ctx.fillRect(62, 33, 13, 24);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(62, 33, 12, 8); // torn sleeve
    ctx.fillStyle = '#5c2808';
    ctx.fillRect(63, 55, 12, 9); // fist

    // Belt + Ripped Khaki Pants
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(21, 62, 40, 5);
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(21, 67, 17, 20);
    ctx.fillRect(43, 67, 17, 20);
    ctx.fillStyle = '#a68a57';
    ctx.fillRect(21, 67, 5, 20);
    ctx.fillRect(43, 67, 5, 20);
    // Hooves / Heavy Boots
    ctx.fillStyle = '#111827';
    ctx.fillRect(19, 87, 20, 7);
    ctx.fillRect(42, 87, 20, 7);
  });

  // 3. Horse Form (86x72) — 趕打卡駿馬：肌肉馬身 + 中鋼藍工裝馬鞍 + 嘴叼打卡鐘 + 卡其護腿
  makeCanvasTex(scene, 'form_horse', 86, 72, (ctx) => {
    // Flowing Tail
    ctx.fillStyle = '#111827';
    ctx.fillRect(4, 24, 10, 20);
    ctx.fillStyle = '#334155';
    ctx.fillRect(6, 26, 5, 14);

    // Muscular Body
    ctx.fillStyle = '#78350f';
    ctx.fillRect(14, 26, 46, 22);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(17, 27, 40, 16);

    // CSC Blue Saddle + Reflective Stripe + ID Tag
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(24, 24, 26, 17);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(26, 24, 22, 13);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(24, 34, 26, 3); // reflective strip
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(35, 26, 8, 7); // badge

    // Neck & Mane
    ctx.fillStyle = '#78350f';
    ctx.fillRect(52, 11, 16, 22);
    ctx.fillStyle = '#111827';
    ctx.fillRect(47, 11, 6, 18); // mane
    // Head
    ctx.fillStyle = '#92400e';
    ctx.fillRect(57, 8, 22, 14);
    ctx.fillRect(67, 12, 14, 10);
    // Eye & Ear
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(65, 11, 4, 3);
    ctx.fillStyle = '#5c2808';
    ctx.fillRect(58, 3, 5, 6);
    // Timecard Punch in Mouth
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(75, 18, 10, 7);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(77, 20, 6, 2);

    // Khaki Leg Wraps & Hooves
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(18, 48, 8, 17);
    ctx.fillRect(30, 48, 7, 15);
    ctx.fillRect(48, 48, 8, 17);
    ctx.fillRect(58, 46, 7, 16);
    ctx.fillStyle = '#111827';
    ctx.fillRect(17, 65, 10, 6);
    ctx.fillRect(29, 63, 9, 6);
    ctx.fillRect(47, 65, 10, 6);
    ctx.fillRect(57, 62, 9, 6);
  });

  // 4. Dog Form (64x46) — 忠犬工程師：黃色安全帽 + 藍背心 + 紅項圈識別證 + 低身位
  makeCanvasTex(scene, 'form_dog', 64, 46, (ctx) => {
    // Wagging Tail
    ctx.fillStyle = '#b45309';
    ctx.fillRect(3, 14, 8, 6);
    ctx.fillRect(6, 18, 6, 5);

    // Dog Body
    ctx.fillStyle = '#d97706';
    ctx.fillRect(10, 18, 32, 16);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(12, 19, 28, 10);

    // CSC Blue Vest + Reflective Band
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(16, 18, 20, 15);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(18, 19, 16, 6);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(16, 28, 20, 2);

    // Head
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(38, 12, 20, 16);
    ctx.fillRect(52, 17, 9, 9); // snout
    ctx.fillStyle = '#111827';
    ctx.fillRect(58, 17, 4, 3); // nose
    ctx.fillRect(47, 16, 3, 3); // eye
    // Happy Tongue
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(53, 25, 4, 6);

    // Yellow Safety Helmet
    ctx.fillStyle = '#facc15';
    ctx.fillRect(37, 4, 21, 9);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(40, 5, 12, 3);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(36, 11, 24, 3); // brim

    // Red Collar & ID Tag
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(37, 25, 6, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(38, 29, 5, 5);

    // Khaki Paws / Legs
    ctx.fillStyle = '#c2a673';
    ctx.fillRect(13, 34, 7, 10);
    ctx.fillRect(23, 34, 6, 10);
    ctx.fillRect(36, 34, 7, 10);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(13, 42, 8, 4);
    ctx.fillRect(23, 42, 7, 4);
    ctx.fillRect(36, 42, 8, 4);
  });

  // Enemy: PM (50x78)
  makeCanvasTex(scene, 'enemy_pm', 50, 78, (ctx) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(14, 4, 22, 8);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(15, 12, 20, 15);
    // Smug glasses
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(17, 16, 7, 4);
    ctx.fillRect(27, 16, 7, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(19, 17, 3, 2);
    ctx.fillRect(29, 17, 3, 2);
    // Red Polo + White Tie
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(11, 27, 28, 26);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(14, 28, 22, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(22, 28, 6, 18);
    // Tablet in hand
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
    // Jammed crumpled paper sticking out top
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(16, 4, 30, 14);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(20, 7, 18, 2);
    ctx.fillRect(22, 11, 14, 2);
    // Printer body
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(6, 16, 50, 34);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(8, 18, 46, 10);
    // Output slot
    ctx.fillStyle = '#334155';
    ctx.fillRect(14, 28, 34, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 32, 26, 6);
    // Error LED & LCD
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(46, 20, 6, 6);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(12, 20, 12, 5);
    // Rubber feet
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(10, 50, 10, 6);
    ctx.fillRect(42, 50, 10, 6);
  });

  // Enemy: Audit Knight (60x84)
  makeCanvasTex(scene, 'enemy_audit', 60, 84, (ctx) => {
    // Helmet
    ctx.fillStyle = '#475569';
    ctx.fillRect(16, 6, 28, 20);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(18, 8, 24, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(20, 15, 20, 4); // glowing visor
    // Heavy Armor
    ctx.fillStyle = '#475569';
    ctx.fillRect(12, 26, 36, 32);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(16, 28, 28, 12);
    // Security Shield with padlock icon
    ctx.fillStyle = '#eab308';
    ctx.fillRect(3, 26, 12, 34);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(5, 28, 8, 30);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(7, 39, 4, 6);
    // Legs & Greaves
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
    // Ghostly ragged bottom
    ctx.fillRect(10, 42, 8, 10);
    ctx.fillRect(22, 42, 8, 12);
    ctx.fillRect(34, 42, 8, 10);
    // Urgent Red Stamp + Eyes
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

    // Top Dual Tape Reels
    for (const rx of [44, 104]) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx - 18, 30, 36, 36);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(rx - 12, 36, 24, 24);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(rx - 4, 44, 8, 8);
    }

    // Angry CRT Screen
    ctx.fillStyle = '#022c22';
    ctx.fillRect(28, 76, 92, 50);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(42, 90, 18, 11);
    ctx.fillRect(88, 90, 18, 11);
    ctx.fillRect(50, 110, 48, 6);

    // Blinkenlights panel
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#22c55e';
      ctx.fillRect(30 + i * 12, 136, 8, 8);
    }

    // Cooling vents
    ctx.fillStyle = '#0f172a';
    for (let y = 152; y <= 170; y += 6) {
      ctx.fillRect(30, y, 88, 3);
    }
  });

  // Soul Orb: Iced Americano (32x38)
  makeCanvasTex(scene, 'orb_coffee', 32, 38, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(18, 2, 4, 10); // straw
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(6, 10, 20, 5); // lid
    ctx.fillStyle = '#451a03';
    ctx.fillRect(7, 15, 18, 20);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(9, 16, 14, 8);
    // Ice cubes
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
    ctx.fillRect(14, 8, 6, 5); // RJ45 plug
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
    // 1: Old linoleum floor with bevel & grout
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(1, 1, 30, 5);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 1, 32);
    ctx.fillRect(15, 6, 2, 26);

    // 2: Subfloor concrete
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(32, 0, 32, 32);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(35, 5, 11, 7);
    ctx.fillRect(50, 17, 10, 10);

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

    // 4: Overhead AC duct with warning stripes & rivets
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
