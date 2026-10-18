import Phaser from 'phaser';
import { FONT, INK } from '../config';

export interface TextOpts {
  color?: string;
  stroke?: string;
  strokeThickness?: number;
  align?: 'left' | 'center' | 'right';
  wrap?: number;
  weight?: '700' | '800' | '900';
}

/** Крупный округлый текст с обводкой. Точка привязки — центр. */
export function txt(scene: Phaser.Scene, x: number, y: number, s: string, size: number, opts: TextOpts = {}): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, s, {
    fontFamily: FONT,
    fontSize: `${size}px`,
    fontStyle: opts.weight ?? '900',
    color: opts.color ?? INK,
    stroke: opts.stroke ?? '#ffffff',
    strokeThickness: opts.strokeThickness ?? (opts.stroke === undefined ? 0 : Math.max(4, size / 8)),
    align: opts.align ?? 'center',
    wordWrap: opts.wrap ? { width: opts.wrap, useAdvancedWrap: true } : undefined,
    resolution: 2,
  });
  t.setOrigin(0.5);
  return t;
}

/** Белый текст с цветной обводкой — для заголовков. */
export function title(scene: Phaser.Scene, x: number, y: number, s: string, size: number, stroke = '#3a7bd5'): Phaser.GameObjects.Text {
  const t = txt(scene, x, y, s, size, { color: '#ffffff', stroke, strokeThickness: Math.max(6, size / 7) });
  t.setShadow(0, size / 14, 'rgba(0,0,0,0.25)', 0, true, true);
  return t;
}
