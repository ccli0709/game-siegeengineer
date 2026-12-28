import Phaser from 'phaser';
import type { EnemyKind } from '../types/game';
import { SoundSynth } from '../systems/SoundSynth';

export interface ProjectileSpawn {
  x: number;
  y: number;
  vx: number;
  vy: number;
  texture: string;
  damage: number;
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  public kind: EnemyKind;
  public hp: number;
  public maxHp: number;
  public contactDamage: number;
  public armorReduction: number;
  public scoreValue: number;
  public dropsCoffee: boolean;

  public stunnedUntil = 0;
  private nextActionAt = 0;
  private bossPhase2 = false;
  private hpBarBg?: Phaser.GameObjects.Rectangle;
  private hpBarFill?: Phaser.GameObjects.Rectangle;

  public onFireProjectile?: (proj: ProjectileSpawn) => void;
  public onBossSummon?: (kind: EnemyKind, x: number, y: number) => void;
  public onLaserBeam?: (y: number, damage: number) => void;
  public onKilled?: (enemy: Enemy) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, kind: EnemyKind) {
    const texMap: Record<EnemyKind, string> = {
      pm: 'enemy_pm',
      printer: 'enemy_printer',
      audit: 'enemy_audit',
      ticket_ghost: 'enemy_ticket_ghost',
      boss_mainframe: 'boss_mainframe',
      boss_furnace: 'boss_furnace',
    };
    super(scene, x, y, texMap[kind]);
    this.kind = kind;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(8);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);

    switch (kind) {
      case 'pm':
        this.maxHp = 45;
        this.contactDamage = 12;
        this.armorReduction = 0;
        this.scoreValue = 120;
        this.dropsCoffee = false;
        break;
      case 'printer':
        this.maxHp = 55;
        this.contactDamage = 14;
        this.armorReduction = 0.15;
        this.scoreValue = 150;
        this.dropsCoffee = false;
        break;
      case 'audit':
        this.maxHp = 110;
        this.contactDamage = 20;
        this.armorReduction = 0.65; // Ox armorPiercing ignores this!
        this.scoreValue = 240;
        this.dropsCoffee = false;
        break;
      case 'ticket_ghost':
        this.maxHp = 40;
        this.contactDamage = 14;
        this.armorReduction = 0;
        this.scoreValue = 180;
        this.dropsCoffee = true;
        body.setAllowGravity(false);
        break;
      case 'boss_mainframe':
      case 'boss_furnace':
        this.maxHp = kind === 'boss_furnace' ? 680 : 580;
        this.contactDamage = 24;
        this.armorReduction = 0.2;
        this.scoreValue = 2500;
        this.dropsCoffee = false;
        body.setImmovable(true);
        break;
    }

    this.hp = this.maxHp;
    this.nextActionAt = scene.time.now + 900 + Math.random() * 500;

    if (kind !== 'boss_mainframe' && kind !== 'boss_furnace') {
      this.hpBarBg = scene.add.rectangle(x, y - this.height / 2 - 8, 34, 4, 0x111827).setDepth(15);
      this.hpBarFill = scene.add.rectangle(x, y - this.height / 2 - 8, 34, 4, 0xef4444).setDepth(16);
    }
  }

  public stun(durationMs: number): void {
    this.stunnedUntil = Math.max(this.stunnedUntil, this.scene.time.now + durationMs);
    this.setTint(0x38bdf8);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(0);
  }

  public takeHit(rawDamage: number, armorPiercing: boolean, knockbackX: number): boolean {
    if (!this.active) return false;
    const effectiveReduction = armorPiercing ? 0 : this.armorReduction;
    const finalDamage = Math.max(1, Math.round(rawDamage * (1 - effectiveReduction)));
    this.hp -= finalDamage;

    // Damage popup
    const txt = this.scene.add
      .text(this.x, this.y - 20, `${finalDamage}${!armorPiercing && this.armorReduction > 0.5 ? ' (減傷)' : ''}`, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: armorPiercing ? '#fbbf24' : '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.scene.tweens.add({
      targets: txt,
      y: txt.y - 24,
      alpha: 0,
      duration: 520,
      onComplete: () => txt.destroy(),
    });

    if (this.kind !== 'boss_mainframe' && this.kind !== 'boss_furnace') {
      const body = this.body as Phaser.Physics.Arcade.Body;
      body.setVelocityX(knockbackX);
      if (this.kind !== 'ticket_ghost') {
        body.setVelocityY(-110);
      }
    }

    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(75, () => {
      if (this.active) this.clearTint();
    });

    if (this.hp <= 0) {
      this.die();
      return true;
    }

    if ((this.kind === 'boss_mainframe' || this.kind === 'boss_furnace') && !this.bossPhase2 && this.hp <= this.maxHp * 0.5) {
      this.bossPhase2 = true;
      SoundSynth.bossAlarm();
      this.showBubble(
        this.kind === 'boss_furnace' ? 'PM2.5 紫爆過載!' : 'Y2K 記憶體溢位警告!',
        '#ef4444'
      );
    }

    return false;
  }

  private die(): void {
    this.hpBarBg?.destroy();
    this.hpBarFill?.destroy();
    this.onKilled?.(this);
    this.destroy();
  }

  public updateAI(time: number, playerX: number, playerY: number): void {
    if (!this.active) return;

    if (this.hpBarBg && this.hpBarFill) {
      const barY = this.y - this.height / 2 - 8;
      this.hpBarBg.setPosition(this.x, barY);
      const ratio = Math.max(0, this.hp / this.maxHp);
      this.hpBarFill.setPosition(this.x - (1 - ratio) * 17, barY);
      this.hpBarFill.setSize(34 * ratio, 4);
    }

    if (time < this.stunnedUntil) return;
    if (this.tintTopLeft === 0x38bdf8) this.clearTint();

    const dist = Phaser.Math.Distance.Between(this.x, this.y, playerX, playerY);
    if (dist > 780 && this.kind !== 'boss_mainframe' && this.kind !== 'boss_furnace') return;

    const body = this.body as Phaser.Physics.Arcade.Body;
    const dir = playerX < this.x ? -1 : 1;
    this.setFlipX(dir < 0);

    switch (this.kind) {
      case 'pm': {
        if (dist > 280) {
          body.setVelocityX(dir * 58);
        } else if (dist < 150) {
          body.setVelocityX(-dir * 65);
        } else {
          body.setVelocityX(0);
        }
        if (time >= this.nextActionAt) {
          this.nextActionAt = time + 2500;
          this.showBubble('這很簡單吧!', '#fef08a');
          this.onFireProjectile?.({
            x: this.x + dir * 24,
            y: this.y - 10,
            vx: dir * 175,
            vy: -30,
            texture: 'proj_change_req',
            damage: 12,
          });
        }
        break;
      }

      case 'printer': {
        body.setVelocityX(0);
        if (time >= this.nextActionAt) {
          this.nextActionAt = time + 2700;
          this.showBubble('卡紙 ERROR!', '#f87171');
          for (const vy of [-70, 0]) {
            this.onFireProjectile?.({
              x: this.x + dir * 26,
              y: this.y - 6,
              vx: dir * 170,
              vy,
              texture: 'proj_toner',
              damage: 14,
            });
          }
        }
        break;
      }

      case 'audit': {
        body.setVelocityX(dir * 65);
        break;
      }

      case 'ticket_ghost': {
        const angle = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY - 16);
        body.setVelocity(Math.cos(angle) * 100, Math.sin(angle) * 100);
        break;
      }

      case 'boss_furnace': {
        if (time >= this.nextActionAt) {
          const interval = this.bossPhase2 ? 1900 : 2600;
          this.nextActionAt = time + interval;
          const roll = Math.random();
          if (roll < 0.55) {
            this.showBubble('高溫熔渣噴射!', '#f97316');
            for (let i = 0; i < 3; i++) {
              this.onFireProjectile?.({
                x: this.x - 60,
                y: this.y - 20 + i * 36,
                vx: -180 - i * 28,
                vy: -80 + i * 35,
                texture: 'proj_slag',
                damage: 18,
              });
            }
          } else if (roll < 0.8) {
            this.showBubble('廢氣熱浪橫掃!', '#a855f7');
            this.onLaserBeam?.(448, 20);
          } else {
            this.showBubble('召喚空汙派工單!', '#ef4444');
            this.onBossSummon?.('ticket_ghost', this.x - 120, this.y - 80);
          }
        }
        break;
      }

      case 'boss_mainframe': {
        if (time >= this.nextActionAt) {
          const interval = this.bossPhase2 ? 2000 : 2800;
          this.nextActionAt = time + interval;
          const roll = Math.random();
          if (roll < 0.45) {
            // High COBOL laser (Dog can stay under!)
            this.showBubble('COBOL 雷射掃描!', '#38bdf8');
            this.onLaserBeam?.(448, 18);
          } else if (roll < 0.8) {
            this.showBubble('批次報表彈幕!', '#f59e0b');
            for (let i = 0; i < 3; i++) {
              this.onFireProjectile?.({
                x: this.x - 56,
                y: this.y - 30 + i * 40,
                vx: -175 - i * 22,
                vy: -30 + i * 16,
                texture: 'proj_toner',
                damage: 16,
              });
            }
          } else {
            this.showBubble('呼叫緊急派工單!', '#ef4444');
            this.onBossSummon?.('ticket_ghost', this.x - 120, this.y - 80);
          }
        }
        break;
      }
    }
  }

  private showBubble(text: string, color = '#ffffff'): void {
    const b = this.scene.add
      .text(this.x, this.y - this.height / 2 - 22, text, {
        fontSize: '12px',
        fontStyle: 'bold',
        color,
        backgroundColor: '#0f172acc',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.scene.tweens.add({
      targets: b,
      y: b.y - 16,
      alpha: 0,
      duration: 950,
      onComplete: () => b.destroy(),
    });
  }
}
