import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { COLORS, H, TASKS_PER_STAGE, W } from '../config';
import { PRAISE } from '../data/phrases';
import { STAGES } from '../data/levels';
import { Cat } from '../game/Cat';
import { pick } from '../math/numbers';
import { blocksTask, buildTask, compareTask, diffTask, missingTask, type Task } from '../math/tasks';
import { save } from '../save/save';
import { Button } from '../ui/Button';
import { burst } from '../ui/effects';
import { NumberBlocks } from '../ui/NumberBlocks';
import { TaskPanel } from '../ui/TaskPanel';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

type Kind = 'blocks' | 'compare' | 'diff' | 'build' | 'missing';
const ORDER: Kind[] = ['blocks', 'compare', 'build', 'diff', 'missing', 'build'];

/** Город Столбиков: считаем и сравниваем столбики из кубиков, строим числа сами. */
export class ColumnsScene extends BaseScene {
  private stageIndex = 4;
  private round = 0;
  private firstTry = 0;
  private cat!: Cat;
  /** Для автотестов: собрать число (верно или неверно) и нажать «Готово». */
  private debugBuild: ((correct: boolean) => void) | null = null;

  constructor() {
    super('Columns');
  }

  create(data: { stage: number }): void {
    this.stageIndex = STAGES[data.stage]?.scene === 'Columns' ? data.stage : 4;
    this.round = 0;
    this.firstTry = 0;
    music.play('happy');
    this.add.image(W / 2, H / 2, 'bg_city');
    this.cat = new Cat(this, 120, 700).setScale(0.8).setDepth(10);
    this.cat.sit();
    this.initBase({});
    title(this, W / 2, 50, 'Город Столбиков', 46, '#e8433f');
    void this.say(['l_columns']).then(() => this.next());
  }

  debugSolve(correct: boolean): void {
    this.debugBuild?.(correct);
  }

  private next(): void {
    this.debugBuild = null;
    if (this.round >= TASKS_PER_STAGE) {
      this.cat.hop(80);
      sfx.win();
      this.time.delayedCall(900, () =>
        this.finishStage({ stage: this.stageIndex, correct: TASKS_PER_STAGE, firstTry: this.firstTry, total: TASKS_PER_STAGE }),
      );
      return;
    }
    const kind = ORDER[this.round % ORDER.length];
    this.round++;
    if (kind === 'build') {
      this.buildRound(buildTask(save.tier('build')));
      return;
    }
    let task: Task;
    switch (kind) {
      case 'blocks':
        task = blocksTask(save.tier('blocks'));
        break;
      case 'compare':
        task = compareTask(save.tier('compare'), true);
        break;
      case 'diff':
        task = diffTask(save.tier('diff'));
        break;
      default:
        task = missingTask(save.tier('missing'));
    }
    new TaskPanel(this, task, {
      y: 385,
      h: 560,
      onReward: (n) => this.hud.addFish(n, 640, 600),
      onDone: (first) => {
        if (first) this.firstTry++;
        this.cat.hop(50);
        this.time.delayedCall(400, () => this.next());
      },
    }).setDepth(50);
  }

  /** «Построй число»: кнопки +1, −1, +10, −10 (и +100 на самом сложном уровне). */
  private buildRound(task: Task): void {
    const target = task.answer as number;
    const tier = task.tier;
    let value = 0;
    let attempts = 0;
    const layer = this.add.container(0, 0).setDepth(50);

    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.18);
    g.fillRoundedRect(160, 110, 960, 570, 36);
    g.fillStyle(0xfffaf0, 1);
    g.fillRoundedRect(160, 100, 960, 570, 36);
    g.lineStyle(6, 0xf2d7a6, 1);
    g.strokeRoundedRect(160, 100, 960, 570, 36);
    layer.add(g);
    layer.add(txt(this, W / 2, 150, `Построй число ${target}`, 52, { color: '#3a8dde' }));
    layer.add(
      new Button(this, 222, 160, '', () => void this.say(task.voice), { w: 84, h: 76, color: COLORS.yellow, icon: 'speaker', iconScale: 0.8 }),
    );

    const counter = txt(this, 1010, 300, '0', 72, { color: '#ff9f43' });
    layer.add(counter);
    layer.add(txt(this, 1010, 360, 'сейчас', 24, { weight: '800' }));
    let blocks: NumberBlocks | null = null;
    const redraw = () => {
      blocks?.destroy();
      blocks = null;
      counter.setText(String(value));
      if (value > 0) {
        blocks = new NumberBlocks(this, 560, 515, value, { maxW: 640, maxH: 255, face: true, maxCube: 34 });
        layer.add(blocks);
      }
    };

    const change = (d: number) => {
      const nv = value + d;
      if (nv < 0 || nv > 200) {
        sfx.wrong();
        return;
      }
      value = nv;
      if (d > 0) sfx.pop();
      else sfx.click();
      redraw();
    };

    const btns: [string, number, number][] = [
      ['+1', 1, COLORS.orange],
      ['−1', -1, COLORS.red],
    ];
    if (tier >= 2) btns.unshift(['+10', 10, COLORS.primary], ['−10', -10, COLORS.purple]);
    if (tier >= 5) btns.unshift(['+100', 100, COLORS.green]);
    const bw = btns.length > 4 ? 120 : 140;
    const total = btns.length * bw + (btns.length - 1) * 16;
    btns.forEach(([label, d, color], i) => {
      layer.add(new Button(this, W / 2 - total / 2 + bw / 2 + i * (bw + 16) - 90, 600, label, () => change(d), { w: bw, h: 90, color, size: 40 }));
    });
    const check = () => {
      if (value === target) {
        const first = attempts === 0;
        save.record('build', first);
        if (first) this.firstTry++;
        sfx.correct();
        void this.say([pick(PRAISE)]);
        burst(this, 560, 400);
        this.hud.addFish(first ? 3 : 1, 560, 400);
        done.setEnabled(false);
        this.time.delayedCall(1400, () => {
          layer.destroy();
                this.cat.hop(50);
          this.next();
        });
        return;
      }
      attempts++;
      sfx.wrong();
      done.shake();
      const parts = [value < target ? 'c_more' : 'c_less'];
      if (attempts >= 2 && target > 10) parts.push('c_build_hint');
      void this.say(parts);
      if (attempts >= 2) {
        const tens = Math.floor(target / 10);
        const ones = target % 10;
        hint.setText(target >= 10 ? `${target} = ${tens} ${plural(tens, 'десяток', 'десятка', 'десятков')} и ${ones} ${plural(ones, 'кубик', 'кубика', 'кубиков')}` : `Нужно ${target} ${plural(target, 'кубик', 'кубика', 'кубиков')}`);
      }
    };
    const done = new Button(this, 1010, 600, 'Готово!', check, { w: 200, h: 90, color: COLORS.green, size: 36 });
    layer.add(done);
    this.debugBuild = (correct) => {
      value = correct ? target : Math.min(200, target + 1);
      redraw();
      check();
    };
    const hint = txt(this, W / 2, 215, '', 30, { color: '#8a6cf0' });
    layer.add(hint);

    layer.setAlpha(0);
    this.tweens.add({ targets: layer, alpha: 1, duration: 250 });
    this.time.delayedCall(200, () => void this.say(task.voice));
  }
}

function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
