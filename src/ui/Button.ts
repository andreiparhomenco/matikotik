import Phaser from 'phaser';
import { unlockAudio } from '../audio/context';
import { sfx } from '../audio/sfx';
import { COLORS, FONT } from '../config';

export interface ButtonOpts {
  w?: number;
  h?: number;
  color?: number;
  textColor?: string;
  size?: number;
  icon?: string;
  iconScale?: number;
  radius?: number;
}

function darker(c: number, k = 0.75): number {
  const r = Math.round(((c >> 16) & 255) * k);
  const g = Math.round(((c >> 8) & 255) * k);
  const b = Math.round((c & 255) * k);
  return (r << 16) | (g << 8) | b;
}

/** Большая мягкая кнопка: подпрыгивает под мышкой, щёлкает при нажатии. */
export class Button extends Phaser.GameObjects.Container {
  readonly w: number;
  readonly h: number;
  private bg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text | null = null;
  icon: Phaser.GameObjects.Image | null = null;
  private color: number;
  private radius: number;
  private enabled = true;
  private pulseTween: Phaser.Tweens.Tween | null = null;
  value: unknown;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, onClick: () => void, opts: ButtonOpts = {}) {
    super(scene, x, y);
    this.w = opts.w ?? 220;
    this.h = opts.h ?? 100;
    this.color = opts.color ?? COLORS.primary;
    this.radius = opts.radius ?? Math.min(28, this.h / 2.5);
    this.bg = scene.add.graphics();
    this.add(this.bg);
    this.draw(this.color);

    if (opts.icon) {
      this.icon = scene.add.image(0, text ? -this.h * 0.12 : -2, opts.icon).setScale(opts.iconScale ?? 1);
      this.add(this.icon);
    }
    if (text) {
      const size = opts.size ?? Math.round(this.h * 0.42);
      this.label = scene.add
        .text(0, opts.icon ? this.h * 0.28 : -3, text, {
          fontFamily: FONT,
          fontSize: `${size}px`,
          fontStyle: '900',
          color: opts.textColor ?? '#ffffff',
          stroke: '#00000022',
          strokeThickness: 0,
          align: 'center',
          resolution: 2,
        })
        .setOrigin(0.5);
      this.add(this.label);
    }

    this.setSize(this.w, this.h);
    // У контейнера область нажатия отсчитывается от левого верхнего угла: 0…w, 0…h.
    this.setInteractive(new Phaser.Geom.Rectangle(0, 0, this.w, this.h), Phaser.Geom.Rectangle.Contains);
    this.input!.cursor = 'pointer';
    this.on('pointerover', () => {
      if (!this.enabled) return;
      sfx.hover();
      scene.tweens.add({ targets: this, scale: 1.06, duration: 120, ease: 'Back.Out' });
    });
    this.on('pointerout', () => scene.tweens.add({ targets: this, scale: 1, duration: 120 }));
    this.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e?.stopPropagation();
      unlockAudio();
      if (!this.enabled) return;
      sfx.click();
      scene.tweens.add({ targets: this, scale: 0.94, duration: 70, yoyo: true });
      onClick();
    });
    scene.add.existing(this);
  }

  private draw(color: number): void {
    const { w, h, radius: r } = this;
    this.bg.clear();
    this.bg.fillStyle(0x000000, 0.18);
    this.bg.fillRoundedRect(-w / 2, -h / 2 + 8, w, h, r);
    this.bg.fillStyle(darker(color), 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, r);
    this.bg.fillStyle(color, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h - 4, r);
    this.bg.fillStyle(0xffffff, 0.22);
    this.bg.fillRoundedRect(-w / 2 + 10, -h / 2 + 6, w - 20, h * 0.28, Math.max(4, r - 8));
  }

  setColor(color: number): this {
    this.color = color;
    this.draw(color);
    return this;
  }

  setEnabled(on: boolean): this {
    this.enabled = on;
    this.setAlpha(on ? 1 : 0.5);
    return this;
  }

  /** Временная подсветка (зелёная — верно, красная — ошибка). */
  flash(color: number, ms = 600): void {
    this.draw(color);
    this.scene.time.delayedCall(ms, () => this.active && this.draw(this.color));
  }

  shake(): void {
    const x0 = this.x;
    this.scene.tweens.add({
      targets: this,
      x: { from: x0 - 12, to: x0 + 12 },
      duration: 60,
      yoyo: true,
      repeat: 3,
      onComplete: () => (this.x = x0),
    });
  }

  /** Подсказка: кнопка мягко пульсирует. */
  pulse(on: boolean): void {
    this.pulseTween?.stop();
    this.pulseTween = null;
    this.setScale(1);
    if (on) {
      this.pulseTween = this.scene.tweens.add({ targets: this, scale: 1.12, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
  }
}
