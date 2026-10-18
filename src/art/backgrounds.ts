import Phaser from 'phaser';
import { BLOCK_COLORS } from './blocks';
import { canvasTexture, circle, ellipse, poly, roundRect, seeded, shade, vGradient, type Ctx } from './canvas';
import { fishShape } from './props';

export const W = 1280;
export const H = 720;

/** Повторить рисование со сдвигом ±W, чтобы слой бесшовно повторялся по горизонтали. */
function wrap(x: number, draw: (x: number) => void): void {
  draw(x);
  draw(x - W);
  draw(x + W);
}

function sky(ctx: Ctx, top: string, bottom: string, h = H): void {
  ctx.fillStyle = vGradient(ctx, 0, h, [
    [0, top],
    [1, bottom],
  ]);
  ctx.fillRect(0, 0, W, h);
}

function cloud(ctx: Ctx, x: number, y: number, s: number, color = '#ffffff'): void {
  ctx.globalAlpha = 0.9;
  for (const [dx, dy, r] of [
    [0, 0, 30],
    [32, -14, 36],
    [68, 0, 30],
    [34, 10, 30],
  ])
    circle(ctx, x + dx * s, y + dy * s, r * s, color);
  ctx.globalAlpha = 1;
}

function sun(ctx: Ctx, x: number, y: number): void {
  ctx.globalAlpha = 0.25;
  circle(ctx, x, y, 90, '#fff6b0');
  ctx.globalAlpha = 1;
  circle(ctx, x, y, 56, '#ffe066', '#f5b800', 4);
}

/** Холмы по синусоиде с целым числом периодов — бесшовно. */
function hills(ctx: Ctx, base: number, amp: number, waves: number[], color: string, phase = 0): void {
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) {
    let y = base;
    waves.forEach((k, i) => (y -= Math.sin(((x / W) * k + phase + i * 0.37) * Math.PI * 2) * (amp / (i + 1))));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function roundTree(ctx: Ctx, x: number, ground: number, s: number, crown: string, fruit?: string): void {
  roundRect(ctx, x - 10 * s, ground - 90 * s, 20 * s, 90 * s, 6 * s, '#8a5a2b', '#5a3a1e', 3);
  const parts: [number, number, number][] = [
    [0, -120, 50],
    [-36, -96, 36],
    [36, -96, 36],
    [0, -80, 40],
  ];
  for (const [dx, dy, r] of parts) circle(ctx, x + dx * s, ground + dy * s, r * s, crown, shade(crown, -0.35), 3);
  if (fruit) {
    const rnd = seeded(Math.round(x * 7));
    for (let i = 0; i < 6; i++)
      circle(ctx, x + (rnd() * 90 - 45) * s, ground + (-140 + rnd() * 70) * s, 7 * s, fruit, shade(fruit, -0.4), 2);
  }
}

function pine(ctx: Ctx, x: number, ground: number, s: number, color: string): void {
  roundRect(ctx, x - 7 * s, ground - 30 * s, 14 * s, 30 * s, 3, '#6b4423');
  for (let i = 0; i < 3; i++) {
    const y = ground - 26 * s - i * 34 * s;
    const w = (58 - i * 12) * s;
    poly(ctx, [x - w, y, x, y - 60 * s, x + w, y], color, shade(color, -0.35), 3);
  }
}

function house(ctx: Ctx, x: number, ground: number, w: number, h: number, wall: string, roof: string): void {
  roundRect(ctx, x, ground - h, w, h, 4, wall, shade(wall, -0.35), 3);
  poly(ctx, [x - 14, ground - h, x + w / 2, ground - h - w * 0.5, x + w + 14, ground - h], roof, shade(roof, -0.35), 3);
  roundRect(ctx, x + w * 0.2, ground - h * 0.7, w * 0.25, w * 0.25, 4, '#bfe7ff', '#5a6c80', 3);
  roundRect(ctx, x + w * 0.58, ground - h * 0.48, w * 0.24, h * 0.48, 4, shade(wall, -0.25), shade(wall, -0.45), 3);
}

function flowers(ctx: Ctx, x0: number, x1: number, y: number, seed: number): void {
  const r = seeded(seed);
  for (let x = x0; x < x1; x += 22 + r() * 30) {
    const c = ['#ff6f91', '#ffd23f', '#ffffff', '#b28dff'][Math.floor(r() * 4)];
    const yy = y + r() * 20;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3d8a2e';
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x, yy + 14);
    ctx.stroke();
    for (let i = 0; i < 5; i++) circle(ctx, x + Math.cos(i * 1.26) * 5, yy + Math.sin(i * 1.26) * 5, 4, c);
    circle(ctx, x, yy, 3, '#ffb300');
  }
}

