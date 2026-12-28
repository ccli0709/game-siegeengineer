import Phaser from 'phaser';
import { SaveManager } from '../systems/SaveManager';
import { SoundSynth } from '../systems/SoundSynth';

export class TitleScene extends Phaser.Scene {
  private godMode = false;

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
      { key: 'form_human', label: '1: 工程師', x: width / 2 - 180 },
      { key: 'form_ox', label: '2: 蠻牛(破甲)', x: width / 2 - 60 },
      { key: 'form_horse', label: '3: 駿馬(極速)', x: width / 2 + 65 },
      { key: 'form_dog', label: '4: 忠犬(低身)', x: width / 2 + 185 },
    ];
    for (const f of forms) {
      this.add.image(f.x, 225, f.key).setScale(1.3);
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

    const startBtn = this.add
      .text(width / 2, 445, '▶ 打卡上班（開始第 1 關：幾十年的破舊辦公室）', {
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#2563eb',
        padding: { x: 22, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    startBtn.on('pointerover', () => startBtn.setStyle({ backgroundColor: '#1d4ed8' }));
    startBtn.on('pointerout', () => startBtn.setStyle({ backgroundColor: '#2563eb' }));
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
    this.scene.start('GameScene', { godMode: import.meta.env.DEV && this.godMode });
  }
}
