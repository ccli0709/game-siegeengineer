import Phaser from 'phaser';
import { FORM_ORDER, FORMS } from '../config/forms';
import { SaveManager } from '../systems/SaveManager';
import { SoundSynth } from '../systems/SoundSynth';
import type { OracleCard } from '../types/game';
import type { GameScene } from './GameScene';

export class HudScene extends Phaser.Scene {
  private gameScene!: GameScene;

  private hpBar!: Phaser.GameObjects.Rectangle;
  private shieldBar!: Phaser.GameObjects.Rectangle;
  private soulBar!: Phaser.GameObjects.Rectangle;
  private hpText!: Phaser.GameObjects.Text;
  private soulText!: Phaser.GameObjects.Text;
  private formText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private formPills: Phaser.GameObjects.Text[] = [];

  private bossContainer!: Phaser.GameObjects.Container;
  private bossBar!: Phaser.GameObjects.Rectangle;
  private oracleContainer?: Phaser.GameObjects.Container;

  constructor() {
    super('HudScene');
  }

  init(data: { gameScene: GameScene }): void {
    this.gameScene = data.gameScene;
  }

  create(): void {
    const { width } = this.scale;

    // Top-left status panel
    this.add.rectangle(168, 58, 316, 98, 0x020617, 0.78).setStrokeStyle(1, 0x334155);

    this.add.text(22, 18, 'HP', { fontSize: '12px', fontStyle: 'bold', color: '#f87171' });
    this.add.rectangle(152, 24, 210, 14, 0x1e293b);
    this.hpBar = this.add.rectangle(47, 24, 210, 14, 0xef4444).setOrigin(0, 0.5);
    this.shieldBar = this.add.rectangle(47, 24, 0, 14, 0xeab308).setOrigin(0, 0.5);
    this.hpText = this.add.text(266, 17, '100/100', { fontSize: '12px', color: '#f8fafc' });

    this.add.text(22, 42, '獸魂', { fontSize: '12px', fontStyle: 'bold', color: '#38bdf8' });
    this.add.rectangle(152, 48, 210, 14, 0x1e293b);
    this.soulBar = this.add.rectangle(47, 48, 84, 14, 0x38bdf8).setOrigin(0, 0.5);
    this.soulText = this.add.text(266, 41, '40/100', { fontSize: '12px', color: '#bae6fd' });

    this.formText = this.add.text(22, 66, '型態: 資訊工程師', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fbbf24',
    });

    // Form hotbar pills
    this.formPills = FORM_ORDER.map((id, idx) => {
      const pill = this.add
        .text(22 + idx * 74, 86, `${idx + 1}:${FORMS[id].name.slice(0, 4)}`, {
          fontSize: '11px',
          color: '#e2e8f0',
          backgroundColor: '#1e293b',
          padding: { x: 4, y: 2 },
        })
        .setInteractive({ useHandCursor: true });
      pill.on('pointerdown', () => this.gameScene.player.switchForm(id));
      return pill;
    });