// ---------- слои бегового уровня ----------

export type RunnerTheme = 'home' | 'garden' | 'forest' | 'river';

const RUN_SKY: Record<RunnerTheme, [string, string]> = {
  home: ['#7cc8ff', '#d9f1ff'],
  garden: ['#8fd3ff', '#e9f8ff'],
  forest: ['#79c7c9', '#d6f2dd'],
  river: ['#6ec0ff', '#ddf3ff'],
};

/** Высота полосы земли на беговых уровнях. */
export const GROUND_H = 130;
export const GROUND_Y = H - GROUND_H;

export function makeRunnerLayers(scene: Phaser.Scene, theme: RunnerTheme): void {
  canvasTexture(scene, `${theme}_sky`, W, H, (c) => {
    sky(c, ...RUN_SKY[theme]);
    sun(c, 1080, 120);
    cloud(c, 160, 110, 1);
    cloud(c, 520, 70, 0.8);
    cloud(c, 820, 150, 0.6);
  });

  canvasTexture(scene, `${theme}_far`, W, H, (c) => {
    switch (theme) {
      case 'home':
        hills(c, 470, 30, [2, 3], '#a6dc8a');
        [60, 300, 560, 820, 1060].forEach((x, i) =>
          house(c, x, 480, 120 + (i % 2) * 30, 110 + (i % 3) * 20, ['#ffe0a3', '#ffd0d0', '#d6e8ff', '#e8ffd6', '#f6d6ff'][i], ['#e8433f', '#8a6cf0', '#f7931e', '#38b6e8', '#5cc25b'][i]),
        );
        break;
      case 'garden':
        hills(c, 430, 50, [1, 3], '#b8e6a0');
        hills(c, 500, 30, [2, 5], '#9ad682', 0.3);
        break;
      case 'forest':
        hills(c, 420, 40, [2, 3], '#6fb88a');
        for (let x = 0; x < W; x += 70) wrap(x, (xx) => pine(c, xx, 520, 0.9 + ((x / 70) % 3) * 0.15, '#3e8f62'));
        break;
      case 'river':
        hills(c, 440, 40, [1, 2], '#a8dc96');
        for (let x = 40; x < W; x += 160) wrap(x, (xx) => roundTree(c, xx, 500, 0.6, '#6cc06a'));
        break;
    }
  });

  canvasTexture(scene, `${theme}_near`, W, H, (c) => {
    const g = GROUND_Y + 6;
    switch (theme) {
      case 'home':
        for (let x = 0; x < W; x += 40) {
          roundRect(c, x + 6, g - 80, 26, 80, 8, '#fff8ec', '#b8a48a', 3);
        }
        roundRect(c, 0, g - 60, W, 12, 4, '#fff8ec', '#b8a48a', 3);
        [100, 500, 900].forEach((x) => wrap(x, (xx) => circle(c, xx, g - 20, 40, '#5cc25b', '#2f7a2f', 3)));
        flowers(c, 0, W, g - 30, 3);
        break;
      case 'garden':
        [120, 440, 760, 1080].forEach((x) => wrap(x, (xx) => roundTree(c, xx, g, 1.1, '#5cc25b', '#ef4b4b')));
        flowers(c, 0, W, g - 24, 7);
        break;
      case 'forest':
        [80, 380, 700, 1000].forEach((x, i) =>
          wrap(x, (xx) => {
            roundRect(c, xx - 22, g - 330, 44, 330, 10, '#7a4f2a', '#4a2e16', 4);
            circle(c, xx, g - 360, 110, i % 2 ? '#2f8a4f' : '#3d9a5a', '#1f5c34', 4);
          }),
        );
        [230, 560, 860, 1180].forEach((x) =>
          wrap(x, (xx) => {
            roundRect(c, xx - 6, g - 26, 12, 26, 4, '#fff4e0', '#a08870', 2);
            ellipse(c, xx, g - 26, 18, 12, '#e8433f', '#8f1f1c', 2);
          }),
        );
        break;
      case 'river':
        c.fillStyle = vGradient(c, g - 70, g + 10, [
          [0, '#5ec2f0'],
          [1, '#2f8fd0'],
        ]);
        c.fillRect(0, g - 70, W, 80);
        c.globalAlpha = 0.6;
        for (let x = 20; x < W; x += 90) roundRect(c, x, g - 50 + (x % 3) * 12, 40, 5, 3, '#ffffff');
        c.globalAlpha = 1;
        for (let x = 0; x < W; x += 34) {
          c.lineWidth = 6;
          c.strokeStyle = '#5a9a3a';
          c.beginPath();
          c.moveTo(x, g - 64);
          c.quadraticCurveTo(x + 8, g - 110, x + 2, g - 140 - (x % 5) * 6);
          c.stroke();
          if (x % 3 === 0) roundRect(c, x - 2, g - 150 - (x % 5) * 6, 10, 26, 5, '#8a5a2b');
        }
        break;
    }
  });

  canvasTexture(scene, `${theme}_ground`, 256, GROUND_H, (c) => {
    if (theme === 'river') {
      c.fillStyle = '#2f8fd0';
      c.fillRect(0, 0, 256, GROUND_H);
      for (let i = 0; i < 4; i++) roundRect(c, i * 64 + 2, 6, 60, 44, 6, '#c68b4e', '#7a4f26', 3);
      roundRect(c, 0, 50, 256, 12, 2, '#8a5a2b');
      c.globalAlpha = 0.5;
      for (let x = 10; x < 256; x += 60) roundRect(c, x, 80 + (x % 2) * 20, 36, 5, 3, '#ffffff');
      c.globalAlpha = 1;
      return;
    }
    const grass = theme === 'forest' ? '#4c9e4c' : '#6ccf5a';
    const dirt = theme === 'forest' ? '#7a5434' : '#a8743f';
    c.fillStyle = dirt;
    c.fillRect(0, 0, 256, GROUND_H);
    c.fillStyle = shade(dirt, -0.15);
    for (const [x, y] of [
      [30, 60],
      [120, 90],
      [200, 50],
      [80, 110],
    ])
      ellipse(c, x, y, 14, 8, shade(dirt, -0.15));
    c.fillStyle = grass;
    c.fillRect(0, 0, 256, 26);
    for (let x = 0; x < 256; x += 16) poly(c, [x, 26, x + 8, 34, x + 16, 26], grass);
    c.fillStyle = shade(grass, 0.25);
    c.fillRect(0, 0, 256, 6);
  });
}

