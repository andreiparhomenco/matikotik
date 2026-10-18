import Phaser from 'phaser';
import { canvasTexture, circle, ellipse, poly, roundRect, shade, vGradient, type Ctx } from './canvas';

const OUT = '#4a3a3f';

// ---------- предметы для счёта ----------

function yarn(ctx: Ctx, color: string) {
  circle(ctx, 32, 34, 24, color, shade(color, -0.4), 3);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = shade(color, -0.25);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(32, 34, 22, 8 + Math.abs(i) * 3, (i * Math.PI) / 5, 0, Math.PI);
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(52, 46);
  ctx.quadraticCurveTo(62, 56, 58, 62);
  ctx.stroke();
}

function apple(ctx: Ctx) {
  ellipse(ctx, 32, 38, 23, 21, '#ef4b4b', '#9e2626', 3);
  ellipse(ctx, 24, 30, 6, 8, '#ff8b8b');
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#6b4226';
  ctx.beginPath();
  ctx.moveTo(32, 20);
  ctx.lineTo(34, 8);
  ctx.stroke();
  poly(ctx, [35, 13, 50, 6, 46, 18], '#5cc25b', '#2f7a2f', 2);
}

function mushroom(ctx: Ctx) {
  roundRect(ctx, 24, 32, 16, 26, 6, '#fff4e0', '#a08870', 3);
  ctx.beginPath();
  ctx.moveTo(6, 36);
  ctx.quadraticCurveTo(8, 6, 32, 6);
  ctx.quadraticCurveTo(56, 6, 58, 36);
  ctx.closePath();
  ctx.fillStyle = '#e8433f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8f1f1c';
  ctx.stroke();
  for (const [x, y, r] of [
    [20, 22, 4],
    [36, 15, 5],
    [46, 28, 4],
    [30, 30, 3],
  ])
    circle(ctx, x, y, r, '#ffffff');
}

export function fishShape(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  poly(ctx, [-20, 0, -32, -12, -32, 12], shade(color, -0.1), shade(color, -0.45), 3);
  ellipse(ctx, 0, 0, 22, 14, color, shade(color, -0.45), 3);
  ellipse(ctx, 2, 4, 14, 6, shade(color, 0.35));
  circle(ctx, 11, -3, 4, '#ffffff', OUT, 1.5);
  circle(ctx, 12, -3, 2, OUT);
  ctx.restore();
}

function toyMouse(ctx: Ctx) {
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#d07a9a';
  ctx.beginPath();
  ctx.moveTo(10, 42);
  ctx.quadraticCurveTo(0, 30, 8, 22);
  ctx.stroke();
  ellipse(ctx, 32, 40, 22, 15, '#b9b4c9', '#6e6880', 3);
  circle(ctx, 42, 26, 8, '#b9b4c9', '#6e6880', 3);
  circle(ctx, 42, 26, 4, '#ffb3c8');
  circle(ctx, 48, 38, 2.5, OUT);
  circle(ctx, 55, 44, 3, '#ff7a98');
}

function star(ctx: Ctx, cx: number, cy: number, r: number, fill: string, stroke?: string) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.48;
    pts.push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  poly(ctx, pts, fill, stroke, 3);
}

// ---------- шапочки ----------

export interface HatDef {
  id: string;
  name: string;
  price: number;
  /** 'head' — на макушку, 'eyes' — на глаза. */
  slot: 'head' | 'eyes';
}

export const HATS: HatDef[] = [
  { id: 'hat_bow', name: 'Бантик', price: 15, slot: 'head' },
  { id: 'hat_party', name: 'Колпачок', price: 20, slot: 'head' },
  { id: 'hat_cap', name: 'Кепка', price: 25, slot: 'head' },
  { id: 'hat_flower', name: 'Цветочек', price: 25, slot: 'head' },
  { id: 'hat_glasses', name: 'Очки', price: 30, slot: 'eyes' },
  { id: 'hat_beanie', name: 'Шапочка', price: 35, slot: 'head' },
  { id: 'hat_wizard', name: 'Волшебник', price: 50, slot: 'head' },
  { id: 'hat_crown', name: 'Корона', price: 80, slot: 'head' },
];

