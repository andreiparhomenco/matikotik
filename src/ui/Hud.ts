import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { COLORS } from '../config';
import { save } from '../save/save';
import { Button } from './Button';
import { flyFish } from './effects';
import { txt } from './text';

/** Верхняя панель: кнопка «домой» и счётчик рыбок. */
export class Hud {
  private scene: Phaser.Scene;
  private fishText: Phaser.GameObjects.Text;
  private fishIcon: Phaser.GameObjects.Image;
  readonly container: Phaser.GameObjects.Container;
  /** Рыбки, собранные на этом этапе. */
  gained = 0;

  constructor(scene: Phaser.Scene, onHome?: () => void) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(900);
    const pill = scene.add.graphics();
    pill.fillStyle(0x000000, 0.18);
    pill.fillRoundedRect(1070, 22, 190, 70, 35);
    pill.fillStyle(0xffffff, 0.92);
    pill.fillRoundedRect(1070, 18, 190, 70, 35);
    this.container.add(pill);
    this.fishIcon = scene.add.image(1112, 53, 'item_fish').setScale(0.9);
    this.fishText = txt(scene, 1190, 53, String(save.data.fish), 40);
    this.container.add([this.fishIcon, this.fishText]);
    if (onHome) {
      const home = new Button(scene, 64, 54, '', onHome, { w: 88, h: 76, color: COLORS.primary, icon: 'ic_home', iconScale: 0.85 });
      this.container.add(home);
    }
  }

  /** Добавить рыбок: они прилетают к счётчику из точки (x, y). */
  addFish(n: number, x = 640, y = 360): void {
    if (n === 0) return;
    if (n < 0) {
      save.addFish(n);
      this.gained = Math.max(0, this.gained + n);
      this.refresh();
      this.scene.tweens.add({ targets: this.fishText, scale: 1.4, duration: 120, yoyo: true });
      return;
    }
    for (let i = 0; i < n; i++) {
      this.scene.time.delayedCall(i * 120, () =>
        flyFish(this.scene, x + (Math.random() * 60 - 30), y, 1112, 53, () => {
          save.addFish(1);
          this.gained++;
          sfx.fish();
          this.refresh();
          this.scene.tweens.add({ targets: this.fishIcon, scale: 1.2, duration: 90, yoyo: true });
        }),
      );
    }
  }

  refresh(): void {
    this.fishText.setText(String(save.data.fish));
  }
}
