import Phaser from 'phaser';
import { SaveManager } from '../systems/SaveManager';
import { SoundSynth } from '../systems/SoundSynth';
import type { StageId } from '../types/game';

export class TitleScene extends Phaser.Scene {
  private godMode = false;
  private selectedStage: StageId = 'stage1_office';

  constructor() {
    super('TitleScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const save = SaveManager.load();

    // Retro dark office skyline backdrop
    this.add.rectangle(width / 2, height / 2, width, height, 0x0f172a);
    this.add.rectangle(width / 2, height - 48, width, 96, 0x1e293b);

    this.add
      .text(width / 2, 86, '社畜獸王記', {
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#60a5fa',
        stroke: '#020617',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 138, 'CSC BEAST ENGINEER — 中鋼資訊處的逆襲', {
        fontSize: '18px',
        color: '#fbbf24',
      })
      .setOrigin(0.5);

    // Showcase sprites (Human + 3 Beasts)
    const forms = [
      { key: 'creeper_human', scale: 0.62, label: '1: 工程師', x: width / 2 - 180 },
      { key: 'form_ox', scale: 1.3, label: '2: 蠻牛(破甲)', x: width / 2 - 60 },
      { key: 'form_horse', scale: 1.3, label: '3: 駿馬(極速)', x: width / 2 + 65 },
      { key: 'form_dog', scale: 1.3, label: '4: 忠犬(低身)', x: width / 2 + 185 },
    ];
    for (const f of forms) {
      this.add.image(f.x, 225, f.key, 0).setScale(f.scale);
      this.add
        .text(f.x, 275, f.label, {
          fontSize: '13px',
          color: '#e2e8f0',
        })
        .setOrigin(0.5);
    }

    // Controls summary
    this.add
      .text(
        width / 2,
        355,
        [
          '移動: A / D 或方向鍵   跳躍: W / Space   蹲下: S',
          '攻擊: J / Z   滑椅衝刺(無敵): K / X / Shift   必殺技: L / C',
          '變身切換: 1 / 2 / 3 / 4 或 Q / E   (支援手把)',
        ].join('\n'),
        {
          fontSize: '14px',
          color: '#94a3b8',
          align: 'center',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5);

    const s1Btn = this.add
      .text(width / 2 - 140, 412, '第 1 關：破舊辦公室', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#2563eb',
        padding: { x: 14, y: 7 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    const s2Btn = this.add
      .text(width / 2 + 140, 412, '第 2 關：空汙嚴重廠區', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#94a3b8',
        backgroundColor: '#1e293b',
        padding: { x: 14, y: 7 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    const refreshStageBtns = () => {
      s1Btn.setStyle({
        color: this.selectedStage === 'stage1_office' ? '#ffffff' : '#94a3b8',
        backgroundColor: this.selectedStage === 'stage1_office' ? '#2563eb' : '#1e293b',
      });
      s2Btn.setStyle({
        color: this.selectedStage === 'stage2_plant' ? '#ffffff' : '#94a3b8',
        backgroundColor: this.selectedStage === 'stage2_plant' ? '#9333ea' : '#1e293b',
      });
    };

    s1Btn.on('pointerdown', () => {
      this.selectedStage = 'stage1_office';
      refreshStageBtns();
    });
    s2Btn.on('pointerdown', () => {
      this.selectedStage = 'stage2_plant';
      refreshStageBtns();
    });

    const startBtn = this.add
      .text(width / 2, 456, '▶ 打卡上班（開始出勤）', {
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#16a34a',
        padding: { x: 24, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    startBtn.on('pointerover', () => startBtn.setStyle({ backgroundColor: '#15803d' }));
    startBtn.on('pointerout', () => startBtn.setStyle({ backgroundColor: '#16a34a' }));
    startBtn.on('pointerdown', () => this.startGame());

    this.input.keyboard?.once('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.once('keydown-SPACE', () => this.startGame());

    if (import.meta.env.DEV) {
      const godBtn = this.add
        .text(width / 2, 492, '☐ 🔧 無敵模式（DEV 測試：HP 無限＋攻擊力最高）', {
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#cbd5e1',
          backgroundColor: '#1e293b',
          padding: { x: 14, y: 6 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      const refreshGodBtn = () => {
        godBtn.setText(
          this.godMode
            ? '☑ 🔧 無敵模式：開啟（HP 無限＋攻擊力 9999）'
            : '☐ 🔧 無敵模式（DEV 測試：HP 無限＋攻擊力最高）'
        );
        godBtn.setStyle({
          color: this.godMode ? '#fef08a' : '#cbd5e1',
          backgroundColor: this.godMode ? '#b91c1c' : '#1e293b',
        });
      };

      godBtn.on('pointerdown', () => {
        this.godMode = !this.godMode;
        refreshGodBtn();
      });
    }

    this.add
      .text(
        width / 2,
        535,
        `最高績效: ${save.highScore}  |  累計出勤: ${save.totalRuns}  |  準時下班(通關): ${save.totalClears}`,
        {
          fontSize: '14px',
          color: '#64748b',
        }
      )
      .setOrigin(0.5);
  }

  private startGame(): void {
    SoundSynth.transform();
    this.scene.start('GameScene', {
      stageId: this.selectedStage,
      godMode: import.meta.env.DEV && this.godMode,
    });
  }
}
