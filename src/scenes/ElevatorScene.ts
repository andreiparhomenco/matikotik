import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { H, TASKS_PER_STAGE, W } from '../config';
import { STAGES } from '../data/levels';
import { Cat } from '../game/Cat';
import { elevatorStep, elevatorTask } from '../math/tasks';
import { save } from '../save/save';
import { TaskPanel } from '../ui/TaskPanel';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

const SHAFT_X = 380;
const SHAFT_W = 520;
const SHAFT_TOP = 92;
const SHAFT_BOTTOM = 480;
const GAUGE_X = 1060;

/** Лифт под землю: считаем глубину десятками. */
export class ElevatorScene extends BaseScene {
  private stageIndex = 8;
  private round = 0;
  private firstTry = 0;
  private depth = 0;
  private maxDepth = 100;
  private shaft!: Phaser.GameObjects.TileSprite;
  private display!: Phaser.GameObjects.Text;
  private marker!: Phaser.GameObjects.Container;
  private cat!: Cat;

  constructor() {
    super('Elevator');
  }

  create(data: { stage: number }): void {
    this.stageIndex = STAGES[data.stage]?.scene === 'Elevator' ? data.stage : 8;
    this.round = 0;
    this.firstTry = 0;
    this.depth = 0;
    const tier = save.tier('elevator');
    this.maxDepth = tier >= 5 ? 200 : tier >= 3 ? 100 : 60 + (tier === 2 ? 40 : 0);
    music.play('cave');

    this.add.rectangle(W / 2, H / 2, W, H, 0x3a2a24);
    this.shaft = this.add.tileSprite(SHAFT_X, SHAFT_TOP, SHAFT_W, SHAFT_BOTTOM - SHAFT_TOP, 'shaft').setOrigin(0);

    // Кабина
    const g = this.add.graphics();
    g.fillStyle(0x7d8592, 1);
    g.fillRect(SHAFT_X + 40, SHAFT_TOP + 20, 16, SHAFT_BOTTOM - SHAFT_TOP - 20);
    g.fillRect(SHAFT_X + SHAFT_W - 56, SHAFT_TOP + 20, 16, SHAFT_BOTTOM - SHAFT_TOP - 20);
    g.fillStyle(0xb0b7c3, 1);
    g.fillRoundedRect(SHAFT_X + 30, SHAFT_TOP + 10, SHAFT_W - 60, 26, 8);
    g.fillRoundedRect(SHAFT_X + 30, SHAFT_BOTTOM - 40, SHAFT_W - 60, 30, 8);
    g.lineStyle(4, 0x4e535c, 1);
    g.strokeRoundedRect(SHAFT_X + 30, SHAFT_TOP + 10, SHAFT_W - 60, 26, 8);
    g.strokeRoundedRect(SHAFT_X + 30, SHAFT_BOTTOM - 40, SHAFT_W - 60, 30, 8);
    g.lineStyle(6, 0x4e535c, 1);
    g.lineBetween(SHAFT_X + SHAFT_W / 2, 0, SHAFT_X + SHAFT_W / 2, SHAFT_TOP + 10);
    // Рамка шахты
    g.lineStyle(14, 0x2b1e1a, 1);
    g.strokeRect(SHAFT_X, SHAFT_TOP, SHAFT_W, SHAFT_BOTTOM - SHAFT_TOP);

    this.cat = new Cat(this, SHAFT_X + SHAFT_W / 2 - 40, SHAFT_BOTTOM - 36).setScale(0.85);
    this.cat.sit();

    // Табло
    const d = this.add.graphics();
    d.fillStyle(0x1a1a22, 1);
    d.fillRoundedRect(80, 120, 240, 150, 20);
    d.lineStyle(5, 0x7d8592, 1);
    d.strokeRoundedRect(80, 120, 240, 150, 20);
    txt(this, 200, 152, 'Глубина', 26, { color: '#9be89b' });
    this.display = txt(this, 200, 215, '0', 70, { color: '#7fff7f' });
    txt(this, 200, 310, 'метров', 24, { color: '#d8c8b0' });

    this.drawGauge();
    this.initBase({});
    title(this, W / 2, 46, 'Лифт под землю', 44, '#7d5a3a');
    void this.say(['e_intro']).then(() => this.nextRound());
  }

  private gaugeY(depth: number): number {
    return SHAFT_TOP + 20 + (depth / this.maxDepth) * (SHAFT_BOTTOM - SHAFT_TOP - 40);
  }

  private drawGauge(): void {
    const g = this.add.graphics();
    g.fillStyle(0x6ccf5a, 1);
    g.fillRoundedRect(GAUGE_X - 60, SHAFT_TOP - 4, 120, 18, 8);
    g.fillStyle(0x8a5a33, 1);
    g.fillRoundedRect(GAUGE_X - 14, SHAFT_TOP + 14, 28, SHAFT_BOTTOM - SHAFT_TOP - 10, 10);
    g.lineStyle(3, 0xffffff, 0.9);
    for (let v = 0; v <= this.maxDepth; v += 10) {
      const y = this.gaugeY(v);
      const major = v % (this.maxDepth > 100 ? 50 : 20) === 0;
      g.lineBetween(GAUGE_X - (major ? 26 : 18), y, GAUGE_X + (major ? 26 : 18), y);
      if (major) txt(this, GAUGE_X + 66, y, String(v), 22, { color: '#ffffff' });
    }
    this.marker = this.add.container(GAUGE_X - 40, this.gaugeY(0));
    const m = this.add.graphics();
    m.fillStyle(0xffd23f, 1);
    m.fillTriangle(-26, -14, -26, 14, 0, 0);
    this.marker.add(m);
    this.marker.add(this.add.image(-60, 0, 'item_fish').setScale(0.5));
  }

  private nextRound(): void {
    if (this.round >= TASKS_PER_STAGE || this.depth >= this.maxDepth) {
      sfx.ding();
      this.cat.hop(60);
      void this.say(['e_arrive']);
      this.time.delayedCall(2200, () =>
        this.finishStage({ stage: this.stageIndex, correct: this.round, firstTry: this.firstTry, total: this.round }),
      );
      return;
    }
    this.round++;
    const tier = save.tier('elevator');
    const step = elevatorStep(tier, this.depth, this.maxDepth);
    const task = elevatorTask(tier, this.depth, step);
    new TaskPanel(this, task, {
      y: 592,
      h: 250,
      w: 900,
      showText: true,
      onReward: (n) => this.hud.addFish(n, 640, 560),
      onDone: (first) => {
        if (first) this.firstTry++;
        this.ride(step);
      },
    }).setDepth(700);
  }

  /** Едем вниз на step метров: шахта бежит вверх, табло считает. */
  private ride(step: number): void {
    const from = this.depth;
    const to = this.depth + step;
    sfx.hum();
    const t = { v: 0 };
    this.cameras.main.shake(1200 + step * 10, 0.0015);
    this.tweens.add({
      targets: t,
      v: 1,
      duration: 1200 + step * 10,
      ease: 'Sine.InOut',
      onUpdate: () => {
        const d = from + (to - from) * t.v;
        this.shaft.tilePositionY = d * 9;
        this.display.setText(String(Math.round(d)));
        this.marker.y = this.gaugeY(d);
      },
      onComplete: () => {
        this.depth = to;
        this.display.setText(String(to));
        sfx.ding();
        this.time.delayedCall(500, () => this.nextRound());
      },
    });
  }
}
