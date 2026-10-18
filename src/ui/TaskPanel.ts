import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { voice } from '../audio/voice';
import { COLORS } from '../config';
import { PRAISE, TRY_AGAIN } from '../data/phrases';
import { pick } from '../math/numbers';
import type { Answer, Task } from '../math/tasks';
import { save } from '../save/save';
import { Button } from './Button';
import { burst } from './effects';
import { TaskVisual } from './TaskVisual';
import { txt } from './text';

export interface PanelOpts {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  item?: string;
  /** Показывать текст вопроса крупно (например, «3 + 2 = ?»). */
  showText?: boolean;
  /** Рыбки за ответ: с первой попытки — 3, потом — 1. */
  onReward?: (fish: number) => void;
  onDone: (firstTry: boolean) => void;
}

const ANSWER_COLORS = [COLORS.primary, COLORS.purple, COLORS.orange, COLORS.pink];

/** Окно с заданием: вопрос, картинка, крупные кнопки ответов, кнопка «повтори». */
export class TaskPanel extends Phaser.GameObjects.Container {
  /** Открытая сейчас панель (для автоматической проверки игры). */
  static active: TaskPanel | null = null;
  private task: Task;
  private opts: PanelOpts;
  private buttons: Button[] = [];
  private visual: TaskVisual;
  private attempts = 0;
  private locked = false;

  constructor(scene: Phaser.Scene, task: Task, opts: PanelOpts) {
    const x = opts.x ?? 640;
    const y = opts.y ?? 340;
    super(scene, x, y);
    this.task = task;
    this.opts = opts;
    const w = opts.w ?? 960;
    const h = opts.h ?? 580;

    const bg = scene.add.graphics();
    bg.fillStyle(0x000000, 0.18);
    bg.fillRoundedRect(-w / 2, -h / 2 + 10, w, h, 36);
    bg.fillStyle(COLORS.panel, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 36);
    bg.lineStyle(6, 0xf2d7a6, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 36);
    this.add(bg);

    const showText = opts.showText ?? (task.visual.kind === 'expr' || task.skill === 'elevator');
    const textY = -h / 2 + 62;
    this.add(txt(scene, 0, textY, task.text, showText ? 64 : 44, { color: showText ? '#3a8dde' : '#3b2f4a' }));

    const speaker = new Button(scene, -w / 2 + 62, -h / 2 + 62, '', () => this.speak(), {
      w: 84,
      h: 76,
      color: COLORS.yellow,
      icon: 'speaker',
      iconScale: 0.8,
    });
    this.add(speaker);

    const visTop = textY + 50;
    const visBottom = h / 2 - 150;
    this.visual = new TaskVisual(scene, 0, (visTop + visBottom) / 2, task, w - 100, visBottom - visTop, opts.item);
    this.add(this.visual);
    this.visual.on('side', (side: Answer) => this.answer(side));

    // Кнопки ответов
    const opts2 = task.options;
    const bw = opts2.length > 3 ? 190 : 230;
    const gap = 30;
    const total = opts2.length * bw + (opts2.length - 1) * gap;
    opts2.forEach((o, i) => {
      const bx = -total / 2 + bw / 2 + i * (bw + gap);
      const by = h / 2 - 78;
      let b: Button;
      if (o === 'left' || o === 'right' || o === 'equal') {
        b = new Button(scene, bx, by, '', () => this.answer(o), {
          w: bw,
          h: 110,
          color: o === 'equal' ? COLORS.orange : COLORS.primary,
          icon: `ic_${o}`,
          iconScale: 1.1,
        });
      } else {
        b = new Button(scene, bx, by, String(o), () => this.answer(o), {
          w: bw,
          h: 110,
          color: ANSWER_COLORS[i % ANSWER_COLORS.length],
          size: String(o).length > 2 ? 54 : 64,
        });
      }
      b.value = o;
      this.buttons.push(b);
      this.add(b);
    });

    scene.add.existing(this);
    TaskPanel.active = this;
    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (TaskPanel.active === this) TaskPanel.active = null;
    });
    this.setScale(0.6).setAlpha(0);
    scene.tweens.add({ targets: this, scale: 1, alpha: 1, duration: 300, ease: 'Back.Out' });
    scene.time.delayedCall(250, () => this.speak());
  }

  speak(): void {
    void voice.say(this.task.voice);
  }

  /** Ответить за игрока: правильно или первым неправильным вариантом (для автотестов). */
  debugAnswer(correct: boolean): void {
    const v = correct ? this.task.answer : this.task.options.find((o) => o !== this.task.answer);
    if (v !== undefined) this.answer(v);
  }

  private answer(value: Answer): void {
    if (this.locked) return;
    const btn = this.buttons.find((b) => b.value === value);
    if (value === this.task.answer) {
      this.locked = true;
      const firstTry = this.attempts === 0;
      save.record(this.task.skill, firstTry);
      btn?.pulse(false);
      btn?.flash(COLORS.green, 5000);
      sfx.correct();
      void voice.say([pick(PRAISE)]);
      const p = btn ? btn.getWorldTransformMatrix() : null;
      burst(this.scene, p ? p.tx : this.x, p ? p.ty : this.y);
      this.opts.onReward?.(firstTry ? 3 : 1);
      this.scene.time.delayedCall(1300, () => this.close(firstTry));
      return;
    }
    this.attempts++;
    sfx.wrong();
    if (btn) {
      btn.flash(COLORS.red, 500);
      btn.shake();
      this.scene.time.delayedCall(520, () => btn.setEnabled(false));
    }
    if (this.attempts >= 2) {
      void voice.say(['f_hint']);
      this.visual.hint();
      this.buttons.find((b) => b.value === this.task.answer)?.pulse(true);
    } else {
      void voice.say([pick(TRY_AGAIN)]);
    }
  }

  private close(firstTry: boolean): void {
    this.scene.tweens.add({
      targets: this,
      scale: 0.7,
      alpha: 0,
      duration: 220,
      onComplete: () => {
        this.destroy();
        this.opts.onDone(firstTry);
      },
    });
  }
}
