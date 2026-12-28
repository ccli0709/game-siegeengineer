import Phaser from 'phaser';
import { generateAllTextures } from '../graphics/ProceduralTextures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    this.load.tilemapTiledJSON('stage1_office', 'maps/stage1-office.json');
    this.load.tilemapTiledJSON('stage2_plant', 'maps/stage2-plant.json');
  }

  create(): void {
    generateAllTextures(this);
    this.scene.start('TitleScene');
  }
}
