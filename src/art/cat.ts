import Phaser from 'phaser';
import { circle, ellipse, frameStrip, poly, shade, type Ctx } from './canvas';

/** Окраски котика (открываются в гардеробе). */
export const CAT_COLORS: Record<string, { body: string; belly: string; stripes: string | null; outline?: string; eye?: string }> = {
  color_ginger: { body: '#f6a03c', belly: '#fff1d6', stripes: '#d9761c' },
  color_grey: { body: '#9aa3ad', belly: '#eef0f3', stripes: '#6f7882' },
  color_white: { body: '#fbfbf8', belly: '#ffffff', stripes: null, outline: '#8c817a' },
  color_black: { body: '#3d3c44', belly: '#5d5c66', stripes: null, outline: '#1d1c22', eye: '#fbe56a' },
  color_cream: { body: '#f3d9b1', belly: '#fff8ec', stripes: '#d6ac74' },
  color_lilac: { body: '#c9a7e8', belly: '#f3e9fb', stripes: '#a47cd0' },
  color_pink: { body: '#ffb3c8', belly: '#fff0f4', stripes: '#ee8aa7' },
  color_blue: { body: '#8fc9f2', belly: '#eef8ff', stripes: '#5ea6dc' },
};

export const CAT_FW = 200;
export const CAT_FH = 170;
const GROUND = 164;

export const CatFrame = {
  run0: 0,
  run1: 1,
  run2: 2,
  run3: 3,
  jump: 4,
  sit: 5,
  happy: 6,
  oops: 7,
} as const;

/** Центр головы в каждом кадре (для шапочек). */
export const HEAD_POS: [number, number][] = [
  [148, 72],
  [148, 68],
  [148, 72],
  [148, 68],
  [148, 66],
  [140, 80],
  [140, 80],
  [148, 68],
];

type Eyes = 'open' | 'happy' | 'oops';

interface Pose {
  bob: number;
  sit: boolean;
  legs: { x: number; dx: number; lift: number; near: boolean }[];
  tail: number;
  eyes: Eyes;
  mouthOpen: boolean;
}

function poses(): Pose[] {
  const run = (i: number): Pose => {
    const ph = (i * Math.PI) / 2;
    const s = Math.sin(ph);
    const lift = (v: number) => Math.max(0, v) * 10;
    return {
      bob: i % 2 === 1 ? -4 : 0,
      sit: false,
      tail: Math.sin(ph) * 8,
      eyes: 'open',
      mouthOpen: false,
      legs: [
        { x: 70, dx: 16 * s, lift: lift(-Math.cos(ph)), near: false },
        { x: 124, dx: -16 * s, lift: lift(Math.cos(ph)), near: false },
        { x: 60, dx: -16 * s, lift: lift(Math.cos(ph)), near: true },
        { x: 114, dx: 16 * s, lift: lift(-Math.cos(ph)), near: true },
      ],
    };
  };
  const sitPose = (eyes: Eyes, mouthOpen: boolean): Pose => ({
    bob: 0,
    sit: true,
    tail: 0,
    eyes,
    mouthOpen,
    legs: [
      { x: 118, dx: 0, lift: 0, near: false },
      { x: 104, dx: 0, lift: 0, near: true },
    ],
  });
  return [
    run(0),
    run(1),
    run(2),
    run(3),
    {
      bob: -6,
      sit: false,
      tail: -10,
      eyes: 'open',
      mouthOpen: true,
      legs: [
        { x: 70, dx: -24, lift: 14, near: false },
        { x: 124, dx: 22, lift: 18, near: false },
        { x: 60, dx: -26, lift: 10, near: true },
        { x: 114, dx: 26, lift: 14, near: true },
      ],
    },
    sitPose('open', false),
    sitPose('happy', true),
    { ...run(1), eyes: 'oops', mouthOpen: true },
  ];
}

function drawLeg(ctx: Ctx, x: number, top: number, dx: number, lift: number, color: string, outline: string): void {
  const fx = x + dx;
  const fy = GROUND - 6 - lift;
  ctx.lineWidth = 19;
  ctx.strokeStyle = outline;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(fx, fy);
  ctx.stroke();
  ctx.lineWidth = 13;
  ctx.strokeStyle = color;
  ctx.stroke();
  ellipse(ctx, fx + 3, fy + 1, 10, 7, color, outline, 3);
}

