import Phaser from 'phaser';
import { GROUND_H, GROUND_Y } from '../art/backgrounds';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { H, TASKS_PER_STAGE, W } from '../config';
import { STAGES, type StageDef } from '../data/levels';
import { Cat } from '../game/Cat';
import { pick, rnd } from '../math/numbers';
import { arithmeticTask, compareTask, countTask, type Task } from '../math/tasks';
import { save } from '../save/save';
import { TaskPanel } from '../ui/TaskPanel';
import { txt } from '../ui/text';
import { BaseScene } from './BaseScene';

const CAT_X = 280;
const FEET_Y = GROUND_Y + 14;
const GRAVITY = 2600;
const JUMP_V = -1080;
const SPEED = 340;

interface Thing {
  obj: Phaser.GameObjects.Image;
  kind: 'obstacle' | 'fish' | 'gate' | 'flag';
  done?: boolean;
}

/** Беговой уровень: котик бежит, прыгает, собирает рыбок и решает задачки у ворот. */
export class RunnerScene extends BaseScene {
  private def!: StageDef;
  private stageIndex = 0;
  private cat!: Cat;
  private far!: Phaser.GameObjects.TileSprite;
  private near!: Phaser.GameObjects.TileSprite;
  private ground!: Phaser.GameObjects.TileSprite;
  private things: Thing[] = [];
  private speed = 0;
  private vy = 0;
  private catY = FEET_Y;
  private jumps = 0;
  private running = false;
  private inTask = false;
  private stunned = 0;
  private nextObstacle = 0;
  private nextFish = 0;
  private distanceToGate = 0;
  private gatesSpawned = 0;
  private gatesDone = 0;
  private firstTry = 0;
  private hint: Phaser.GameObjects.Text | null = null;
  private dots: Phaser.GameObjects.Graphics | null = null;

  constructor() {
    super('Runner');
  }

