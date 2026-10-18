import Phaser from 'phaser';
import { BLOCK_COLORS } from '../art/blocks';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { COLORS, H, TASKS_PER_STAGE, W } from '../config';
import { PRAISE, TRY_AGAIN } from '../data/phrases';
import { STAGES } from '../data/levels';
import { Cat } from '../game/Cat';
import { pick } from '../math/numbers';
import { jumpTask, type Task } from '../math/tasks';
import { save } from '../save/save';
import { Button } from '../ui/Button';
import { burst } from '../ui/effects';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

const GROUND = 660;
const START_X = 150;
const START_TOP = GROUND - 140;
const COL_X = [400, 600, 800, 1000];

interface Column {
  value: number;
  top: number;
  obj: Phaser.GameObjects.Container;
}

/** Прыжки по столбикам: котик прыгает на столбик с правильным ответом. */
export class ColumnJumpScene extends BaseScene {
  private stageIndex = 5;
  private round = 0;
  private firstTry = 0;
  private attempts = 0;
  private busy = false;
  private cat!: Cat;
  private columns: Column[] = [];
  private task!: Task;
  private banner: Phaser.GameObjects.Text | null = null;

  constructor() {
    super('ColumnJump');
  }

  create(data: { stage: number }): void {
    this.stageIndex = STAGES[data.stage]?.scene === 'ColumnJump' ? data.stage : 5;
    this.round = 0;
    this.firstTry = 0;
    this.columns = [];
    this.busy = true;
    music.play('happy');
    this.add.image(W / 2, H / 2, 'bg_jump');

    // Стартовая площадка
    const start = this.add.graphics();
    start.fillStyle(0xc68b4e, 1);
    start.fillRoundedRect(START_X - 70, START_TOP, 140, GROUND - START_TOP + 60, 16);
    start.lineStyle(5, 0x7a4f26, 1);
    start.strokeRoundedRect(START_X - 70, START_TOP, 140, GROUND - START_TOP + 60, 16);

    this.cat = new Cat(this, START_X, START_TOP + 6).setScale(0.75).setDepth(30);
    this.cat.sit();
    this.initBase({});
    title(this, W / 2, 50, 'Прыжки по столбикам', 44, '#3a8dde');

    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.92);
    g.fillRoundedRect(W / 2 - 300, 92, 600, 96, 30);
    g.lineStyle(5, 0x8ec5ff, 1);
    g.strokeRoundedRect(W / 2 - 300, 92, 600, 96, 30);
    this.banner = txt(this, W / 2 + 30, 140, '', 58, { color: '#3a8dde' });
    new Button(this, W / 2 - 240, 140, '', () => void this.say(this.task.voice), { w: 76, h: 70, color: COLORS.yellow, icon: 'speaker', iconScale: 0.7 });
    txt(this, W / 2, 222, 'Нажми на нужный столбик!', 28, { color: '#ffffff', stroke: '#3a7bd5', strokeThickness: 7 });