function drawCat(ctx: Ctx, pose: Pose, pal: (typeof CAT_COLORS)[string]): void {
  const body = pal.body;
  const outline = pal.outline ?? shade(body, -0.5);
  const far = shade(body, -0.15);
  const b = pose.bob;

  // Хвост
  ctx.lineWidth = 22;
  ctx.strokeStyle = outline;
  ctx.beginPath();
  if (pose.sit) {
    ctx.moveTo(56, 146);
    ctx.quadraticCurveTo(10, 150, 24, 120);
  } else {
    ctx.moveTo(52, 108 + b);
    ctx.quadraticCurveTo(14, 96 + pose.tail, 22, 50 + pose.tail);
  }
  ctx.stroke();
  ctx.lineWidth = 15;
  ctx.strokeStyle = body;
  ctx.stroke();
  if (pal.stripes && !pose.sit) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.stripes;
    ctx.beginPath();
    ctx.moveTo(16, 78 + pose.tail);
    ctx.lineTo(28, 76 + pose.tail);
    ctx.moveTo(18, 62 + pose.tail);
    ctx.lineTo(29, 63 + pose.tail);
    ctx.stroke();
  }

  // Дальние лапы
  for (const l of pose.legs.filter((l) => !l.near)) drawLeg(ctx, l.x, 122 + b, l.dx, l.lift, far, outline);

  // Тело
  if (pose.sit) {
    ellipse(ctx, 92, 128, 44, 34, body, outline, 4);
    ellipse(ctx, 66, 142, 30, 22, body, outline, 4);
    ellipse(ctx, 108, 136, 20, 22, pal.belly);
    ellipse(ctx, 62, 158, 16, 7, body, outline, 3);
  } else {
    ellipse(ctx, 94, 112 + b, 52, 30, body, outline, 4);
    ellipse(ctx, 100, 124 + b, 36, 14, pal.belly);
  }
  if (pal.stripes) {
    ctx.lineWidth = 5;
    ctx.strokeStyle = pal.stripes;
    ctx.beginPath();
    const top = pose.sit ? 98 : 86 + b;
    for (const sx of pose.sit ? [78, 92] : [72, 90, 108]) {
      ctx.moveTo(sx, top);
      ctx.quadraticCurveTo(sx + 4, top + 10, sx, top + 18);
    }
    ctx.stroke();
  }

  // Ближние лапы
  for (const l of pose.legs.filter((l) => l.near)) drawLeg(ctx, l.x, 122 + b, l.dx, l.lift, body, outline);

  // Голова
  const [hx0, hy0] = pose.sit ? [140, 80] : [148, 72];
  const hx = hx0;
  const hy = hy0 + b;
  const pink = '#ff9eb4';
  poly(ctx, [hx - 28, hy - 12, hx - 22, hy - 52, hx + 2, hy - 30], body, outline, 4);
  poly(ctx, [hx - 2, hy - 30, hx + 24, hy - 52, hx + 32, hy - 10], body, outline, 4);
  poly(ctx, [hx - 22, hy - 18, hx - 19, hy - 42, hx - 6, hy - 30], pink);
  poly(ctx, [hx + 6, hy - 30, hx + 21, hy - 42, hx + 25, hy - 18], pink);
  ellipse(ctx, hx, hy, 38, 34, body, outline, 4);
  if (pal.stripes) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.stripes;
    ctx.beginPath();
    for (const sx of [-8, 2, 12]) {
      ctx.moveTo(hx + sx, hy - 33);
      ctx.lineTo(hx + sx + 1, hy - 22);
    }
    ctx.stroke();
  }
  ellipse(ctx, hx + 14, hy + 16, 20, 13, pal.belly);

  // Глаза
  const eyeWhite = pal.eye ?? '#ffffff';
  const eyes: [number, number][] = [
    [hx - 6, hy - 2],
    [hx + 20, hy - 2],
  ];
  for (const [ex, ey] of eyes) {
    if (pose.eyes === 'open') {
      ellipse(ctx, ex, ey, 9, 11, eyeWhite, '#2b2230', 2.5);
      ellipse(ctx, ex + 2, ey + 1, 6, 8.5, '#2b2230');
      circle(ctx, ex + 4, ey - 3, 2.8, '#ffffff');
      circle(ctx, ex, ey + 4, 1.4, '#ffffff');
    } else if (pose.eyes === 'happy') {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#2b2230';
      ctx.beginPath();
      ctx.moveTo(ex - 8, ey + 2);
      ctx.quadraticCurveTo(ex, ey - 9, ex + 8, ey + 2);
      ctx.stroke();
    } else {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#2b2230';
      ctx.beginPath();
      ctx.moveTo(ex - 7, ey - 6);
      ctx.lineTo(ex + 6, ey);
      ctx.lineTo(ex - 7, ey + 6);
      ctx.stroke();
    }
  }

  // Щёчки, нос, рот, усы
  ctx.globalAlpha = 0.55;
  circle(ctx, hx - 20, hy + 14, 6, pink);
  circle(ctx, hx + 33, hy + 12, 6, pink);
  ctx.globalAlpha = 1;
  poly(ctx, [hx + 9, hy + 7, hx + 19, hy + 7, hx + 14, hy + 13], '#ff7a98', '#c2486a', 2);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#5a3b40';
  if (pose.mouthOpen) {
    ellipse(ctx, hx + 14, hy + 21, 6, 6, '#c2486a', '#5a3b40', 2.5);
    ellipse(ctx, hx + 14, hy + 24, 3.5, 2.5, '#ff9eb4');
  } else {
    ctx.beginPath();
    ctx.moveTo(hx + 14, hy + 13);
    ctx.quadraticCurveTo(hx + 10, hy + 21, hx + 5, hy + 17);
    ctx.moveTo(hx + 14, hy + 13);
    ctx.quadraticCurveTo(hx + 18, hy + 21, hx + 23, hy + 17);
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = shade(outline, 0.2);
  ctx.beginPath();
  ctx.moveTo(hx + 30, hy + 10);
  ctx.lineTo(hx + 50, hy + 5);
  ctx.moveTo(hx + 30, hy + 15);
  ctx.lineTo(hx + 50, hy + 16);
  ctx.moveTo(hx - 2, hy + 12);
  ctx.lineTo(hx - 22, hy + 8);
  ctx.stroke();
}

export function catTextureKey(color: string): string {
  return `cat_${color}`;
}

/** Создаёт полоску кадров котика нужной окраски и анимации cat_<color>_run. */
export function makeCatTexture(scene: Phaser.Scene, color: string): string {
  const key = catTextureKey(color);
  const pal = CAT_COLORS[color] ?? CAT_COLORS.color_ginger;
  const list = poses();
  frameStrip(scene, key, CAT_FW, CAT_FH, list.length, (ctx, i) => drawCat(ctx, list[i], pal));
  if (!scene.anims.exists(`${key}_run`)) {
    scene.anims.create({
      key: `${key}_run`,
      frames: [0, 1, 2, 3].map((f) => ({ key, frame: f })),
      frameRate: 10,
      repeat: -1,
    });
  }
  return key;
}
