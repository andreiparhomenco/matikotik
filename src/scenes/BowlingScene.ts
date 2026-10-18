import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { H, TASKS_PER_STAGE, W } from '../config';
import { STAGES } from '../data/levels';
import { Cat } from '../game/Cat';
import { pick } from '../math/numbers';
import { bowlingTask } from '../math/tasks';
import { save } from '../save/save';
import { TaskPanel } from '../ui/TaskPanel';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

// Дорожка в своих координатах: x 0…300 (ширина), y 0…1000 (от игрока к кеглям).
const LANE_W = 300;
const LANE_L = 1000;
const PIN_R = 11;
const BALL_R = 22;
const HORIZON = 150;
const NEAR_Y = 690;

function persp(ly: number): number {
  return 1 / (1 + 1.05 * (ly / LANE_L));
}
function screen(lx: number, ly: number): [number, number, number] {
  const s = persp(ly);
  return [640 + (lx - LANE_W / 2) * 1.9 * s, HORIZON + (NEAR_Y - HORIZON) * s, s];
}

interface Pin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fallen: boolean;
  dir: number;
  points: number;
  sprite: Phaser.GameObjects.Image;
  badge: Phaser.GameObjects.Text | null;
}

const PIN_LAYOUT: [number, number][] = [
  [150, 820],
  [126, 860],
  [174, 860],
  [102, 900],
  [150, 900],
  [198, 900],
  [78, 940],
  [126, 940],
  [174, 940],
  [222, 940],
];

/** Боулинг: бросаем шар, считаем упавшие и оставшиеся кегли. */
export class BowlingScene extends BaseScene {
  private stageIndex = 7;
  private round = 0;
  private firstTry = 0;
  private pins: Pin[] = [];
  private ball = { x: 150, y: 40, vx: 0, vy: 0, rolling: false, gutter: false };
  private ballSprite!: Phaser.GameObjects.Image;
  private arrow!: Phaser.GameObjects.Image;
  private aim = 0;
  private aimTime = 0;
  private state: 'intro' | 'aim' | 'roll' | 'question' | 'done' = 'intro';
  private settleTime = 0;
  private cat!: Cat;
  private pointsMode = false;

  constructor() {
    super('Bowling');
  }