  create(data: { stage: number }): void {
    this.stageIndex = data.stage ?? 0;
    this.def = STAGES[this.stageIndex];
    if (this.def.scene !== 'Runner') this.def = STAGES[0];
    const theme = this.def.theme ?? 'home';
    this.things = [];
    this.speed = 0;
    this.vy = 0;
    this.catY = FEET_Y;
    this.jumps = 0;
    this.running = false;
    this.inTask = false;
    this.stunned = 0;
    this.gatesSpawned = 0;
    this.gatesDone = 0;
    this.firstTry = 0;
    this.nextObstacle = 2.5;
    this.nextFish = 1.2;
    this.distanceToGate = 1500;
    music.play('happy');

    this.add.image(W / 2, H / 2, `${theme}_sky`);
    this.far = this.add.tileSprite(0, 0, W, H, `${theme}_far`).setOrigin(0);
    this.near = this.add.tileSprite(0, 0, W, H, `${theme}_near`).setOrigin(0);
    this.ground = this.add.tileSprite(0, GROUND_Y, W, GROUND_H, `${theme}_ground`).setOrigin(0);

    this.add.image(CAT_X, FEET_Y + 4, 'shadow').setName('shadow');
    this.cat = new Cat(this, CAT_X, FEET_Y).setScale(0.8).setDepth(50);
    this.cat.sit();

    this.initBase({});
    this.dots = null;

    // Прыжок: клик/тап, пробел или стрелка вверх.
    this.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length === 0) this.jump();
    });
    this.input.keyboard?.on('keydown-SPACE', () => this.jump());
    this.input.keyboard?.on('keydown-UP', () => this.jump());

    this.hint = txt(this, W / 2, 150, 'Нажми пробел или кликни, чтобы прыгнуть!', 36, {
      color: '#ffffff',
      stroke: '#3a7bd5',
      strokeThickness: 8,
    }).setDepth(800);
    txt(this, W / 2, 54, this.def.name, 40, { color: '#ffffff', stroke: '#3b2f4a', strokeThickness: 8 }).setDepth(800);
    this.progressDots();

    void this.say([this.def.intro]);
    this.time.delayedCall(1600, () => this.startRunning());
  }

  private progressDots(): void {
    if (!this.dots) this.dots = this.add.graphics().setDepth(800);
    const g = this.dots;
    g.clear();
    for (let i = 0; i < TASKS_PER_STAGE; i++) {
      const x = W / 2 - ((TASKS_PER_STAGE - 1) * 34) / 2 + i * 34;
      g.fillStyle(i < this.gatesDone ? 0x4cbf56 : 0xffffff, i < this.gatesDone ? 1 : 0.7);
      g.fillCircle(x, 100, 11);
      g.lineStyle(3, 0x3b2f4a, 0.4);
      g.strokeCircle(x, 100, 11);
    }
  }

  private startRunning(): void {
    this.running = true;
    this.speed = SPEED;
    this.cat.run();
  }

  private jump(): void {
    if (!this.running || this.inTask || this.stunned > 0) return;
    if (this.jumps >= 2) return;
    this.jumps++;
    this.vy = JUMP_V * (this.jumps === 2 ? 0.8 : 1);
    sfx.jump();
    this.cat.jumpPose();
    if (this.hint) {
      const h = this.hint;
      this.hint = null;
      this.tweens.add({ targets: h, alpha: 0, duration: 400, onComplete: () => h.destroy() });
    }
  }

  update(_t: number, dms: number): void {
    const dt = Math.min(dms, 50) / 1000;
    // Котик: прыжок и приземление
    if (this.catY < FEET_Y || this.vy < 0) {
      this.vy += GRAVITY * dt;
      this.catY += this.vy * dt;
      if (this.catY >= FEET_Y) {
        this.catY = FEET_Y;
        this.vy = 0;
        this.jumps = 0;
        sfx.land();
        if (this.running && !this.inTask && this.stunned <= 0) this.cat.run();
      }
    }
    this.cat.y = this.catY;
    const shadow = this.children.getByName('shadow') as Phaser.GameObjects.Image | null;
    shadow?.setScale(1 - (FEET_Y - this.catY) / 600);

    if (this.stunned > 0) {
      this.stunned -= dt;
      if (this.stunned <= 0 && this.running && !this.inTask) this.cat.run();
    }
    const speed = this.inTask || this.stunned > 0 ? 0 : this.speed;
    const dx = speed * dt;
    this.far.tilePositionX += dx * 0.2;
    this.near.tilePositionX += dx * 0.55;
    this.ground.tilePositionX += dx;

    if (this.running && !this.inTask) this.spawn(dt, dx);

    for (const th of this.things) {
      th.obj.x -= dx;
      this.checkThing(th);
    }
    this.things = this.things.filter((th) => {
      if (th.obj.x < -200 || !th.obj.active) {
        th.obj.destroy();
        return false;
      }
      return true;
    });
  }

  private spawn(dt: number, dx: number): void {
    const gateAhead = this.things.some((t) => t.kind === 'gate' && !t.done);
    const finished = this.gatesSpawned >= TASKS_PER_STAGE;
    if (!finished) {
      this.distanceToGate -= dx;
      if (this.distanceToGate <= 0 && !gateAhead) {
        this.gatesSpawned++;
        this.distanceToGate = 2300 + rnd(0, 500);
        const last = this.gatesSpawned === TASKS_PER_STAGE;
        const gate = this.add.image(W + 140, FEET_Y + 6, 'gate_closed').setOrigin(0.5, 1).setDepth(40);
        this.things.push({ obj: gate, kind: 'gate' });
        if (last) this.distanceToGate = Infinity;
      }
    } else if (!gateAhead && !this.things.some((t) => t.kind === 'flag')) {
      const allPassed = this.things.every((t) => t.kind !== 'gate' || t.obj.x < CAT_X);
      if (allPassed) {
        const flag = this.add.image(W + 200, FEET_Y + 6, 'flag').setOrigin(0.2, 1).setDepth(40);
        this.things.push({ obj: flag, kind: 'flag' });
      }
    }

    // Препятствия — не слишком близко к воротам
    this.nextObstacle -= dt;
    const nearGate = this.things.some((t) => (t.kind === 'gate' || t.kind === 'flag') && t.obj.x > W - 200);
    if (this.nextObstacle <= 0 && !nearGate && this.distanceToGate > 500) {
      this.nextObstacle = 1.8 + Math.random() * 1.6;
      const key = pick(this.def.obstacles ?? ['obs_stone']);
      const o = this.add.image(W + 80, FEET_Y + 4, key).setOrigin(0.5, 1).setDepth(45);
      this.things.push({ obj: o, kind: 'obstacle' });
    }

    // Рыбки дугой
    this.nextFish -= dt;
    if (this.nextFish <= 0) {
      this.nextFish = 2.2 + Math.random() * 2;
      const n = rnd(2, 4);
      const base = FEET_Y - rnd(90, 230);
      for (let i = 0; i < n; i++) {
        const f = this.add.image(W + 60 + i * 70, base - Math.sin((i / (n - 1)) * Math.PI) * 50, 'item_fish').setDepth(46);
        this.tweens.add({ targets: f, scale: { from: 0.9, to: 1.05 }, duration: 400, yoyo: true, repeat: -1 });
        this.things.push({ obj: f, kind: 'fish' });
      }
    }
  }

  private checkThing(th: Thing): void {
    if (th.done) return;
    const o = th.obj;
    switch (th.kind) {
      case 'fish': {
        const d = Phaser.Math.Distance.Between(o.x, o.y, CAT_X + 20, this.catY - 60);
        if (d < 70) {
          th.done = true;
          sfx.fish();
          save.addFish(1);
          this.hud.gained++;
          this.hud.refresh();
          this.tweens.add({ targets: o, y: o.y - 60, alpha: 0, scale: 1.5, duration: 300, onComplete: () => o.destroy() });
        }
        break;
      }
      case 'obstacle': {
        const halfW = o.displayWidth * 0.32;
        const top = o.y - o.displayHeight * 0.75;
        if (Math.abs(o.x - CAT_X) < halfW + 30 && this.catY > top + 4 && this.stunned <= 0) {
          th.done = true;
          this.bump(o);
        } else if (o.x < CAT_X - halfW - 40) {
          th.done = true;
        }
        break;
      }
      case 'gate':
        if (o.x <= CAT_X + 170) {
          th.done = true;
          this.askTask(o);
        }
        break;
      case 'flag':
        if (o.x <= CAT_X + 40) {
          th.done = true;
          this.finish();
        }
        break;
    }
  }

  /** Споткнулся — не страшно: встал и бежит дальше. */
  private bump(o: Phaser.GameObjects.Image): void {
    sfx.bump();
    this.stunned = 0.7;
    this.cat.oops();
    this.cameras.main.shake(150, 0.004);
    this.tweens.add({ targets: o, x: o.x + 120, y: o.y - 80, angle: 120, alpha: 0, duration: 500, onComplete: () => o.destroy() });
  }

  private makeTask(): Task {
    const skill = this.def.task ?? 'count';
    const tier = save.tier(skill);
    switch (skill) {
      case 'compare':
        return compareTask(tier);
      case 'add':
        return arithmeticTask(tier, '+');
      case 'sub':
        return arithmeticTask(tier, '-');
      default:
        return countTask(tier);
    }
  }

  private askTask(gate: Phaser.GameObjects.Image): void {
    this.inTask = true;
    this.cat.sit();
    this.vy = 0;
    if (this.hint) {
      this.hint.destroy();
      this.hint = null;
    }
    const task = this.makeTask();
    new TaskPanel(this, task, {
      item: this.def.item,
      y: 380,
      h: 560,
      onReward: (n) => this.hud.addFish(n, 640, 600),
      onDone: (first) => {
        if (first) this.firstTry++;
        this.gatesDone++;
        this.progressDots();
        gate.setTexture('gate_open');
        sfx.pop();
        this.cat.hop(50);
        this.time.delayedCall(500, () => {
          this.inTask = false;
          this.cat.run();
        });
      },
    }).setDepth(850);
  }

  private finish(): void {
    this.running = false;
    this.inTask = true;
    this.cat.happy();
    sfx.win();
    this.cat.hop(80);
    this.time.delayedCall(1200, () =>
      this.finishStage({ stage: this.stageIndex, correct: this.gatesDone, firstTry: this.firstTry, total: TASKS_PER_STAGE }),
    );
  }
}
