import Phaser from 'phaser';
import { MAP_NODES } from '../art/backgrounds';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { COLORS, H, W } from '../config';
import { STAGES } from '../data/levels';
import { Cat } from '../game/Cat';
import { save } from '../save/save';
import { Button } from '../ui/Button';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

/** Карта путешествия: 10 этапов, следующий открывается после прохождения предыдущего. */
export class MapScene extends BaseScene {
  private cat!: Cat;
  private walking = false;

  constructor() {
    super('Map');
  }

  create(): void {
    this.initBase({ homeTo: 'Title' });
    this.walking = false;
    music.play('happy');
    this.add.image(W / 2, H / 2, 'bg_map');
    title(this, W / 2, 50, 'Куда пойдём?', 52);

    // Тропинка
    const path = this.add.graphics();
    for (let i = 0; i < MAP_NODES.length - 1; i++) {
      const [x1, y1] = MAP_NODES[i];
      const [x2, y2] = MAP_NODES[i + 1];
      const open = i + 1 < save.data.unlocked;
      const steps = Math.floor(Phaser.Math.Distance.Between(x1, y1, x2, y2) / 22);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        path.fillStyle(open ? 0xfff3c4 : 0xffffff, open ? 1 : 0.55);
        path.fillCircle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 6);
      }
    }

    const unlocked = Math.min(save.data.unlocked, STAGES.length);
    STAGES.forEach((st, i) => {
      const [x, y] = MAP_NODES[i];
      const open = i < unlocked;
      const node = this.add.container(x, y);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.2);
      g.fillCircle(0, 6, 46);
      g.fillStyle(open ? (i === unlocked - 1 ? COLORS.yellow : 0xffffff) : 0xb8bcc6, 1);
      g.fillCircle(0, 0, 46);
      g.lineStyle(6, open ? 0x3a8dde : 0x7d8592, 1);
      g.strokeCircle(0, 0, 46);
      node.add(g);
      let icon: Phaser.GameObjects.Image;
      if (st.icon === 'dragon_icon') icon = this.add.image(0, 4, 'dragon', 0).setDisplaySize(84, 76);
      else {
        icon = this.add.image(0, 0, st.icon);
        const s = 58 / Math.max(icon.width, icon.height);
        icon.setScale(s);
      }
      node.add(icon);
      if (!open) {
        icon.setAlpha(0.35);
        node.add(this.add.image(24, 22, 'lock').setScale(0.55));
      }
      node.add(txt(this, 0, 64, st.name, 22, { color: '#ffffff', stroke: '#3b2f4a', strokeThickness: 6 }));
      const stars = save.data.stars[st.id] ?? 0;
      for (let k = 0; k < 3; k++) {
        node.add(this.add.image(-30 + k * 30, -54, k < stars ? 'star' : 'star_empty').setScale(0.36));
      }
      node.setSize(110, 110);
      node.setInteractive(new Phaser.Geom.Circle(55, 55, 52), Phaser.Geom.Circle.Contains);
      if (open) {
        node.input!.cursor = 'pointer';
        node.on('pointerover', () => this.tweens.add({ targets: node, scale: 1.1, duration: 120 }));
        node.on('pointerout', () => this.tweens.add({ targets: node, scale: 1, duration: 120 }));
        node.on('pointerdown', () => this.openStage(i));
        if (i === unlocked - 1) this.tweens.add({ targets: icon, angle: { from: -8, to: 8 }, duration: 600, yoyo: true, repeat: -1 });
      } else {
        node.on('pointerdown', () => {
          sfx.wrong();
          this.tweens.add({ targets: node, x: { from: x - 8, to: x + 8 }, duration: 50, yoyo: true, repeat: 2, onComplete: () => node.setX(x) });
        });
      }
    });

    const [cx, cy] = MAP_NODES[unlocked - 1];
    this.cat = new Cat(this, cx - 40, cy + 20).setScale(0.55);
    this.cat.sit();

    new Button(this, 120, H - 60, 'Гардероб', () => this.go('Wardrobe'), { w: 210, h: 80, color: COLORS.pink, size: 32 });
    this.time.delayedCall(300, () => void this.say(['m_where']));
  }

  private openStage(i: number): void {
    if (this.walking) return;
    this.walking = true;
    const [x, y] = MAP_NODES[i];
    this.cat.face(x < this.cat.x).run();
    this.tweens.add({
      targets: this.cat,
      x: x - 40,
      y: y + 20,
      duration: Math.min(900, 200 + Phaser.Math.Distance.Between(this.cat.x, this.cat.y, x, y) * 1.2),
      onComplete: () => {
        this.cat.happy();
        this.time.delayedCall(250, () => this.go(STAGES[i].scene, { stage: i }));
      },
    });
  }
}