    void this.say(['l_jump']).then(() => this.nextRound());
  }

  private nextRound(): void {
    if (this.round >= TASKS_PER_STAGE) {
      sfx.win();
      this.cat.hop(80);
      this.time.delayedCall(900, () =>
        this.finishStage({ stage: this.stageIndex, correct: TASKS_PER_STAGE, firstTry: this.firstTry, total: TASKS_PER_STAGE }),
      );
      return;
    }
    this.round++;
    this.attempts = 0;
    const op = this.round % 2 === 0 ? 'sub' : 'add';
    this.task = jumpTask(save.tier(op));
    this.banner?.setText(this.task.text);
    const values = this.task.options as number[];
    const max = Math.max(...values, 10);
    this.columns = values.map((v, i) => this.makeColumn(v, COL_X[i], max, i));
    this.time.delayedCall(500, () => {
      this.busy = false;
      void this.say(this.task.voice);
    });
  }

  private makeColumn(value: number, x: number, max: number, i: number): Column {
    const h = 130 + (value / max) * 250;
    const top = GROUND - h;
    const c = this.add.container(x, GROUND + h + 40).setDepth(20);
    const color = Phaser.Display.Color.HexStringToColor(BLOCK_COLORS[(i % 9) + 1] ?? '#5cc25b').color;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.15);
    g.fillRoundedRect(-52, -h + 6, 104, h + 60, 14);
    g.fillStyle(color, 1);
    g.fillRoundedRect(-55, -h, 110, h + 60, 14);
    g.lineStyle(5, 0x3b2f4a, 0.45);
    g.strokeRoundedRect(-55, -h, 110, h + 60, 14);
    // Деления — каждый «кубик»
    const step = max <= 20 ? 1 : 10;
    const cubes = Math.floor(value / step);
    const ch = (h - 10) / Math.max(1, value / step);
    g.lineStyle(3, 0xffffff, 0.45);
    for (let k = 1; k < cubes && ch > 7; k++) g.lineBetween(-50, -k * ch, 50, -k * ch);
    c.add(g);
    c.add(this.add.image(0, -h + 26, 'block_face').setDisplaySize(64, 64));
    // Число — на самом столбике, под мордочкой, чтобы котик его не закрывал.
    const plate = this.add.graphics();
    plate.fillStyle(0xffffff, 1);
    plate.fillRoundedRect(-50, -h + 58, 100, 58, 18);
    plate.lineStyle(4, 0x3b2f4a, 0.35);
    plate.strokeRoundedRect(-50, -h + 58, 100, 58, 18);
    c.add(plate);
    c.add(txt(this, 0, -h + 87, String(value), value >= 100 ? 38 : 46));
    const zone = this.add.zone(0, -h / 2 + 20, 130, h + 60).setInteractive({ cursor: 'pointer' });
    zone.on('pointerdown', () => this.choose(col));
    c.add(zone);
    // Столбик вырастает из земли
    this.tweens.add({ targets: c, y: GROUND, duration: 500, delay: i * 90, ease: 'Back.Out' });
    const col: Column = { value, top, obj: c };
    return col;
  }

  /** Прыжок котика по дуге. */
  private jumpTo(x: number, y: number, onLand: () => void): void {
    const sx = this.cat.x;
    const sy = this.cat.y;
    const peak = Math.min(sy, y) - 140;
    this.cat.face(x < sx).jumpPose();
    sfx.jump();
    const t = { v: 0 };
    this.tweens.add({
      targets: t,
      v: 1,
      duration: 650,
      onUpdate: () => {
        const p = t.v;
        this.cat.x = sx + (x - sx) * p;
        // Квадратичная кривая Безье через «вершину».
        this.cat.y = (1 - p) * (1 - p) * sy + 2 * (1 - p) * p * peak + p * p * y;
      },
      onComplete: () => {
        sfx.land();
        this.cat.face(false).sit();
        onLand();
      },
    });
  }

  private choose(col: Column): void {
    if (this.busy) return;
    this.busy = true;
    this.jumpTo(col.obj.x, col.top + 6, () => {
      if (col.value === this.task.answer) {
        const first = this.attempts === 0;
        save.record(this.task.skill, first);
        if (first) this.firstTry++;
        this.cat.hop(40);
        sfx.correct();
        void this.say([pick(PRAISE)]);
        burst(this, col.obj.x, col.top - 60);
        this.hud.addFish(first ? 3 : 1, col.obj.x, col.top - 60);
        this.time.delayedCall(1300, () => {
          this.jumpTo(START_X, START_TOP + 6, () => {
            this.clearColumns();
            this.time.delayedCall(450, () => this.nextRound());
          });
        });
        return;
      }
      // Неверно: столбик мягко проседает, котик возвращается.
      this.attempts++;
      sfx.wrong();
      this.cat.oops();
      void this.say([this.attempts >= 2 ? 'f_hint' : pick(TRY_AGAIN)]);
      this.tweens.add({ targets: [col.obj], y: GROUND + 60, duration: 500, ease: 'Sine.InOut' });
      this.tweens.add({ targets: this.cat, y: this.cat.y + 60, duration: 500, ease: 'Sine.InOut' });
      this.time.delayedCall(700, () =>
        this.jumpTo(START_X, START_TOP + 6, () => {
          this.tweens.add({ targets: col.obj, y: GROUND, duration: 400 });
          if (this.attempts >= 2) {
            const right = this.columns.find((c) => c.value === this.task.answer);
            if (right) this.tweens.add({ targets: right.obj, scaleX: 1.08, scaleY: 1.04, duration: 400, yoyo: true, repeat: 5 });
          }
          this.busy = false;
        }),
      );
    });
  }

  debugSolve(correct: boolean): void {
    const col = this.columns.find((c) => (c.value === this.task.answer) === correct);
    if (col) this.choose(col);
  }

  private clearColumns(): void {
    for (const c of this.columns) {
      this.tweens.add({ targets: c.obj, y: GROUND + 500, duration: 400, ease: 'Back.In', onComplete: () => c.obj.destroy() });
    }
    this.columns = [];
  }
}
