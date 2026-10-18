import Phaser from 'phaser';
import { makeBackgrounds, makeRunnerLayers } from '../art/backgrounds';
import { makeBlocks } from '../art/blocks';
import { makeCatTexture } from '../art/cat';
import { makeDragon } from '../art/dragon';
import { makeProps } from '../art/props';
import { music } from '../audio/music';
import { setMuted } from '../audio/context';
import { save } from '../save/save';

/** Рисует все картинки игры и открывает титульный экран. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    makeProps(this);
    makeBlocks(this);
    makeBackgrounds(this);
    for (const t of ['home', 'garden', 'forest', 'river'] as const) makeRunnerLayers(this, t);
    makeDragon(this);
    makeCatTexture(this, save.data.equipped.color);

    setMuted(!save.data.sound);
    music.setEnabled(save.data.music);

    // Для проверки: ?scene=Dragon&stage=9&tier=3 сразу открывает нужную сцену.
    const params = new URLSearchParams(location.search);
    const scene = params.get('scene');
    const tier = Number(params.get('tier'));
    if (tier >= 1 && tier <= 5) save.data.startTier = tier as 1 | 2 | 3 | 4 | 5;
    if (scene) {
      this.scene.start(scene, { stage: Number(params.get('stage') ?? 0), demo: true });
      return;
    }
    this.scene.start('Title');
  }
}
