import Phaser from 'phaser';
import { ORACLE_POOL } from '../config/oracles';
import { Enemy, type ProjectileSpawn } from '../entities/Enemy';
import { Player, type AttackHitboxEvent } from '../entities/Player';
import { SoundSynth } from '../systems/SoundSynth';
import type { EnemyKind, OracleCard, RunStats, StageId } from '../types/game';

interface ForkliftPatrol {
  sprite: Phaser.Physics.Arcade.Sprite;
  minX: number;
  maxX: number;
  speed: number;
}

interface LockZoneState {
  id: string;
  minX: number;
  maxX: number;
  triggerX: number;
  waves: EnemyKind[][];
  waveIndex: number;
  active: boolean;
  cleared: boolean;
}

export class GameScene extends Phaser.Scene {
  public player!: Player;
  public stageId: StageId = 'stage1_office';
  private groundLayer!: Phaser.Tilemaps.TilemapLayer;
  private enemies!: Phaser.Physics.Arcade.Group;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private orbs!: Phaser.Physics.Arcade.Group;
  private cablesGroup!: Phaser.Physics.Arcade.StaticGroup;
  private dripsGroup!: Phaser.Physics.Arcade.Group;
  private smogGroup!: Phaser.Physics.Arcade.StaticGroup;
  private forkliftGroup!: Phaser.Physics.Arcade.Group;
  private forklifts: ForkliftPatrol[] = [];
  private nextSmogTickAt = 0;

  private lockZones: LockZoneState[] = [];
  private currentLock: LockZoneState | null = null;
  private bossTriggered = false;
  private bossEntity: Enemy | null = null;
  private bossMinX = 3740;
  private bossMaxX = 4480;
  private isTransformPaused = false;
  private transformDim: Phaser.GameObjects.Rectangle | null = null;

  public stats: RunStats = {
    score: 0,
    kills: 0,
    orbsCollected: 0,
    transformations: 0,
    oraclesPicked: [],
    elapsedMs: 0,
    victory: false,
  };

  private startedAt = 0;
  private gameEnded = false;
  private godMode = false;

  constructor() {
    super('GameScene');
  }

  init(data?: { stageId?: StageId; godMode?: boolean }): void {
    this.stageId = data?.stageId ?? 'stage1_office';
    this.godMode = Boolean(import.meta.env.DEV && data?.godMode);
  }

