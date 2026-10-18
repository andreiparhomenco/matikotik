import Phaser from 'phaser';
import { HATS } from '../art/props';
import { sfx } from '../audio/sfx';
import { H, W } from '../config';
import { COLORS_SHOP } from '../data/wardrobe';
import { Cat } from '../game/Cat';
import { save } from '../save/save';
import { burst } from '../ui/effects';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

interface Item {
  id: string;
  name: string;
  price: number;
  kind: 'color' | 'hat';
  swatch?: string;
}

/** Гардероб: окраски и шапочки за рыбок. */
export class WardrobeScene extends BaseScene {
  private cat: Cat | null = null;
  private cards: Phaser.GameObjects.Container[] = [];

  constructor() {
    super('Wardrobe');
  }

  create(): void {
    this.initBase({});
    this.add.image(W / 2, H / 2, 'bg_hide');
    title(this, W / 2, 56, 'Гардероб котика', 52, '#ff6fa3');
    this.time.delayedCall(300, () => void this.say(['w_title']));
    this.cards = [];
    this.cat = null;
    this.buildCat();

    const items: Item[] = [
      ...COLORS_SHOP.map((c) => ({ id: c.id, name: c.name, price: c.price, kind: 'color' as const, swatch: c.swatch })),
      { id: 'none', name: 'Без шапки', price: 0, kind: 'hat' as const },
      ...HATS.map((h) => ({ id: h.id, name: h.name, price: h.price, kind: 'hat' as const })),
    ];
    const cols = 6;
    items.forEach((it, i) => {
      const x = 470 + (i % cols) * 135;
      const y = 175 + Math.floor(i / cols) * 165;
      this.cards.push(this.card(it, x, y));
    });
  }

  private buildCat(): void {
    this.cat?.destroy();
    this.cat = new Cat(this, 190, 560).setScale(1.6);
    this.cat.sit();
  }

  private owned(it: Item): boolean {
    return it.price === 0 || save.data.owned.includes(it.id);
  }

  private equipped(it: Item): boolean {
    if (it.kind === 'color') return save.data.equipped.color === it.id;
    return (save.data.equipped.hat ?? 'none') === it.id;
  }

  private card(it: Item, x: number, y: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const draw = () => {
      c.removeAll(true);
      const g = this.add.graphics();
      const on = this.equipped(it);
      g.fillStyle(0x000000, 0.15);
      g.fillRoundedRect(-60, -64, 120, 150, 20);
      g.fillStyle(on ? 0xd8f5d0 : 0xffffff, 1);
      g.fillRoundedRect(-60, -70, 120, 150, 20);
      g.lineStyle(5, on ? 0x4cbf56 : 0xf2d7a6, 1);
      g.strokeRoundedRect(-60, -70, 120, 150, 20);
      c.add(g);
      if (it.kind === 'color') {
        const sw = this.add.graphics();
        sw.fillStyle(Phaser.Display.Color.HexStringToColor(it.swatch!).color, 1);
        sw.fillCircle(0, -22, 32);
        sw.lineStyle(4, 0x3b2f4a, 0.4);
        sw.strokeCircle(0, -22, 32);
        c.add(sw);
      } else if (it.id !== 'none') {
        c.add(this.add.image(0, -22, it.id).setScale(0.65));
      } else {
        c.add(txt(this, 0, -22, '✕', 48, { color: '#b0b7c3' }));
      }
      c.add(txt(this, 0, 28, it.name, 18, { weight: '800', wrap: 110 }));
      if (this.owned(it)) {
        c.add(txt(this, 0, 58, on ? 'Надето' : 'Надеть', 20, { color: on ? '#4cbf56' : '#3a8dde' }));
      } else {
        c.add(this.add.image(-18, 58, 'item_fish').setScale(0.45));
        c.add(txt(this, 16, 58, String(it.price), 24, { color: '#ff9f43' }));
      }
    };
    draw();
    c.setData('redraw', draw);
    c.setSize(120, 150);
    c.setInteractive(new Phaser.Geom.Rectangle(0, 0, 120, 150), Phaser.Geom.Rectangle.Contains);
    c.input!.cursor = 'pointer';
    c.on('pointerdown', () => this.choose(it, c));
    return c;
  }

  private choose(it: Item, c: Phaser.GameObjects.Container): void {
    if (!this.owned(it)) {
      if (save.data.fish < it.price) {
        sfx.wrong();
        void this.say(['w_need']);
        this.tweens.add({ targets: c, angle: { from: -6, to: 6 }, duration: 60, yoyo: true, repeat: 3, onComplete: () => c.setAngle(0) });
        return;
      }
      save.update((d) => {
        d.fish -= it.price;
        d.owned.push(it.id);
      });
      this.hud.refresh();
      sfx.correct();
      void this.say(['w_buy']);
      burst(this, c.x, c.y);
    } else {
      sfx.pop();
    }
    save.update((d) => {
      if (it.kind === 'color') d.equipped.color = it.id;
      else d.equipped.hat = it.id === 'none' ? null : it.id;
    });
    this.buildCat();
    this.cat!.hop(50);
    for (const card of this.cards) (card.getData('redraw') as () => void)();
  }
}