// ---------- статичные фоны ----------

export function makeBackgrounds(scene: Phaser.Scene): void {
  // Город Столбиков
  canvasTexture(scene, 'bg_city', W, H, (c) => {
    sky(c, '#86d0ff', '#e6f6ff');
    cloud(c, 140, 100, 0.9);
    cloud(c, 900, 70, 0.7);
    const r = seeded(11);
    for (let x = -20; x < W; x += 90) {
      const n = 1 + Math.floor(r() * 9);
      const h = 3 + Math.floor(r() * 6);
      const col = BLOCK_COLORS[n];
      for (let k = 0; k < h; k++) roundRect(c, x, 560 - (k + 1) * 34, 70, 32, 6, shade(col, 0.35), shade(col, -0.2), 2);
    }
    c.fillStyle = '#c9ced8';
    c.fillRect(0, 560, W, 160);
    c.fillStyle = '#e4e7ee';
    c.fillRect(0, 560, W, 14);
    for (let x = 0; x < W; x += 120) roundRect(c, x + 20, 640, 70, 10, 5, '#ffffff');
  });

  // Прыжки по столбикам
  canvasTexture(scene, 'bg_jump', W, H, (c) => {
    sky(c, '#a0d8ff', '#fff3d6');
    sun(c, 1120, 110);
    cloud(c, 120, 140, 1);
    cloud(c, 560, 90, 0.8);
    cloud(c, 860, 200, 0.6);
    hills(c, 620, 30, [1, 3], '#b8e6a0');
    c.fillStyle = '#8fd47a';
    c.fillRect(0, 660, W, 60);
  });

  // Прятки — комната
  canvasTexture(scene, 'bg_hide', W, H, (c) => {
    c.fillStyle = '#ffe9c7';
    c.fillRect(0, 0, W, 470);
    c.globalAlpha = 0.35;
    for (let x = 0; x < W; x += 60) for (let y = 20; y < 460; y += 60) circle(c, x + ((y / 60) % 2) * 30, y, 6, '#ffb08a');
    c.globalAlpha = 1;
    roundRect(c, 470, 70, 340, 230, 10, '#bfe7ff', '#8a5a2b', 10);
    c.lineWidth = 8;
    c.strokeStyle = '#8a5a2b';
    c.beginPath();
    c.moveTo(640, 70);
    c.lineTo(640, 300);
    c.moveTo(470, 185);
    c.lineTo(810, 185);
    c.stroke();
    cloud(c, 520, 130, 0.5);
    roundRect(c, 120, 110, 140, 110, 6, '#fff', '#c68b4e', 8);
    circle(c, 190, 165, 30, '#ffd23f');
    roundRect(c, 1000, 120, 120, 90, 6, '#fff', '#c68b4e', 8);
    poly(c, [1020, 200, 1060, 150, 1100, 200], '#5cc25b');
    c.fillStyle = vGradient(c, 470, H, [
      [0, '#c68b4e'],
      [1, '#a8743f'],
    ]);
    c.fillRect(0, 470, W, 250);
    c.strokeStyle = '#8a5a2b';
    c.lineWidth = 3;
    for (let y = 500; y < H; y += 46) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }
    ellipse(c, 640, 640, 420, 60, '#e85d75');
    ellipse(c, 640, 640, 360, 44, '#f6a3b2');
    roundRect(c, 0, 458, W, 16, 4, '#fff8ec', '#c9b79c', 3);
  });

  // Боулинг — стена зала (дорожку рисует сцена)
  canvasTexture(scene, 'bg_bowling', W, H, (c) => {
    c.fillStyle = vGradient(c, 0, H, [
      [0, '#2a2350'],
      [1, '#463a7a'],
    ]);
    c.fillRect(0, 0, W, H);
    const neon = ['#ff5c8a', '#5cc8ff', '#ffd23f', '#7fe07a'];
    neon.forEach((col, i) => {
      c.globalAlpha = 0.8;
      roundRect(c, 60 + i * 300, 40, 220, 14, 7, col);
      c.globalAlpha = 0.25;
      roundRect(c, 50 + i * 300, 30, 240, 34, 17, col);
    });
    c.globalAlpha = 1;
    for (let i = 0; i < 12; i++) circle(c, 50 + i * 110, 120 + (i % 2) * 30, 4, '#ffffff');
  });

  // Шахта лифта (повторяется по вертикали)
  canvasTexture(scene, 'shaft', 512, 512, (c) => {
    const layers = ['#9c6b3f', '#8a5a33', '#7a4f2a', '#6b4423'];
    layers.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(0, i * 128, 512, 128);
    });
    const r = seeded(5);
    for (let i = 0; i < 26; i++) {
      const x = r() * 512;
      const y = r() * 512;
      ellipse(c, x, y, 10 + r() * 18, 7 + r() * 10, ['#b0a49a', '#8c8077', '#c9b8a6'][i % 3], '#5a4a40', 2);
    }
    c.lineWidth = 4;
    c.strokeStyle = '#4a2e16';
    for (let i = 0; i < 5; i++) {
      const x = r() * 512;
      const y = r() * 512;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 20, y + 30, x + 5, y + 60);
      c.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x = 40 + r() * 430;
      const y = r() * 512;
      poly(c, [x, y, x + 10, y - 22, x + 20, y], '#7fe3ff', '#2a8fb8', 2);
    }
  });

  // Логово дракона
  canvasTexture(scene, 'bg_cave', W, H, (c) => {
    c.fillStyle = vGradient(c, 0, H, [
      [0, '#2b1e3a'],
      [0.7, '#4a2c4a'],
      [1, '#6b3a3a'],
    ]);
    c.fillRect(0, 0, W, H);
    const r = seeded(9);
    for (let x = 0; x < W; x += 60 + r() * 50) {
      const h = 40 + r() * 90;
      poly(c, [x, 0, x + 26, h, x + 52, 0], '#3a2a4a', '#1f1530', 3);
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * W;
      const y = 120 + r() * 350;
      c.globalAlpha = 0.3;
      circle(c, x, y, 26, '#9b7bff');
      c.globalAlpha = 1;
      poly(c, [x - 8, y + 10, x, y - 16, x + 8, y + 10], '#b9a2ff', '#6b4fd0', 2);
    }
    c.fillStyle = vGradient(c, 600, H, [
      [0, '#5a4a5a'],
      [1, '#3a2e3a'],
    ]);
    c.fillRect(0, 600, W, 120);
    c.globalAlpha = 0.5;
    c.fillStyle = vGradient(c, 560, 610, [
      [0, 'rgba(255,120,40,0)'],
      [1, 'rgba(255,120,40,0.6)'],
    ]);
    c.fillRect(0, 560, W, 50);
    c.globalAlpha = 1;
    for (let x = 0; x < W; x += 80) ellipse(c, x + 30, 606, 34, 10, '#6a5a6a', '#2e242e', 2);
  });

  // Титульный экран
  canvasTexture(scene, 'bg_title', W, H, (c) => {
    sky(c, '#7cc8ff', '#fff0d6');
    sun(c, 1100, 130);
    cloud(c, 120, 120, 1.1);
    cloud(c, 700, 80, 0.8);
    hills(c, 520, 50, [1, 2], '#a6dc8a');
    hills(c, 600, 30, [2, 3], '#8fd47a', 0.4);
    roundTree(c, 140, 600, 1.2, '#5cc25b', '#ef4b4b');
    roundTree(c, 1140, 610, 1, '#6cc06a');
    flowers(c, 0, W, 640, 21);
  });

  makeMapBackground(scene);
}