    // Top-right score & utility buttons
    this.scoreText = this.add
      .text(width - 20, 18, '績效: 0  |  擊退: 0', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#f8fafc',
        backgroundColor: '#020617cc',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(1, 0);

    const muteBtn = this.add
      .text(width - 20, 52, '🔊 音效: 開', {
        fontSize: '12px',
        color: '#cbd5e1',
        backgroundColor: '#1e293bcc',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    muteBtn.on('pointerdown', () => {
      SoundSynth.muted = !SoundSynth.muted;
      muteBtn.setText(SoundSynth.muted ? '🔇 音效: 關' : '🔊 音效: 開');
    });

    const exportBtn = this.add
      .text(width - 110, 52, '💾 匯出存檔', {
        fontSize: '12px',
        color: '#93c5fd',
        backgroundColor: '#1e293bcc',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    exportBtn.on('pointerdown', () => {
      const json = SaveManager.exportJson();
      void navigator.clipboard?.writeText(json);
      this.gameScene.player.showFloatingText('存檔 JSON 已複製到剪貼簿!', '#60a5fa');
    });

    // Boss HP bar (hidden until boss starts)
    this.bossContainer = this.add.container(width / 2, 540).setVisible(false);
    const bBg = this.add.rectangle(0, 0, 520, 26, 0x020617, 0.88).setStrokeStyle(2, 0xef4444);
    this.bossBar = this.add.rectangle(-252, 0, 504, 16, 0xdc2626).setOrigin(0, 0.5);
    const bTitle = this.add
      .text(
        0,
        -22,
        this.gameScene.stageId === 'stage2_plant'
          ? 'BOSS: 紫爆廢氣鍋爐巨像'
          : 'BOSS: COBOL Legacy 巨型主機',
        {
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#fca5a5',
        }
      )
      .setOrigin(0.5);
    this.bossContainer.add([bBg, this.bossBar, bTitle]);

    // Listen to GameScene events
    this.gameScene.events.on('boss_started', () => {
      this.bossContainer.setVisible(true);
    });

    this.gameScene.events.on('open_oracle', (choices: OracleCard[], onPick: (card: OracleCard) => void) => {
      this.showOracleModal(choices, onPick);
    });
  }

  private showOracleModal(choices: OracleCard[], onPick: (card: OracleCard) => void): void {
    const { width, height } = this.scale;
    this.oracleContainer?.destroy();

    const container = this.add.container(0, 0).setDepth(50);
    const backdrop = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.82);
    const title = this.add
      .text(width / 2, 85, '主管畫大餅時間 — 請選擇一項神諭強化', {
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#fbbf24',
      })
      .setOrigin(0.5);

    container.add([backdrop, title]);

    const pick = (card: OracleCard) => {
      container.destroy();
      this.oracleContainer = undefined;
      onPick(card);
    };

    choices.forEach((card, i) => {
      const cx = width / 2 + (i - 1) * 285;
      const cy = height / 2 + 15;
      const box = this.add
        .rectangle(cx, cy, 250, 290, 0x0f172a)
        .setStrokeStyle(2, Phaser.Display.Color.HexStringToColor(card.color).color)
        .setInteractive({ useHandCursor: true });

      const tag = this.add
        .text(cx, cy - 110, `[${i + 1}] ${card.tag}`, {
          fontSize: '13px',
          color: card.color,
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      const cTitle = this.add
        .text(cx, cy - 68, card.title, {
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#ffffff',
          wordWrap: { width: 220 },
          align: 'center',
        })
        .setOrigin(0.5);

      const desc = this.add
        .text(cx, cy + 20, card.description, {
          fontSize: '14px',
          color: '#cbd5e1',
          wordWrap: { width: 215 },
          align: 'center',
          lineSpacing: 6,
        })
        .setOrigin(0.5);

      const hint = this.add
        .text(cx, cy + 115, '點擊選擇', {
          fontSize: '13px',
          color: '#94a3b8',
        })
        .setOrigin(0.5);

      box.on('pointerover', () => box.setFillStyle(0x1e293b));
      box.on('pointerout', () => box.setFillStyle(0x0f172a));
      box.on('pointerdown', () => pick(card));

      container.add([box, tag, cTitle, desc, hint]);
    });

    this.oracleContainer = container;
  }

  update(): void {
    const p = this.gameScene.player;
    if (!p) return;

    const hpRatio = Math.max(0, p.hp / p.maxHp);
    this.hpBar.setSize(210 * hpRatio, 14);
    this.shieldBar.setSize(Math.min(210, (p.shield / p.maxHp) * 210), 14);
    this.hpText.setText(p.godMode ? '∞ GOD' : `${p.hp}/${p.maxHp}${p.shield > 0 ? `+${p.shield}` : ''}`);

    const soulRatio = Math.max(0, p.soul / p.maxSoul);
    this.soulBar.setSize(210 * soulRatio, 14);
    this.soulText.setText(`${Math.round(p.soul)}/${p.maxSoul}`);

    this.formText.setText(`型態: ${p.form.name}  (L: ${p.form.specialName})`);

    FORM_ORDER.forEach((id, idx) => {
      const pill = this.formPills[idx];
      if (!pill) return;
      pill.setStyle({
        backgroundColor: p.formId === id ? '#2563eb' : '#1e293b',
        color: p.formId === id ? '#ffffff' : '#94a3b8',
      });
    });

    const s = this.gameScene.stats;
    this.scoreText.setText(`績效: ${s.score}  |  擊退: ${s.kills}`);

    const boss = this.gameScene.getBoss();
    if (boss && boss.active) {
      this.bossBar.setSize(504 * Math.max(0, boss.hp / boss.maxHp), 16);
    } else if (this.bossContainer.visible && boss && !boss.active) {
      this.bossContainer.setVisible(false);
    }
  }
}
