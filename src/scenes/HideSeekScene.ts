import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { COLORS, H, TASKS_PER_STAGE, W } from '../config';
import { PRAISE } from '../data/phrases';
import { STAGES } from '../data/levels';
import { Cat } from '../game/Cat';
import { pick, shuffle } from '../math/numbers';
import { hideTask, type Task } from '../math/tasks';
import { save } from '../save/save';
import { Button } from '../ui/Button';
import { burst } from '../ui/effects';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

const SPOT_KEYS = ['spot_box', 'spot_curtain', 'spot_bush', 'spot_chest', 'spot_barrel', 'spot_pot'];
const SPOT_Y = 640;

interface Spot {
  value: number;
  img: Phaser.GameObjects.Image;
  plate: Phaser.GameObjects.Container;
  tried: boolean;
}

/** Прятки: котик прячется, а ребёнок ищет его по математической подсказке. */
export class HideSeekScene extends BaseScene {
  private stageIndex = 6;
  private round = 0;
  private firstTry = 0;
  private attempts = 0;
  private busy = true;
  private cat!: Cat;
  private spots: Spot[] = [];
  private task!: Task;
  private clue!: Phaser.GameObjects.Text;
  private tail: Phaser.GameObjects.Graphics | null = null;

  constructor() {
    super('HideSeek');
  }

  create(data: { stage: number }): void {
    this.stageIndex = STAGES[data.stage]?.scene === 'HideSeek' ? data.stage : 6;
    this.round = 0;
    this.firstTry = 0;
    this.busy = true;
    this.spots = [];
    this.tail = null;
    music.play('happy');
    this.add.image(W / 2, H / 2, 'bg_hide');

    shuffle(SPOT_KEYS).forEach((key, i) => {
      const x = 125 + i * 206;
      const img = this.add.image(x, SPOT_Y, key).setOrigin(0.5, 1).setScale(0.88).setDepth(20);
      img.setInteractive({ cursor: 'pointer', pixelPerfect: false });
      const plate = this.add.container(x, SPOT_Y - 186).setDepth(25);
      const spot: Spot = { value: 0, img, plate, tried: false };
      img.on('pointerdown', () => this.pick(spot));
      plate.setSize(110, 70).setInteractive({ cursor: 'pointer' });
      plate.on('pointerdown', () => this.pick(spot));
      this.spots.push(spot);
    });

    this.cat = new Cat(this, W / 2, 470).setScale(0.8).setDepth(10);
    this.cat.sit();
    this.initBase({});
    title(this, W / 2, 46, 'Прятки', 46, '#ff6fa3');

    const g = this.add.graphics().setDepth(30);
    g.fillStyle(0xffffff, 0.94);
    g.fillRoundedRect(150, 84, 980, 110, 30);
    g.lineStyle(5, 0xffb3c8, 1);
    g.strokeRoundedRect(150, 84, 980, 110, 30);
    this.clue = txt(this, W / 2 + 40, 139, '', 38, { color: '#3b2f4a', wrap: 840 }).setDepth(31);
    new Button(this, 215, 139, '', () => void this.say(this.task.voice), { w: 80, h: 72, color: COLORS.yellow, icon: 'speaker', iconScale: 0.75 }).setDepth(31);

    void this.say(['l_hide']).then(() => this.nextRound());
  }

  private setPlate(spot: Spot): void {
    spot.plate.removeAll(true);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(-55, -35, 110, 70, 20);
    g.lineStyle(5, 0x3a8dde, 1);
    g.strokeRoundedRect(-55, -35, 110, 70, 20);
    spot.plate.add(g);
    spot.plate.add(txt(this, 0, 0, String(spot.value), spot.value >= 100 ? 40 : 46));
  }

