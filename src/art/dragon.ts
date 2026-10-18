import Phaser from 'phaser';
import { circle, ellipse, frameStrip, poly, type Ctx } from './canvas';

/** Дракон смотрит влево. Кадры: 0, 1 — дышит; 2 — набирает огонь; 3 — дует огнём; 4 — радуется; 5 — ой. */
export const DRAGON_FW = 420;
export const DRAGON_FH = 380;
/** Где у дракона пасть (для огня), в пикселях кадра. */
export const DRAGON_MOUTH: [number, number] = [70, 150];

const BODY = '#6fcf6a';
const DARK = '#2f7a35';
const BELLY = '#ffe28a';
const WING = '#8a6cf0';

function drawDragon(ctx: Ctx, frame: number): void {
  const breathe = frame === 1 ? 4 : 0;
  const glow = frame === 2;
  const open = frame === 2 || frame === 3;
  const happy = frame === 4;
  const oops = frame === 5;

  // Хвост
  ctx.lineWidth = 46;
  ctx.strokeStyle = DARK;
  ctx.beginPath();
  ctx.moveTo(300, 290);
  ctx.quadraticCurveTo(400, 300, 390, 220);
  ctx.stroke();
  ctx.lineWidth = 36;
  ctx.strokeStyle = BODY;
  ctx.stroke();
  poly(ctx, [374, 214, 408, 170, 410, 226], '#ff8a3d', '#b5531a', 4);

  // Крыло
  poly(ctx, [230, 170 - breathe, 330, 40 - breathe * 2, 350, 120, 380, 110, 330, 200], WING, '#4b3aa8', 5);

  // Ноги (задние)
  ellipse(ctx, 270, 330, 44, 40, BODY, DARK, 5);
  ellipse(ctx, 250, 362, 40, 14, BODY, DARK, 4);

  // Тело
  ellipse(ctx, 220, 260 - breathe, 120, 90 + breathe, BODY, DARK, 6);
  ellipse(ctx, 180, 280 - breathe, 70, 70, BELLY, '#c9a227', 4);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c9a227';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(180, 300 - breathe - i * 30, 50 - i * 4, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  // Шипы на спине
  for (let i = 0; i < 5; i++) {
    const x = 160 + i * 34;
    const y = 176 - breathe + Math.abs(i - 1.5) * 6;
    poly(ctx, [x - 14, y + 8, x, y - 24, x + 14, y + 8], '#ff8a3d', '#b5531a', 3);
  }

  // Передние лапки
  ellipse(ctx, 150, 340, 30, 34, BODY, DARK, 5);
  ellipse(ctx, 136, 366, 36, 12, BODY, DARK, 4);

  // Шея и голова
  ellipse(ctx, 130, 190 - breathe, 50, 60, BODY, DARK, 6);
  const hx = 104;
  const hy = 130 - breathe;
  poly(ctx, [hx + 20, hy - 50, hx + 40, hy - 100, hx + 50, hy - 40], '#fff4e0', '#a08870', 4);
  poly(ctx, [hx + 50, hy - 40, hx + 80, hy - 86, hx + 78, hy - 28], '#fff4e0', '#a08870', 4);
  ellipse(ctx, hx + 20, hy, 76, 58, BODY, DARK, 6);
  // Морда
  ellipse(ctx, hx - 36, hy + 18, 44, 34, BODY, DARK, 6);
  circle(ctx, hx - 62, hy + 8, 5, DARK);
  circle(ctx, hx - 44, hy + 4, 5, DARK);

  if (open) {
    ellipse(ctx, hx - 44, hy + 34, 30, glow ? 16 : 22, '#7a1f2a', DARK, 5);
    if (glow) {
      ctx.globalAlpha = 0.85;
      ellipse(ctx, hx - 44, hy + 34, 22, 10, '#ffb347');
      ctx.globalAlpha = 1;
    }
    poly(ctx, [hx - 64, hy + 22, hx - 58, hy + 34, hx - 52, hy + 22], '#ffffff');
    poly(ctx, [hx - 34, hy + 22, hx - 28, hy + 34, hx - 22, hy + 22], '#ffffff');
  } else if (happy) {
    ctx.lineWidth = 5;
    ctx.strokeStyle = DARK;
    ctx.beginPath();
    ctx.arc(hx - 40, hy + 26, 20, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    ctx.lineWidth = 5;
    ctx.strokeStyle = DARK;
    ctx.beginPath();
    ctx.moveTo(hx - 70, hy + 34);
    ctx.quadraticCurveTo(hx - 40, hy + 44, hx - 12, hy + 32);
    ctx.stroke();
  }

  // Глаза
  const ex = hx + 4;
  const ey = hy - 18;
  if (happy) {
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#2b2230';
    for (const dx of [0, 40]) {
      ctx.beginPath();
      ctx.arc(ex + dx, ey + 6, 14, Math.PI + 0.3, -0.3);
      ctx.stroke();
    }
  } else if (oops) {
    for (const dx of [0, 40]) {
      circle(ctx, ex + dx, ey, 18, '#ffffff', '#2b2230', 4);
      circle(ctx, ex + dx, ey, 5, '#2b2230');
    }
  } else {
    for (const dx of [0, 40]) {
      ellipse(ctx, ex + dx, ey, 16, 20, '#ffffff', '#2b2230', 4);
      ellipse(ctx, ex + dx - 4, ey + 3, 9, 12, '#2b2230');
      circle(ctx, ex + dx - 1, ey - 4, 4, '#ffffff');
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = DARK;
    ctx.beginPath();
    ctx.moveTo(ex - 18, ey - 28);
    ctx.lineTo(ex + 10, ey - 22);
    ctx.moveTo(ex + 30, ey - 22);
    ctx.lineTo(ex + 58, ey - 28);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.45;
  circle(ctx, hx + 50, hy + 22, 12, '#ff8fb0');
  ctx.globalAlpha = 1;
}

export function makeDragon(scene: Phaser.Scene): void {
  frameStrip(scene, 'dragon', DRAGON_FW, DRAGON_FH, 6, drawDragon);
  if (!scene.anims.exists('dragon_idle')) {
    scene.anims.create({
      key: 'dragon_idle',
      frames: [0, 1].map((f) => ({ key: 'dragon', frame: f })),
      frameRate: 2,
      repeat: -1,
    });
  }
}