  create(): void {
    this.startedAt = this.time.now;
    this.gameEnded = false;
    this.bossTriggered = false;
    this.bossEntity = null;
    this.currentLock = null;
    this.lockZones = [];
    this.forklifts = [];
    this.nextSmogTickAt = 0;
    this.stats = {
      score: 0,
      kills: 0,
      orbsCollected: 0,
      transformations: 0,
      oraclesPicked: [],
      elapsedMs: 0,
      victory: false,
    };

    const map = this.make.tilemap({ key: this.stageId });
    const tileset = map.addTilesetImage('office_tiles', 'office_tiles');
    if (!tileset) throw new Error('Failed to load office_tiles');

    if (this.stageId === 'stage2_plant') {
      this.drawPlantBackdrop(map.widthInPixels, map.heightInPixels);
    } else {
      this.drawOldOfficeBackdrop(map.widthInPixels, map.heightInPixels);
    }

    const layer = map.createLayer('Ground', tileset, 0, 0);
    if (!layer) throw new Error('Failed to create Ground layer');
    this.groundLayer = layer;
    this.groundLayer.setCollision([1, 2, 4]);
    // Tile 3 (file-stack platform) is one-way: collide on top only
    this.groundLayer.forEachTile((tile) => {
      if (tile.index === 3) {
        tile.setCollision(false, false, true, false);
      }
    });

    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.setZoom(1.32);

    this.enemies = this.physics.add.group();
    this.projectiles = this.physics.add.group({ allowGravity: false });
    this.orbs = this.physics.add.group();
    this.cablesGroup = this.physics.add.staticGroup();
    this.dripsGroup = this.physics.add.group({ allowGravity: false });
    this.smogGroup = this.physics.add.staticGroup();
    this.forkliftGroup = this.physics.add.group({ allowGravity: false, immovable: true });

    let spawnX = 96;
    let spawnY = 440;

    const objectsLayer = map.getObjectLayer('Objects');
    if (objectsLayer) {
      for (const obj of objectsLayer.objects) {
        const ox = obj.x ?? 0;
        const oy = obj.y ?? 0;
        if (obj.type === 'spawn') {
          spawnX = ox;
          spawnY = oy;
        } else if (obj.type === 'hazard_cables') {
          const cable = this.cablesGroup.create(ox + (obj.width ?? 96) / 2, oy + 4, 'hazard_cables') as Phaser.Physics.Arcade.Sprite;
          cable.setDisplaySize(obj.width ?? 96, 26);
          cable.refreshBody();
        } else if (obj.type === 'hazard_drip') {
          this.setupCeilingDrip(ox, oy);
        } else if (obj.type === 'hazard_smog') {
          const sw = obj.width ?? 360;
          const sh = obj.height ?? 172;
          const smogRect = this.add.rectangle(ox + sw / 2, oy + sh / 2, sw, sh, 0x9333ea, 0.28).setDepth(6);
          this.physics.add.existing(smogRect, true);
          this.smogGroup.add(smogRect);
          this.add
            .text(ox + sw / 2, oy + 20, '☠ PM2.5 紫爆毒霧區（建議變馬衝過）', {
              fontSize: '13px',
              fontStyle: 'bold',
              color: '#e9d5ff',
              backgroundColor: '#581c87cc',
              padding: { x: 6, y: 3 },
            })
            .setOrigin(0.5)
            .setDepth(7);
        } else if (obj.type === 'hazard_forklift') {
          const props = this.readProps(obj.properties);
          const fk = this.forkliftGroup.create(ox, oy, 'hazard_forklift') as Phaser.Physics.Arcade.Sprite;
          fk.setDepth(9);
          const fkBody = fk.body as Phaser.Physics.Arcade.Body;
          fkBody.setAllowGravity(false);
          fkBody.setImmovable(true);
          fkBody.setSize(86, 66);
          const speed = 155;
          fkBody.setVelocityX(speed);
          this.forklifts.push({
            sprite: fk,
            minX: Number(props.minX ?? ox - 200),
            maxX: Number(props.maxX ?? ox + 200),
            speed,
          });
        } else if (obj.type.startsWith('enemy_')) {
          const kind = obj.type.replace('enemy_', '') as EnemyKind;
          this.spawnEnemy(kind, ox, oy);
        } else if (obj.type === 'lock_zone') {
          const props = this.readProps(obj.properties);
          const wavesStr = String(props.waves ?? 'pm,ticket_ghost');
          const waves = wavesStr.split('|').map((w) => w.split(',') as EnemyKind[]);
          this.lockZones.push({
            id: obj.name || `lock_${this.lockZones.length}`,
            minX: ox,
            maxX: ox + (obj.width ?? 640),
            triggerX: Number(props.triggerX ?? ox + 200),
            waves,
            waveIndex: 0,
            active: false,
            cleared: false,
          });
        } else if (obj.type === 'boss_trigger') {
          const props = this.readProps(obj.properties);
          this.bossMinX = ox;
          this.bossMaxX = ox + (obj.width ?? 740);
          // Boss spawns when player crosses triggerX
          this.events.once('trigger_boss', () => {
            this.startBossFight(Number(props.bossX ?? 4320), Number(props.bossY ?? 380));
          });
        }
      }
    }

    this.player = new Player(this, spawnX, spawnY);
    this.player.godMode = this.godMode;
    this.player.hasCeilingAbove = (px, bottomY, targetHeight) => {
      const topY = bottomY - targetHeight + 4;
      const tile = this.groundLayer.getTileAtWorldXY(px, topY);
      return Boolean(tile && (tile.index === 1 || tile.index === 2 || tile.index === 4));
    };
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    this.player.onAttack = (evt) => this.handlePlayerAttack(evt);
    this.player.onTransform = (newForm) => {
      if (newForm !== 'human') this.stats.transformations += 1;
    };
    this.player.onTransformStart = () => {
      this.isTransformPaused = true;
      this.physics.world.pause();
      for (const obj of this.enemies.getChildren()) {
        (obj as Enemy).anims?.pause();
      }
      this.transformDim?.destroy();
      const { width, height } = this.scale;
      this.transformDim = this.add
        .rectangle(0, 0, width, height, 0x000000, 0)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(9);
      this.tweens.add({
        targets: this.transformDim,
        fillAlpha: 0.48,
        duration: 80,
      });
    };
    this.player.onTransformEnd = () => {
      const dim = this.transformDim;
      this.transformDim = null;
      if (dim) {
        this.tweens.add({
          targets: dim,
          fillAlpha: 0,
          duration: 100,
          onComplete: () => dim.destroy(),
        });
      }
      for (const obj of this.enemies.getChildren()) {
        (obj as Enemy).anims?.resume();
      }
      this.physics.world.resume();
      this.isTransformPaused = false;
    };
    this.player.onKuaiKuaiTrigger = (x, y) => this.triggerKuaiKuaiStun(x, y);
    this.player.onSwapShockwave = (x, y, dmg) => this.triggerSwapShockwave(x, y, dmg);

    // Colliders (skip one-way tile 3 during dropThroughUntil)
    this.physics.add.collider(
      this.player,
      this.groundLayer,
      undefined,
      (_p, tileObj) => {
        const tile = tileObj as Phaser.Tilemaps.Tile;
        if (tile.index === 3 && this.time.now < this.player.dropThroughUntil) {
          return false;
        }
        return true;
      }
    );
    this.physics.add.collider(this.enemies, this.groundLayer);
    this.physics.add.collider(this.orbs, this.groundLayer);

    // Overlaps
    this.physics.add.overlap(this.player, this.forkliftGroup, (_p, f) => {
      const fk = f as Phaser.Physics.Arcade.Sprite;
      if (this.player.takeDamage(18, fk.x)) {
        this.player.showFloatingText('被堆高機撞飛!', '#facc15');
      }
    });

    this.physics.add.overlap(this.player, this.cablesGroup, () => {
      this.player.isSlowed = true;
    });

    this.physics.add.overlap(this.player, this.smogGroup, () => {
      if (this.time.now < this.nextSmogTickAt) return;
      this.nextSmogTickAt = this.time.now + 750;
      const dmg = this.player.formId === 'horse' ? 2 : 7;
      if (this.player.takeDamage(dmg, this.player.x)) {
        this.player.showFloatingText(
          this.player.formId === 'horse' ? 'PM2.5 (-2)' : 'PM2.5 紫爆嗆傷!',
          '#d8b4fe'
        );
      }
    });

    this.physics.add.overlap(this.player, this.dripsGroup, (_p, d) => {
      const drip = d as Phaser.Physics.Arcade.Sprite;
      if (this.player.takeDamage(8, drip.x)) {
        this.player.showFloatingText('冷氣滴水漏電!', '#38bdf8');
      }
      drip.destroy();
    });

    this.physics.add.overlap(this.player, this.projectiles, (_p, proj) => {
      const pSprite = proj as Phaser.Physics.Arcade.Sprite;
      const dmg = Number(pSprite.getData('damage') ?? 12);
      if (this.player.takeDamage(dmg, pSprite.x)) {
        pSprite.destroy();
      }
    });

    this.physics.add.overlap(this.player, this.enemies, (_p, e) => {
      const enemy = e as Enemy;
      if (!enemy.active) return;
      this.player.takeDamage(enemy.contactDamage, enemy.x);
    });

    this.physics.add.overlap(this.player, this.orbs, (_p, o) => {
      const orb = o as Phaser.Physics.Arcade.Sprite;
      orb.destroy();
      SoundSynth.pickup();
      this.stats.orbsCollected += 1;
      this.stats.score += 50;
      this.player.addSoul(30);
      this.player.heal(10);
      this.player.showFloatingText('冰美式 +30 獸魂!', '#38bdf8');
    });

    // Launch HUD overlay
    this.scene.launch('HudScene', { gameScene: this });
  }