  private nextRound(): void {
    if (this.round >= TASKS_PER_STAGE) {
      sfx.win();
      this.cat.setPosition(W / 2, 470).setVisible(true).setAlpha(1).setDepth(10);
      this.cat.hop(80);
      this.time.delayedCall(900, () =>
        this.finishStage({ stage: this.stageIndex, correct: TASKS_PER_STAGE, firstTry: this.firstTry, total: TASKS_PER_STAGE }),
      );
      return;
    }
    this.round++;
    this.attempts = 0;
    this.busy = true;
    this.tail?.destroy();
    this.tail = null;
    this.task = hideTask(save.tier('hide'));
    const values = this.task.options as number[];
    this.spots.forEach((s, i) => {
      s.value = values[i];
      s.tried = false;
      s.img.clearTint().setAlpha(1);
      s.plate.setAlpha(1);
      this.setPlate(s);
    });
    this.clue.setText('');

    // Котик убегает прятаться, все укрытия шевелятся — чтобы не было видно, куда.
    this.cat.setVisible(true).setAlpha(1).setPosition(W / 2, 470).setDepth(10);
    this.cat.face(false).run();
    this.tweens.add({
      targets: this.cat,
      x: W + 150,
      duration: 900,
      onComplete: () => {
        this.cat.setVisible(false);
        sfx.whoosh();
        for (const s of this.spots) {
          this.tweens.add({ targets: s.img, angle: { from: -4, to: 4 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => s.img.setAngle(0) });
        }
        this.time.delayedCall(500, () => {
          this.clue.setText(this.task.text);
          this.busy = false;
          void this.say(['h_find', ...this.task.voice]);
        });
      },
    });
  }

  private pick(spot: Spot): void {
    if (this.busy || spot.tried) return;
    const right = spot.value === this.task.answer;
    this.tweens.add({ targets: spot.img, angle: { from: -6, to: 6 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => spot.img.setAngle(0) });
    if (right) {
      this.busy = true;
      const first = this.attempts === 0;
      save.record('hide', first);
      if (first) this.firstTry++;
      this.tail?.destroy();
      this.tail = null;
      // Котик выпрыгивает из-за укрытия
      this.cat.setVisible(true).setAlpha(1).setDepth(19).setPosition(spot.img.x, SPOT_Y - 20);
      this.cat.happy();
      sfx.pop();
      this.tweens.add({
        targets: this.cat,
        y: SPOT_Y - 170,
        duration: 380,
        ease: 'Back.Out',
        onComplete: () => this.cat.setDepth(40),
      });
      sfx.correct();
      void this.say(['h_found', pick(PRAISE)]);
      burst(this, spot.img.x, SPOT_Y - 200);
      this.hud.addFish(first ? 3 : 1, spot.img.x, SPOT_Y - 200);
      this.time.delayedCall(2200, () => this.nextRound());
      return;
    }
    spot.tried = true;
    this.attempts++;
    sfx.wrong();
    spot.img.setTint(0xbbbbbb);
    spot.plate.setAlpha(0.5);
    const puff = this.add.particles(spot.img.x, SPOT_Y - 80, 'smoke', {
      speed: { min: 40, max: 120 },
      lifespan: 700,
      scale: { start: 0.8, end: 1.6 },
      alpha: { start: 0.6, end: 0 },
      emitting: false,
    }).setDepth(26);
    puff.explode(10);
    this.time.delayedCall(900, () => puff.destroy());
    if (this.attempts >= 2) {
      void this.say(['f_hint']);
      this.showTail();
    } else {
      void this.say(['h_empty']);
    }
  }

  debugSolve(correct: boolean): void {
    const s = this.spots.find((sp) => !sp.tried && (sp.value === this.task.answer) === correct);
    if (s) this.pick(s);
  }

  /** Подсказка: из-за нужного укрытия торчит хвостик. */
  private showTail(): void {
    const s = this.spots.find((sp) => sp.value === this.task.answer);
    if (!s || this.tail) return;
    const g = this.add.graphics({ x: s.img.x + 70, y: SPOT_Y - 30 }).setDepth(18);
    g.lineStyle(20, 0xb5531a, 1);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(30, -50);
    g.lineTo(26, -90);
    g.strokePath();
    g.lineStyle(13, 0xf6a03c, 1);
    g.strokePath();
    this.tail = g;
    this.tweens.add({ targets: g, angle: { from: -3, to: 3 }, duration: 300, yoyo: true, repeat: -1 });
  }
}