function drawHat(ctx: Ctx, id: string) {
  switch (id) {
    case 'hat_bow':
      poly(ctx, [60, 80, 22, 58, 24, 96], '#ff5c8a', '#a8204d', 3);
      poly(ctx, [60, 80, 98, 58, 96, 96], '#ff5c8a', '#a8204d', 3);
      circle(ctx, 60, 80, 9, '#ff8fb0', '#a8204d', 3);
      break;
    case 'hat_party':
      poly(ctx, [30, 94, 60, 16, 90, 94], '#5cc8ff', '#2a6fa8', 3);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(42, 64);
      ctx.lineTo(74, 56);
      ctx.moveTo(36, 82);
      ctx.lineTo(82, 72);
      ctx.stroke();
      circle(ctx, 60, 16, 9, '#ff5c8a', '#a8204d', 3);
      break;
    case 'hat_cap':
      ctx.beginPath();
      ctx.moveTo(22, 92);
      ctx.quadraticCurveTo(22, 42, 60, 42);
      ctx.quadraticCurveTo(98, 42, 98, 92);
      ctx.closePath();
      ctx.fillStyle = '#e8433f';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#8f1f1c';
      ctx.stroke();
      roundRect(ctx, 70, 82, 46, 12, 6, '#c22f2b', '#8f1f1c', 3);
      circle(ctx, 60, 42, 5, '#ffd23f');
      break;
    case 'hat_flower':
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        circle(ctx, 60 + Math.cos(a) * 16, 70 + Math.sin(a) * 16, 11, '#ffe066', '#c9a227', 2);
      }
      circle(ctx, 60, 70, 10, '#ff8a3d', '#b5531a', 2);
      poly(ctx, [62, 88, 84, 96, 72, 82], '#5cc25b', '#2f7a2f', 2);
      break;
    case 'hat_glasses':
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#2b2230';
      circle(ctx, 47, 50, 14, 'rgba(160,220,255,0.45)', '#2b2230', 5);
      circle(ctx, 73, 50, 14, 'rgba(160,220,255,0.45)', '#2b2230', 5);
      ctx.beginPath();
      ctx.moveTo(56, 47);
      ctx.lineTo(64, 47);
      ctx.moveTo(33, 48);
      ctx.lineTo(18, 42);
      ctx.stroke();
      break;
    case 'hat_beanie':
      ctx.beginPath();
      ctx.moveTo(20, 92);
      ctx.quadraticCurveTo(18, 34, 60, 34);
      ctx.quadraticCurveTo(102, 34, 100, 92);
      ctx.closePath();
      ctx.fillStyle = '#7b6cf6';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#3f33a8';
      ctx.stroke();
      roundRect(ctx, 16, 80, 88, 16, 8, '#a99ffb', '#3f33a8', 3);
      circle(ctx, 60, 28, 12, '#ffffff', '#9a9ab0', 3);
      break;
    case 'hat_wizard':
      ellipse(ctx, 60, 90, 52, 9, '#4b3fa8', '#271f66', 3);
      ctx.beginPath();
      ctx.moveTo(30, 90);
      ctx.quadraticCurveTo(52, 50, 66, 6);
      ctx.quadraticCurveTo(76, 50, 90, 90);
      ctx.closePath();
      ctx.fillStyle = '#5a4cc4';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#271f66';
      ctx.stroke();
      star(ctx, 58, 60, 8, '#ffd23f');
      star(ctx, 72, 36, 5, '#ffd23f');
      break;
    case 'hat_crown':
      poly(ctx, [24, 94, 20, 44, 42, 66, 60, 32, 78, 66, 100, 44, 96, 94], '#ffd23f', '#b38600', 3);
      circle(ctx, 60, 76, 7, '#ff5c8a', '#a8204d', 2);
      circle(ctx, 38, 80, 5, '#5cc8ff', '#2a6fa8', 2);
      circle(ctx, 82, 80, 5, '#5cc25b', '#2f7a2f', 2);
      break;
  }
}

// ---------- создание всех текстур ----------