  create(data: { stage: number }): void {
    this.stageIndex = STAGES[data.stage]?.scene === 'Bowling' ? data.stage : 7;
    this.round = 0;
    this.firstTry = 0;
    this.pins = [];
    this.state = 'intro';
    music.play('happy');
    this.add.image(W / 2, H / 2, 'bg_bowling');
    this.drawLane();

    this.ballSprite = this.add.image(0, 0, 'ball').setDepth(500);
    this.arrow = this.add.image(0, 0, 'arrow').setOrigin(0.5, 1).setDepth(499).setAlpha(0.9);
    this.cat = new Cat(this, 190, 712).setScale(0.9).setDepth(600);
    this.cat.sit();
    this.initBase({});
    title(this, W / 2, 46, 'Боулинг', 46, '#8a6cf0');

    this.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length === 0) this.throwBall();
    });
    this.input.keyboard?.on('keydown-SPACE', () => this.throwBall());

    this.setupThrow();
    this.state = 'intro';
    void this.say(['l_bowling', 'b_intro']);
    this.time.delayedCall(1200, () => (this.state = 'aim'));
  }

  private drawLane(): void {
    const g = this.add.graphics().setDepth(1);
    const quad = (x0: number, x1: number, color: number) => {
      const [ax, ay] = screen(x0, 0);
      const [bx] = screen(x1, 0);
      const [cx, cy] = screen(x1, LANE_L);
      const [dx] = screen(x0, LANE_L);
      g.fillStyle(color, 1);
      g.fillPoints(
        [
          new Phaser.Math.Vector2(ax, ay + 40),
          new Phaser.Math.Vector2(bx, ay + 40),
          new Phaser.Math.Vector2(cx, cy),
          new Phaser.Math.Vector2(dx, cy),
        ],
        true,
      );
    };
    quad(-40, LANE_W + 40, 0x2a2350);
    quad(-30, 0, 0x5a5f6e);
    quad(LANE_W, LANE_W + 30, 0x5a5f6e);
    quad(0, LANE_W, 0xe7b67a);
    g.lineStyle(2, 0xc9955a, 0.7);
    for (let x = 30; x < LANE_W; x += 30) {
      const [ax, ay] = screen(x, 0);
      const [bx, by] = screen(x, LANE_L);
      g.lineBetween(ax, ay + 40, bx, by);
    }
    // Стрелки-ориентиры
    g.fillStyle(0x8a5a2b, 0.8);
    for (let x = 60; x < LANE_W; x += 45) {
      const [ax, ay, s] = screen(x, 380);
      g.fillTriangle(ax, ay - 14 * s, ax - 8 * s, ay + 8 * s, ax + 8 * s, ay + 8 * s);
    }
    // Тёмная яма за кеглями
    const [lx, ty] = screen(-40, LANE_L);
    const [rx] = screen(LANE_W + 40, LANE_L);
    g.fillStyle(0x1a1430, 1);
    g.fillRect(lx, ty - 120, rx - lx, 120);
  }

  private setupThrow(): void {
    for (const p of this.pins) {
      p.sprite.destroy();
      p.badge?.destroy();
    }
    const tier = save.tier('bowling');
    this.pointsMode = tier >= 3;
    this.pins = PIN_LAYOUT.map(([x, y]) => {
      const sprite = this.add.image(0, 0, 'pin').setOrigin(0.5, 0.95);
      const points = this.pointsMode ? pick(tier >= 5 ? [10, 20, 30] : [10, 20]) : 0;
      const badge = this.pointsMode ? txt(this, 0, 0, String(points), 22, { color: '#ffffff', stroke: '#e8433f', strokeThickness: 6 }) : null;
      return { x, y, vx: 0, vy: 0, fallen: false, dir: 0, points, sprite, badge };
    });
    this.ball = { x: 150, y: 40, vx: 0, vy: 0, rolling: false, gutter: false };
    this.ballSprite.setVisible(true).setAlpha(1);
    this.arrow.setVisible(true);
    this.aimTime = 0;
    this.render();
  }

  private throwBall(): void {
    if (this.state !== 'aim') return;
    this.state = 'roll';
    this.arrow.setVisible(false);
    const speed = 1000;
    this.ball.vx = Math.sin(this.aim) * speed;
    this.ball.vy = Math.cos(this.aim) * speed;
    this.ball.rolling = true;
    this.settleTime = 0;
    this.cat.hop(30);
    sfx.roll();
  }

  update(_t: number, dms: number): void {
    const dt = Math.min(dms, 40) / 1000;
    if (this.state === 'aim') {
      this.aimTime += dt;
      this.aim = Math.sin(this.aimTime * 2.2) * 0.115;
    }
    if (this.state === 'roll') {
      // Несколько маленьких шагов — чтобы шар не проскакивал сквозь кегли.
      for (let i = 0; i < 4; i++) this.step(dt / 4);
      this.settleTime += dt;
      const moving = this.pins.some((p) => Math.hypot(p.vx, p.vy) > 8);
      if ((this.ball.y > LANE_L + 60 && !moving && this.settleTime > 1.4) || this.settleTime > 3.5) this.afterRoll();
    }
    this.render();
  }

  private step(dt: number): void {
    const b = this.ball;
    if (b.rolling) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (!b.gutter && (b.x < 6 || b.x > LANE_W - 6)) {
        b.gutter = true;
        b.vx = 0;
        b.x = b.x < 6 ? -14 : LANE_W + 14;
      }
      if (b.y > LANE_L + 80) b.rolling = false;
    }
    for (const p of this.pins) {
      if (b.rolling && !b.gutter) {
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < PIN_R + BALL_R && d > 0) {
          const nx = dx / d;
          const ny = dy / d;
          const sp = Math.hypot(b.vx, b.vy);
          p.vx = nx * sp * 0.9 + (Math.random() - 0.5) * 120;
          p.vy = ny * sp * 0.9 + 80;
          p.x = b.x + nx * (PIN_R + BALL_R + 1);
          p.y = b.y + ny * (PIN_R + BALL_R + 1);
          b.vx -= nx * 60;
          b.vy *= 0.94;
          this.knock(p);
        }
      }
    }
    // Кегли сбивают друг друга
    for (let i = 0; i < this.pins.length; i++) {
      for (let j = i + 1; j < this.pins.length; j++) {
        const a = this.pins[i];
        const c = this.pins[j];
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d < PIN_R * 2.2 && d > 0) {
          const nx = dx / d;
          const ny = dy / d;
          const rel = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
          if (rel > 0) {
            a.vx -= rel * nx;
            a.vy -= rel * ny;
            c.vx += rel * nx;
            c.vy += rel * ny;
            if (rel > 60) {
              this.knock(a);
              this.knock(c);
            }
          }
          const push = (PIN_R * 2.2 - d) / 2;
          a.x -= nx * push;
          a.y -= ny * push;
          c.x += nx * push;
          c.y += ny * push;
        }
      }
    }
    for (const p of this.pins) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = Math.max(0, 1 - 3 * dt);
      p.vx *= k;
      p.vy *= k;
      if (p.x < -10 || p.x > LANE_W + 10 || p.y > LANE_L + 20) this.knock(p);
    }
  }

  private knock(p: Pin): void {
    if (p.fallen) return;
    p.fallen = true;
    p.dir = p.vx >= 0 ? 1 : -1;
    sfx.pins();
    this.tweens.add({ targets: p.sprite, angle: p.dir * 82, duration: 260, ease: 'Quad.In' });
  }

  private render(): void {
    const b = this.ball;
    const [bx, by, bs] = screen(b.x, b.y);
    this.ballSprite.setPosition(bx, by - BALL_R * 1.9 * bs).setScale(bs * 1.15);
    this.ballSprite.rotation += b.rolling ? 0.2 : 0;
    this.ballSprite.setAlpha(b.y > LANE_L ? Math.max(0, 1 - (b.y - LANE_L) / 60) : 1);
    if (this.arrow.visible) {
      this.arrow.setPosition(bx, by - 30).setRotation(this.aim * 1.6).setScale(0.9);
    }
    for (const p of this.pins) {
      // Во время вопроса упавшие кегли лежат аккуратным рядом — их не двигаем.
      if (this.state === 'question' && p.fallen) continue;
      const [px, py, ps] = screen(Math.max(-30, Math.min(LANE_W + 30, p.x)), Math.min(p.y, LANE_L + 40));
      p.sprite.setPosition(px, py).setScale(ps * 1.5);
      p.sprite.setDepth(200 - Math.min(p.y, LANE_L) / 10);
      if (p.badge) {
        p.badge.setPosition(px, py - 70 * ps).setScale(ps * 1.6).setDepth(p.sprite.depth + 0.5);
        if (this.state !== 'question') p.badge.setVisible(!p.fallen);
      }
    }
  }

  private afterRoll(): void {
    if (this.state !== 'roll') return;
    this.state = 'question';
    this.ballSprite.setVisible(false);
    const fallen = this.pins.filter((p) => p.fallen);
    if (fallen.length === 0) {
      void this.say(['b_miss']);
      this.time.delayedCall(1600, () => {
        this.setupThrow();
        this.state = 'aim';
      });
      return;
    }
    // Упавшие кегли ложатся в ряд — так их легко посчитать.
    const tier = save.tier('bowling');
    const points = this.pointsMode && fallen.length <= 5 ? fallen.reduce((s, p) => s + p.points, 0) : null;
    const gap = 72;
    fallen.forEach((p, i) => {
      const x = 640 - ((fallen.length - 1) * gap) / 2 + i * gap;
      p.sprite.setDepth(400);
      this.tweens.add({ targets: p.sprite, x, y: 440, angle: 90, scale: 0.6, duration: 450, delay: i * 60, ease: 'Quad.Out' });
      if (p.badge) {
        p.badge.setDepth(401).setVisible(points !== null);
        this.tweens.add({ targets: p.badge, x: x + 2, y: 400, scale: 1.1, duration: 450, delay: i * 60 });
      }
    });
    for (const p of this.pins) if (!p.fallen) p.badge?.setVisible(false);
    const task = bowlingTask(tier, fallen.length, this.pins.length, points);
    this.time.delayedCall(500, () => {
      new TaskPanel(this, task, {
        y: 592,
        h: 250,
        w: 860,
        showText: false,
        onReward: (n) => this.hud.addFish(n, 640, 560),
        onDone: (first) => {
          if (first) this.firstTry++;
          this.round++;
          if (this.round >= TASKS_PER_STAGE) {
            this.state = 'done';
            sfx.win();
            this.cat.hop(70);
            this.time.delayedCall(900, () =>
              this.finishStage({ stage: this.stageIndex, correct: TASKS_PER_STAGE, firstTry: this.firstTry, total: TASKS_PER_STAGE }),
            );
            return;
          }
          this.setupThrow();
          this.state = 'aim';
        },
      }).setDepth(700);
    });
  }
}