  private drawPlantBackdrop(worldW: number, worldH: number): void {
    // Stage 2: Polluted outdoor steel plant with heavy smoggy sky & blast furnaces
    this.add.rectangle(worldW / 2, 130, worldW, 260, 0x7c2d12, 0.92).setDepth(-12);
    this.add.rectangle(worldW / 2, 230, worldW, 120, 0x9333ea, 0.25).setDepth(-11);

    for (let sx = 60; sx < worldW; sx += 130) {
      const ch = Phaser.Math.Between(90, 175);
      this.add.rectangle(sx, 290 - ch / 2, 18, ch, 0x1e293b).setDepth(-10);
      this.add.rectangle(sx, 290 - ch + 6, 20, 5, 0xef4444, 0.85).setDepth(-10);
      this.add.circle(sx + 14, 290 - ch - 12, 14, 0xa855f7, 0.35).setDepth(-10);
      this.add.circle(sx + 32, 290 - ch - 24, 18, 0x64748b, 0.3).setDepth(-10);
    }

    // Midground steel beams & industrial pipes
    this.add.rectangle(worldW / 2, 396, worldW, 260, 0x1e293b).setDepth(-9);
    this.add.rectangle(worldW / 2, 272, worldW, 14, 0x475569).setDepth(-8);
    for (let x = 140; x < worldW; x += 280) {
      this.add.rectangle(x, 388, 32, 240, 0x334155).setDepth(-8);
      this.add.rectangle(x + 140, 340, 180, 18, 0x475569).setDepth(-7);
      this.add.rectangle(x + 140, 420, 180, 14, 0x78350f).setDepth(-7);
    }

    this.add.rectangle(worldW / 2, worldH - 16, worldW, 32, 0x0f172a).setDepth(-5);

    const signs = [
      { x: 260, text: '【廠區公告】今日 AQI 紫爆，請自求多福' },
      { x: 820, text: '【提示】切換 🐎 駿馬(3) 高速衝過毒霧區！' },
      { x: 1620, text: '⚠ 注意堆高機橫衝直撞（請跳上鋼架高台）' },
      { x: 3560, text: '⚠ 警告：前方紫爆廢氣鍋爐區 ⚠' },
    ];
    for (const s of signs) {
      this.add
        .text(s.x, 212, s.text, {
          fontSize: '13px',
          color: '#fef08a',
          backgroundColor: '#0f172acc',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(-3);
    }
  }

  private drawOldOfficeBackdrop(worldW: number, worldH: number): void {
    // 16-bit Altered Beast style layered horizon:
    // Top band: Classic Sega arcade blue-steel sky + distant industrial skyline
    this.add.rectangle(worldW / 2, 120, worldW, 240, 0x5b8be0).setDepth(-12);
    this.add.rectangle(worldW / 2, 220, worldW, 60, 0x7aa4eb, 0.5).setDepth(-11);

    // Distant continuous industrial skyline across the top sky band
    for (let sx = 40; sx < worldW; sx += 110) {
      const h = Phaser.Math.Between(36, 84);
      const w = Phaser.Math.Between(42, 78);
      this.add.rectangle(sx, 240 - h / 2, w, h, 0x264653).setDepth(-10);
      if (Phaser.Math.Between(0, 1) === 1) {
        // Smokestack
        const ch = Phaser.Math.Between(64, 118);
        this.add.rectangle(sx + 18, 240 - ch / 2, 12, ch, 0x1e293b).setDepth(-10);
        this.add.rectangle(sx + 18, 240 - ch + 5, 14, 4, 0xef4444, 0.85).setDepth(-10);
        this.add.circle(sx + 26, 240 - ch - 10, 9, 0xe2e8f0, 0.45).setDepth(-10);
      }
    }

    // Midground: Weathered concrete office wall & stone-like partitions
    this.add.rectangle(worldW / 2, 388, worldW, 296, 0x2b303a).setDepth(-9);
    this.add.rectangle(worldW / 2, 246, worldW, 12, 0x64748b).setDepth(-8); // top concrete cornice

    // Repeating weathered office pillars, panoramic windows & filing cabinets
    for (let x = 120; x < worldW; x += 280) {
      // Concrete pillar
      this.add.rectangle(x - 125, 376, 36, 272, 0x475569).setDepth(-8);
      this.add.rectangle(x - 125, 254, 44, 14, 0x64748b).setDepth(-7);
      this.add.rectangle(x - 125, 504, 44, 16, 0x64748b).setDepth(-7);

      // Panoramic window showing industrial plant silhouettes
      this.add.rectangle(x, 326, 176, 126, 0x334155).setDepth(-8);
      this.add.rectangle(x, 304, 164, 68, 0x475569).setDepth(-7);
      this.add.rectangle(x, 356, 164, 48, 0x9a3412, 0.72).setDepth(-7);

      // Randomized industrial factory roofs & smokestack silhouettes
      const stackCount = Phaser.Math.Between(1, 3);
      for (let s = 0; s < stackCount; s++) {
        const sx = x - 56 + s * 46 + Phaser.Math.Between(-8, 8);
        const sh = Phaser.Math.Between(38, 66);
        const sw = Phaser.Math.Between(10, 16);
        this.add.rectangle(sx, 382 - sh / 2, sw, sh, 0x0f172a).setDepth(-6);
        this.add.rectangle(sx, 382 - sh + 4, sw + 2, 3, 0xef4444, 0.75).setDepth(-6);
        this.add.circle(sx + Phaser.Math.Between(2, 10), 382 - sh - 8, Phaser.Math.Between(5, 9), 0x94a3b8, 0.38).setDepth(-6);
      }

      const roofStyle = Phaser.Math.Between(0, 2);
      const rx = x + Phaser.Math.Between(-18, 22);
      const rw = Phaser.Math.Between(48, 76);
      const rh = Phaser.Math.Between(22, 34);
      this.add.rectangle(rx, 382 - rh / 2, rw, rh, 0x020617).setDepth(-6);
      if (roofStyle === 0) {
        for (let t = 0; t < 3; t++) {
          const tx = rx - rw / 2 + 8 + t * (rw / 3);
          this.add.triangle(tx, 382 - rh, 0, 10, 14, 10, 14, 0, 0x020617).setDepth(-6);
        }
      } else if (roofStyle === 1) {
        this.add.triangle(rx, 382 - rh - 6, -rw / 2, 12, rw / 2, 12, 0, 0, 0x020617).setDepth(-6);
      } else {
        this.add.rectangle(rx, 382 - rh - 10, rw * 0.8, 4, 0x0f172a).setDepth(-6);
        this.add.rectangle(rx - rw * 0.25, 382 - rh - 2, 4, 18, 0x0f172a).setDepth(-6);
      }

      // Window mullions & glass tint
      this.add.rectangle(x, 326, 164, 118, 0x0f172a, 0.16).setDepth(-5);
      this.add.rectangle(x, 326, 4, 118, 0x334155).setDepth(-5);
      this.add.rectangle(x, 326, 164, 4, 0x334155).setDepth(-5);

      // Flickering ceiling light
      const tube = this.add.rectangle(x, 256, 96, 8, 0xe2e8f0, 0.75).setDepth(-5);
      if (x % 560 === 120) {
        this.tweens.add({
          targets: tube,
          alpha: 0.15,
          duration: 180,
          yoyo: true,
          repeat: -1,
          repeatDelay: 1800,
        });
      }

      // Filing cabinets & floor debris
      this.add.rectangle(x + 115, 464, 46, 96, 0x334155).setDepth(-5);
      this.add.rectangle(x + 115, 434, 38, 18, 0x475569).setDepth(-4);
      this.add.rectangle(x + 115, 462, 38, 18, 0x475569).setDepth(-4);
    }

    // Bottom dark stone band below floor
    this.add.rectangle(worldW / 2, worldH - 16, worldW, 32, 0x0f172a).setDepth(-5);

    // Kuso wall signs
    const signs = [
      { x: 260, text: '【公告】冷氣故障請自備扇子' },
      { x: 960, text: '【資安】主機上請放置綠色乖乖' },
      { x: 1860, text: '【提醒】低矮風管請切換忠犬(4)或蹲下(S)' },
      { x: 2450, text: '【KPI】這禮拜五前要上線喔' },
      { x: 3600, text: '⚠ 警告：前方 COBOL 巨型主機機房 ⚠' },
    ];
    for (const s of signs) {
      this.add
        .text(s.x, 212, s.text, {
          fontSize: '13px',
          color: '#f8fafc',
          backgroundColor: '#0f172acc',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(-3);
    }
  }

  private setupCeilingDrip(x: number, y: number): void {
    this.time.addEvent({
      delay: 3000 + Math.random() * 1400,
      loop: true,
      callback: () => {
        if (this.gameEnded || this.scene.isPaused()) return;
        const drip = this.dripsGroup.create(x, y, 'hazard_drip') as Phaser.Physics.Arcade.Sprite;
        drip.setVelocityY(180);
        this.time.delayedCall(3000, () => {
          if (drip.active) drip.destroy();
        });
      },
    });
  }

  private readProps(raw?: Array<{ name: string; value: unknown }>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    if (!raw) return out;
    for (const p of raw) out[p.name] = p.value;
    return out;
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number): Enemy {
    const enemy = new Enemy(this, x, y, kind);
    this.enemies.add(enemy);

    enemy.onFireProjectile = (proj) => this.spawnProjectile(proj);
    enemy.onBossSummon = (k, sx, sy) => this.spawnEnemy(k, sx, sy);
    enemy.onLaserBeam = (ly, dmg) => this.fireBossLaser(ly, dmg);
    enemy.onKilled = (dead) => {
      this.stats.kills += 1;
      this.stats.score += dead.scoreValue;
      if (dead.dropsCoffee) {
        const orb = this.orbs.create(dead.x, dead.y - 10, 'orb_coffee') as Phaser.Physics.Arcade.Sprite;
        orb.setVelocityY(-180);
        orb.setBounce(0.35);
      }
      if (dead.kind === 'boss_mainframe' || dead.kind === 'boss_furnace') {
        this.endGame(true);
      }
    };
    return enemy;
  }

  private spawnProjectile(proj: ProjectileSpawn): void {
    const p = this.projectiles.create(proj.x, proj.y, proj.texture) as Phaser.Physics.Arcade.Sprite;
    p.setData('damage', proj.damage);
    p.setVelocity(proj.vx, proj.vy);
    p.setDepth(9);
    this.time.delayedCall(3200, () => {
      if (p.active) p.destroy();
    });
  }

  private fireBossLaser(y: number, damage: number): void {
    // Warning line
    const warn = this.add.rectangle(4110, y, 740, 12, 0xef4444, 0.35).setDepth(14);
    this.time.delayedCall(900, () => {
      warn.destroy();
      if (this.gameEnded || !this.bossEntity?.active) return;
      SoundSynth.heavyHit();
      const beam = this.add.rectangle(4110, y, 740, 24, 0x38bdf8, 0.85).setDepth(15);
      // Check if player overlaps beam (y +/- 12) -> Dog form (height 40 at floor y~492) is below y=460!
      const pBody = this.player.body as Phaser.Physics.Arcade.Body;
      if (pBody.top < y + 12 && pBody.bottom > y - 12) {
        this.player.takeDamage(damage, this.bossEntity.x);
      }
      this.tweens.add({
        targets: beam,
        alpha: 0,
        duration: 240,
        onComplete: () => beam.destroy(),
      });
    });
  }

  private handlePlayerAttack(evt: AttackHitboxEvent): void {
    const hitRect = new Phaser.Geom.Rectangle(
      evt.x - evt.width / 2,
      evt.y - evt.height / 2,
      evt.width,
      evt.height
    );

    let hitCount = 0;
    for (const obj of this.enemies.getChildren()) {
      const enemy = obj as Enemy;
      if (!enemy.active) continue;
      const eBounds = enemy.getBounds();
      if (Phaser.Geom.Intersects.RectangleToRectangle(hitRect, eBounds)) {
        enemy.takeHit(evt.damage, evt.armorPiercing, evt.knockbackX);
        if (evt.stunMs) enemy.stun(evt.stunMs);
        hitCount += 1;
      }
    }

    if (hitCount > 0) {
      // Gain small soul on hit while human
      if (this.player.formId === 'human') {
        this.player.addSoul(4 * hitCount);
      }
      // Dog lifesteal
      if (evt.isDogBite) {
        this.player.heal(this.player.oracleMods.lifestealOnDogBite * hitCount);
      }
    }
  }

  private triggerKuaiKuaiStun(x: number, y: number): void {
    const ring = this.add.circle(x, y, 16, 0x22c55e, 0.45).setDepth(14);
    this.tweens.add({
      targets: ring,
      radius: 170,
      alpha: 0,
      duration: 300,
      onComplete: () => ring.destroy(),
    });
    this.player.showFloatingText('綠色乖乖發威! 系統當機!', '#4ade80');
    for (const obj of this.enemies.getChildren()) {
      const enemy = obj as Enemy;
      if (!enemy.active) continue;
      if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) < 190) {
        enemy.stun(1500);
      }
    }
  }

  private triggerSwapShockwave(x: number, y: number, damage: number): void {
    const ring = this.add.circle(x, y, 14, 0x38bdf8, 0.5).setDepth(14);
    this.tweens.add({
      targets: ring,
      radius: 140,
      alpha: 0,
      duration: 240,
      onComplete: () => ring.destroy(),
    });
    for (const obj of this.enemies.getChildren()) {
      const enemy = obj as Enemy;
      if (!enemy.active) continue;
      if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) < 150) {
        enemy.takeHit(damage, false, enemy.x >= x ? 200 : -200);
      }
    }
  }