export function makeProps(scene: Phaser.Scene): void {
  const t = (key: string, w: number, h: number, draw: (ctx: Ctx) => void) => canvasTexture(scene, key, w, h, draw);

  t('item_yarn', 64, 64, (c) => yarn(c, '#ff6fa3'));
  t('item_apple', 64, 64, apple);
  t('item_mushroom', 64, 64, mushroom);
  t('item_fish', 64, 64, (c) => fishShape(c, 34, 32, 1, '#ffa94d'));
  t('item_fish_blue', 64, 64, (c) => fishShape(c, 34, 32, 1, '#5cb8ff'));
  t('item_mouse', 64, 64, toyMouse);
  t('item_star', 64, 64, (c) => star(c, 32, 33, 27, '#ffd23f', '#c99a00'));
  t('star', 80, 80, (c) => star(c, 40, 42, 36, '#ffd23f', '#c99a00'));
  t('star_empty', 80, 80, (c) => star(c, 40, 42, 36, 'rgba(255,255,255,0.35)', 'rgba(80,60,90,0.5)'));

  for (const h of HATS) t(h.id, 120, 100, (c) => drawHat(c, h.id));

  // Препятствия
  t('obs_stone', 90, 60, (c) => {
    ellipse(c, 45, 36, 40, 24, '#a3a7b3', '#5d6170', 4);
    ellipse(c, 34, 28, 12, 6, '#c4c8d2');
  });
  t('obs_puddle', 130, 30, (c) => {
    ellipse(c, 65, 16, 60, 11, '#6ec6ff', '#2f86c8', 3);
    ellipse(c, 50, 13, 18, 3, '#bfe7ff');
  });
  t('obs_box', 80, 74, (c) => {
    roundRect(c, 4, 6, 72, 64, 6, '#d9a066', '#8a5a2b', 4);
    c.lineWidth = 3;
    c.strokeStyle = '#8a5a2b';
    c.beginPath();
    c.moveTo(4, 26);
    c.lineTo(76, 26);
    c.moveTo(40, 6);
    c.lineTo(40, 26);
    c.stroke();
  });
  t('obs_log', 120, 56, (c) => {
    roundRect(c, 6, 10, 104, 40, 20, '#9c6b3f', '#5a3a1e', 4);
    ellipse(c, 104, 30, 14, 19, '#d9a873', '#5a3a1e', 4);
    ellipse(c, 104, 30, 6, 9, '#b98654');
  });
  t('obs_ball', 70, 70, (c) => {
    circle(c, 35, 35, 30, '#ff5c5c', '#a32626', 4);
    c.lineWidth = 6;
    c.strokeStyle = '#ffffff';
    c.beginPath();
    c.arc(35, 35, 30, -0.6, 0.6);
    c.stroke();
  });

  // Ворота с замком
  const gate = (open: boolean) => (c: Ctx) => {
    roundRect(c, 10, 30, 26, 250, 8, '#a8743f', '#5a3a1e', 4);
    roundRect(c, 164, 30, 26, 250, 8, '#a8743f', '#5a3a1e', 4);
    roundRect(c, 0, 10, 200, 40, 14, '#c68b4e', '#5a3a1e', 4);
    if (!open) {
      for (let i = 0; i < 5; i++) roundRect(c, 40 + i * 25, 56, 20, 220, 6, '#e0b07a', '#7a4f26', 3);
      roundRect(c, 36, 120, 128, 16, 6, '#b47d45', '#5a3a1e', 3);
      roundRect(c, 76, 150, 48, 40, 8, '#ffd23f', '#a07800', 4);
      c.lineWidth = 7;
      c.strokeStyle = '#a07800';
      c.beginPath();
      c.arc(100, 150, 14, Math.PI, 0);
      c.stroke();
      circle(c, 100, 168, 5, '#7a5a00');
    } else {
      for (let i = 0; i < 2; i++) roundRect(c, 38 + i * 12, 56, 10, 220, 4, '#e0b07a', '#7a4f26', 3);
      for (let i = 0; i < 2; i++) roundRect(c, 142 - i * 12, 56, 10, 220, 4, '#e0b07a', '#7a4f26', 3);
    }
  };
  t('gate_closed', 200, 284, gate(false));
  t('gate_open', 200, 284, gate(true));

  t('flag', 120, 220, (c) => {
    roundRect(c, 14, 10, 10, 206, 5, '#8a8f99', '#4e535c', 3);
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 6; k++)
        roundRect(c, 24 + k * 15, 14 + r * 15, 15, 15, 0, (r + k) % 2 ? '#ffffff' : '#2b2230');
    c.lineWidth = 3;
    c.strokeStyle = '#2b2230';
    c.strokeRect(24, 14, 90, 60);
  });

  t('basket', 280, 150, (c) => {
    c.beginPath();
    c.moveTo(14, 40);
    c.lineTo(266, 40);
    c.lineTo(240, 144);
    c.lineTo(40, 144);
    c.closePath();
    c.fillStyle = '#d9a066';
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = '#8a5a2b';
    c.stroke();
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(20 + i * 6, 64 + i * 22);
      c.lineTo(260 - i * 6, 64 + i * 22);
      c.stroke();
    }
    roundRect(c, 6, 30, 268, 20, 10, '#c68b4e', '#8a5a2b', 4);
  });

  // Места для пряток
  const spot = (key: string, draw: (c: Ctx) => void) => t(key, 200, 190, draw);
  spot('spot_box', (c) => {
    roundRect(c, 14, 40, 172, 144, 10, '#d9a066', '#8a5a2b', 5);
    poly(c, [14, 40, 40, 8, 160, 8, 186, 40], '#e6b47c', '#8a5a2b', 5);
    c.lineWidth = 4;
    c.strokeStyle = '#8a5a2b';
    c.beginPath();
    c.moveTo(100, 8);
    c.lineTo(100, 40);
    c.stroke();
  });
  spot('spot_bush', (c) => {
    for (const [x, y, r] of [
      [50, 120, 50],
      [100, 90, 60],
      [150, 120, 50],
      [100, 140, 55],
    ])
      circle(c, x, y, r, '#5cc25b', '#2f7a2f', 5);
    for (const [x, y] of [
      [70, 100],
      [130, 80],
      [120, 140],
    ])
      circle(c, x, y, 6, '#ff6f91');
  });
  spot('spot_barrel', (c) => {
    roundRect(c, 30, 10, 140, 176, 40, '#b5773f', '#5a3a1e', 5);
    for (const y of [40, 150]) roundRect(c, 26, y, 148, 14, 6, '#7d8592', '#3f444d', 3);
    c.lineWidth = 3;
    c.strokeStyle = '#7a4f26';
    for (const x of [70, 100, 130]) {
      c.beginPath();
      c.moveTo(x, 16);
      c.lineTo(x, 180);
      c.stroke();
    }
  });
  spot('spot_chest', (c) => {
    roundRect(c, 10, 70, 180, 114, 10, '#c6763a', '#5a3a1e', 5);
    c.beginPath();
    c.moveTo(10, 80);
    c.quadraticCurveTo(100, 0, 190, 80);
    c.closePath();
    c.fillStyle = '#d98a48';
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = '#5a3a1e';
    c.stroke();
    roundRect(c, 84, 70, 32, 40, 6, '#ffd23f', '#a07800', 4);
  });
  spot('spot_curtain', (c) => {
    roundRect(c, 4, 4, 192, 16, 8, '#8a5a2b', '#5a3a1e', 3);
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(10 + i * 31, 18);
      c.quadraticCurveTo(26 + i * 31, 100, 10 + i * 31, 186);
      c.lineTo(41 + i * 31, 186);
      c.quadraticCurveTo(57 + i * 31, 100, 41 + i * 31, 18);
      c.closePath();
      c.fillStyle = i % 2 ? '#e85d75' : '#f07a8f';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#9e2f43';
      c.stroke();
    }
  });
  spot('spot_pot', (c) => {
    for (const [x, y, r] of [
      [70, 60, 34],
      [130, 56, 36],
      [100, 30, 30],
    ])
      circle(c, x, y, r, '#7fd36b', '#3d8a2e', 4);
    poly(c, [30, 90, 170, 90, 150, 186, 50, 186], '#e07b4f', '#8f3f1f', 5);
    roundRect(c, 22, 84, 156, 22, 8, '#ea8d63', '#8f3f1f', 4);
  });

  // Боулинг
  t('pin', 50, 120, (c) => {
    c.beginPath();
    c.moveTo(25, 4);
    c.bezierCurveTo(40, 4, 38, 34, 32, 44);
    c.bezierCurveTo(48, 62, 48, 100, 38, 116);
    c.lineTo(12, 116);
    c.bezierCurveTo(2, 100, 2, 62, 18, 44);
    c.bezierCurveTo(12, 34, 10, 4, 25, 4);
    c.closePath();
    c.fillStyle = '#ffffff';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#7d7385';
    c.stroke();
    roundRect(c, 17, 34, 16, 5, 2, '#e8433f');
    roundRect(c, 16, 42, 18, 5, 2, '#e8433f');
  });
  t('ball', 76, 76, (c) => {
    const g = c.createRadialGradient(28, 26, 6, 38, 38, 36);
    g.addColorStop(0, '#7fb2ff');
    g.addColorStop(1, '#2a4fb8');
    circle(c, 38, 38, 34, '#2a4fb8', '#172c6b', 3);
    c.beginPath();
    c.arc(38, 38, 33, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    for (const [x, y] of [
      [32, 24],
      [44, 24],
      [38, 36],
    ])
      circle(c, x, y, 4, '#172c6b');
  });
  t('arrow', 60, 220, (c) => {
    poly(c, [30, 0, 58, 50, 40, 50, 40, 216, 20, 216, 20, 50, 2, 50], '#ffd23f', '#a07800', 4);
  });

  // Дракон: камешек
  t('stone', 150, 90, (c) => {
    ellipse(c, 75, 48, 70, 38, '#b8b0c8', '#5d5670', 5);
    ellipse(c, 56, 34, 22, 9, '#d6d0e2');
  });

  // Частицы
  t('spark', 24, 24, (c) => {
    const g = c.createRadialGradient(12, 12, 0, 12, 12, 12);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 24, 24);
  });
  t('flame', 64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,250,200,1)');
    g.addColorStop(0.35, 'rgba(255,190,60,0.95)');
    g.addColorStop(0.7, 'rgba(255,90,30,0.6)');
    g.addColorStop(1, 'rgba(200,30,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  t('smoke', 64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(90,90,100,0.7)');
    g.addColorStop(1, 'rgba(90,90,100,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  t('confetti', 14, 8, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 14, 8);
  });

  t('lock', 64, 70, (c) => {
    c.lineWidth = 8;
    c.strokeStyle = '#7d8592';
    c.beginPath();
    c.arc(32, 30, 16, Math.PI, 0);
    c.stroke();
    roundRect(c, 8, 30, 48, 36, 8, '#b0b7c3', '#4e535c', 4);
    circle(c, 32, 46, 5, '#4e535c');
  });

  t('speaker', 64, 64, (c) => {
    poly(c, [10, 24, 22, 24, 36, 10, 36, 54, 22, 40, 10, 40], '#ffffff', '#2b4a7a', 3);
    c.lineWidth = 5;
    c.strokeStyle = '#ffffff';
    c.beginPath();
    c.arc(36, 32, 12, -0.8, 0.8);
    c.stroke();
    c.beginPath();
    c.arc(36, 32, 22, -0.8, 0.8);
    c.stroke();
  });

  // Иконки кнопок
  t('ic_left', 64, 64, (c) => poly(c, [8, 32, 34, 8, 34, 22, 58, 22, 58, 42, 34, 42, 34, 56], '#ffffff'));
  t('ic_right', 64, 64, (c) => poly(c, [56, 32, 30, 8, 30, 22, 6, 22, 6, 42, 30, 42, 30, 56], '#ffffff'));
  t('ic_equal', 64, 64, (c) => {
    roundRect(c, 8, 16, 48, 11, 5, '#ffffff');
    roundRect(c, 8, 37, 48, 11, 5, '#ffffff');
  });
  t('ic_home', 64, 64, (c) => {
    poly(c, [6, 30, 32, 6, 58, 30], '#ffffff');
    roundRect(c, 14, 28, 36, 28, 4, '#ffffff');
    roundRect(c, 27, 38, 10, 18, 3, '#3a8dde');
  });
  t('ic_down', 64, 64, (c) => {
    roundRect(c, 8, 4, 48, 56, 6, '#7d8592', '#3f444d', 3);
    roundRect(c, 14, 10, 36, 44, 4, '#c9ced8');
    poly(c, [32, 50, 18, 32, 27, 32, 27, 16, 37, 16, 37, 32, 46, 32], '#e8433f');
  });
  t('ic_music', 64, 64, (c) => {
    c.lineWidth = 6;
    c.strokeStyle = '#ffffff';
    c.beginPath();
    c.moveTo(24, 46);
    c.lineTo(24, 12);
    c.lineTo(50, 6);
    c.lineTo(50, 40);
    c.stroke();
    ellipse(c, 18, 48, 9, 7, '#ffffff');
    ellipse(c, 44, 42, 9, 7, '#ffffff');
  });
  t('ic_gear', 64, 64, (c) => {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.translate(32, 32);
      c.rotate((i * Math.PI) / 4);
      roundRect(c, -6, -28, 12, 14, 3, '#ffffff');
      c.restore();
    }
    circle(c, 32, 32, 18, '#ffffff');
    circle(c, 32, 32, 8, '#8a6cf0');
  });

  t('shadow', 120, 30, (c) => {
    const g = c.createRadialGradient(60, 15, 0, 60, 15, 60);
    g.addColorStop(0, 'rgba(0,0,0,0.3)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.scale(1, 0.25);
    c.fillRect(0, 0, 120, 120);
  });

  t('panel', 8, 8, (c) => {
    c.fillStyle = vGradient(c, 0, 8, [
      [0, '#ffffff'],
      [1, '#ffffff'],
    ]);
    c.fillRect(0, 0, 8, 8);
  });
}
