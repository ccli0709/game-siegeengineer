import Phaser from 'phaser';
import { SaveManager } from '../systems/SaveManager';
import type { RunStats, StageId } from '../types/game';

export class ResultScene extends Phaser.Scene {
  private stats!: RunStats;
  private stageId: StageId = 'stage1_office';
  private godMode = false;

  constructor() {
    super('ResultScene');
  }

  init(data: { stats: RunStats; stageId?: StageId; godMode?: boolean }): void {
    this.stats = data.stats;
    this.stageId = data.stageId ?? 'stage1_office';
    this.godMode = Boolean(import.meta.env.DEV && data.godMode);
  }

  create(): void {
    const { width, height } = this.scale;
    const save = SaveManager.recordRun(this.stats.score, this.stats.victory);

    this.add.rectangle(width / 2, height / 2, width, height, 0x0f172a);

    const headline = this.stats.victory
      ? this.stageId === 'stage1_office'
        ? '🎉 第 1 關通關！準備前往廠區支援'
        : '🏆 全廠區制霸！準時打卡下班！'
      : '💀 過勞送醫 / 系統崩潰';
    const headColor = this.stats.victory ? '#4ade80' : '#f87171';

    this.add
      .text(width / 2, 100, headline, {
        fontSize: '38px',
        fontStyle: 'bold',
        color: headColor,
      })
      .setOrigin(0.5);

    const sec = Math.round(this.stats.elapsedMs / 1000);
    const lines = [
      `本局績效分數：${this.stats.score}（歷史最高：${save.highScore}）`,
      `擊退同事/故障設備：${this.stats.kills}`,
      `喝下冰美式能量飲：${this.stats.orbsCollected} 杯`,
      `變身次數：${this.stats.transformations} 次`,
      `出勤時間：${sec} 秒`,
      `獲得神諭：${this.stats.oraclesPicked.length > 0 ? this.stats.oraclesPicked.join('、') : '無'}`,
    ];

    this.add
      .text(width / 2, 275, lines.join('\n'), {
        fontSize: '18px',
        color: '#e2e8f0',
        align: 'center',
        lineSpacing: 12,
      })
      .setOrigin(0.5);

    if (this.stats.victory && this.stageId === 'stage1_office') {
      const nextBtn = this.add
        .text(width / 2, 405, '➡ 前往第 2 關：空汙嚴重廠區', {
          fontSize: '21px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: '#9333ea',
          padding: { x: 22, y: 10 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      nextBtn.on('pointerdown', () =>
        this.scene.start('GameScene', { stageId: 'stage2_plant', godMode: this.godMode })
      );
    }

    const retryBtn = this.add
      .text(width / 2 - 120, 465, '🔄 再次加班', {
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#2563eb',
        padding: { x: 18, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    retryBtn.on('pointerdown', () =>
      this.scene.start('GameScene', { stageId: this.stageId, godMode: this.godMode })
    );

    const titleBtn = this.add
      .text(width / 2 + 120, 465, '🏠 回到標題', {
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#e2e8f0',
        backgroundColor: '#334155',
        padding: { x: 18, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    titleBtn.on('pointerdown', () => this.scene.start('TitleScene'));
  }
}