  private startBossFight(bx: number, by: number): void {
    this.bossTriggered = true;
    SoundSynth.bossAlarm();
    // Keep camera bounds continuous; only clamp player inside arena
    this.physics.world.setBounds(this.bossMinX, 0, this.bossMaxX - this.bossMinX, 576);
    const bossKind: EnemyKind = this.stageId === 'stage2_plant' ? 'boss_furnace' : 'boss_mainframe';
    this.bossEntity = this.spawnEnemy(bossKind, bx, by);
    this.events.emit('boss_started', this.bossEntity);
  }

  public getBoss(): Enemy | null {
    return this.bossEntity;
  }

  private checkLockZones(): void {
    if (this.currentLock) {
      const remaining = this.enemies.getChildren().filter((e) => e.active).length;
      if (remaining === 0) {
        this.currentLock.waveIndex += 1;
        if (this.currentLock.waveIndex < this.currentLock.waves.length) {
          this.spawnLockWave(this.currentLock);
        } else {
          // Ambush cleared! Show Oracle 3-choice seamlessly
          this.currentLock.active = false;
          this.currentLock.cleared = true;
          this.currentLock = null;
          this.presentOracleChoices();
        }
      }
      return;
    }

    for (const lz of this.lockZones) {
      if (!lz.cleared && !lz.active && this.player.x >= lz.triggerX) {
        lz.active = true;
        this.currentLock = lz;
        this.player.showFloatingText('⚠ 緊急派工突襲!', '#fbbf24');
        this.spawnLockWave(lz);
        break;
      }
    }
  }

