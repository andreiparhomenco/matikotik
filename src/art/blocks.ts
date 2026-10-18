import Phaser from 'phaser';
import { canvasTexture, circle, roundRect, shade, type Ctx } from './canvas';

/** Цвета кубиков по числу — как у героев Numberblocks. */
export const BLOCK_COLORS: Record<number, string> = {
  1: '#e8433f',
  2: '#f7931e',
  3: '#ffd23f',
  4: '#5cc25b',
  5: '#38b6e8',
  6: '#8a6cf0',
  7: '#ff6fa3',
  8: '#e04ca0',
  9: '#9aa5b1',
};
const RAINBOW = ['#e8433f', '#f7931e', '#ffd23f', '#5cc25b', '#38b6e8', '#4b6cf0', '#8a6cf0'];

export const CUBE = 64;

function cube(ctx: Ctx, color: string, border: string, borderW = 4): void {
  roundRect(ctx, 2, 2, CUBE - 4, CUBE - 4, 9, color, border, borderW);
  ctx.globalAlpha = 0.35;
  roundRect(ctx, 9, 8, CUBE - 18, 10, 5, '#ffffff');
  ctx.globalAlpha = 1;
}

export function makeBlocks(scene: Phaser.Scene): void {
  for (let n = 1; n <= 9; n++) {
    const c = BLOCK_COLORS[n];
    canvasTexture(scene, `cube_${n}`, CUBE, CUBE, (ctx) => cube(ctx, c, shade(c, -0.4)));
  }
  RAINBOW.forEach((c, i) => canvasTexture(scene, `cube_r${i}`, CUBE, CUBE, (ctx) => cube(ctx, c, shade(c, -0.4))));
  canvasTexture(scene, 'cube_10', CUBE, CUBE, (ctx) => cube(ctx, '#ffffff', '#e8433f', 6));
  canvasTexture(scene, 'cube_100', CUBE, CUBE, (ctx) => cube(ctx, '#fff6f6', '#e8433f', 6));
  canvasTexture(scene, 'cube_build', CUBE, CUBE, (ctx) => cube(ctx, '#ffd23f', '#a07800'));

  // Сотня — квадрат 10 × 10
  canvasTexture(scene, 'hundred', 320, 320, (ctx) => {
    roundRect(ctx, 2, 2, 316, 316, 14, '#ffffff', '#e8433f', 6);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f2a5a3';
    for (let i = 1; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(4 + i * 31.2, 6);
      ctx.lineTo(4 + i * 31.2, 314);
      ctx.moveTo(6, 4 + i * 31.2);
      ctx.lineTo(314, 4 + i * 31.2);
      ctx.stroke();
    }
  });

  // Мордочка на верхнем кубике столбика
  canvasTexture(scene, 'block_face', CUBE, CUBE, (ctx) => {
    for (const x of [22, 42]) {
      circle(ctx, x, 30, 7, '#ffffff', '#2b2230', 2);
      circle(ctx, x + 1, 31, 3.5, '#2b2230');
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2b2230';
    ctx.beginPath();
    ctx.arc(32, 40, 8, 0.3, Math.PI - 0.3);
    ctx.stroke();
  });
}

/** Текстура кубика для единиц числа n (1…9); у семёрки — радуга. */
export function onesCubeKey(n: number, index: number): string {
  if (n === 7) return `cube_r${index % 7}`;
  return `cube_${n}`;
}