/** Координаты этапов на карте. */
export const MAP_NODES: [number, number][] = [
  [110, 430],
  [260, 320],
  [420, 420],
  [575, 300],
  [730, 410],
  [880, 290],
  [1020, 400],
  [1160, 290],
  [1170, 470],
  [860, 640],
];

function makeMapBackground(scene: Phaser.Scene): void {
  canvasTexture(scene, 'bg_map', W, H, (c) => {
    sky(c, '#86d0ff', '#d9f3ff', 200);
    cloud(c, 380, 60, 0.6);
    cloud(c, 980, 50, 0.5);
    // Земля
    c.fillStyle = '#9fdc7c';
    c.fillRect(0, 150, W, 380);
    hills(c, 180, 20, [3, 5], '#9fdc7c');
    // Подземелье
    c.fillStyle = vGradient(c, 520, H, [
      [0, '#8a5a33'],
      [0.4, '#6b4423'],
      [1, '#3a2638'],
    ]);
    c.fillRect(0, 520, W, 200);
    roundRect(c, 0, 512, W, 16, 0, '#6ccf5a');
    // Пещера дракона
    ellipse(c, 860, 650, 230, 62, '#2b1e3a', '#1a1024', 5);
    c.globalAlpha = 0.4;
    ellipse(c, 860, 680, 200, 26, '#ff7a30');
    c.globalAlpha = 1;
    // Шахта лифта
    roundRect(c, 1140, 470, 60, 200, 6, '#3a2e3a', '#1f1520', 4);
    c.fillStyle = '#2b1e3a';
    c.fillRect(1060, 620, 100, 50);
    // Речка
    c.lineWidth = 46;
    c.strokeStyle = '#5ec2f0';
    c.beginPath();
    c.moveTo(500, 150);
    c.bezierCurveTo(470, 260, 650, 350, 610, 516);
    c.stroke();
    c.lineWidth = 6;
    c.strokeStyle = '#bfe9ff';
    c.stroke();
    // Дом
    house(c, 50, 400, 90, 80, '#ffe0a3', '#e8433f');
    // Сад
    roundTree(c, 210, 300, 0.45, '#5cc25b', '#ef4b4b');
    roundTree(c, 320, 290, 0.4, '#5cc25b', '#ef4b4b');
    // Лес
    for (const [x, y] of [
      [370, 400],
      [470, 390],
      [400, 360],
      [500, 440],
    ])
      pine(c, x, y, 0.5, '#3e8f62');
    // Город столбиков
    for (let i = 0; i < 5; i++) {
      const col = BLOCK_COLORS[i + 2];
      for (let k = 0; k <= i % 3 + 1; k++) roundRect(c, 680 + i * 22, 390 - k * 20, 20, 18, 3, col, shade(col, -0.35), 2);
    }
    // Столбики для прыжков
    for (let i = 0; i < 4; i++) roundRect(c, 830 + i * 30, 290 - i * 14, 22, 40 + i * 14, 4, '#ffffff', '#e8433f', 3);
    // Прятки
    roundRect(c, 990, 360, 60, 40, 6, '#d9a066', '#8a5a2b', 3);
    // Боулинг
    roundRect(c, 1110, 240, 100, 60, 8, '#463a7a', '#2a2350', 3);
    for (let i = 0; i < 3; i++) roundRect(c, 1135 + i * 18, 252, 10, 26, 5, '#ffffff', '#8a8f99', 2);
    // Рыбки в речке
    fishShape(c, 560, 260, 0.5, '#ffa94d');
    fishShape(c, 610, 420, 0.5, '#5cb8ff');
  });
}