  private spawnLockWave(lz: LockZoneState): void {
    const wave = lz.waves[lz.waveIndex];
    wave.forEach((kind, idx) => {
      const sideX = idx % 2 === 0 ? lz.maxX - 60 : lz.minX + 60;
      this.spawnEnemy(kind, sideX, 420 - (idx % 2) * 40);
    });
  }

  private presentOracleChoices(): void {
    const shuffled = Phaser.Utils.Array.Shuffle([...ORACLE_POOL]);
    const choices = shuffled.slice(0, 3);
    this.scene.pause();
    this.events.emit('open_oracle', choices, (picked: OracleCard) => {
      picked.apply(this.player.oracleMods);
      this.stats.oraclesPicked.push(picked.title);
      SoundSynth.oracle();
      this.scene.resume();
      this.player.showFloatingText(`獲得神諭: ${picked.title}`, '#4ade80');
    });
  }

  private endGame(victory: boolean): void {
    if (this.gameEnded) return;
    this.gameEnded = true;
    this.stats.victory = victory;
    this.stats.elapsedMs = this.time.now - this.startedAt;
    if (victory) this.stats.score += 1000;

    this.time.delayedCall(victory ? 900 : 500, () => {
      this.scene.stop('HudScene');
      this.scene.start('ResultScene', {
        stats: this.stats,
        stageId: this.stageId,
        godMode: this.godMode,
      });
    });
  }

  update(time: number, delta: number): void {
    if (this.gameEnded || this.isTransformPaused) return;

    this.player.update(time, delta);
    if (this.player.hp <= 0) {
      this.endGame(false);
      return;
    }

    for (const obj of this.enemies.getChildren()) {
      const enemy = obj as Enemy;
      enemy.updateAI(time, this.player.x, this.player.y);
    }

    for (const fk of this.forklifts) {
      const body = fk.sprite.body as Phaser.Physics.Arcade.Body;
      if (fk.sprite.x >= fk.maxX && body.velocity.x > 0) {
        body.setVelocityX(-fk.speed);
        fk.sprite.setFlipX(true);
      } else if (fk.sprite.x <= fk.minX && body.velocity.x < 0) {
        body.setVelocityX(fk.speed);
        fk.sprite.setFlipX(false);
      }
    }

    this.checkLockZones();

    if (!this.bossTriggered && this.player.x >= 3920) {
      this.events.emit('trigger_boss');
    }
  }
}
