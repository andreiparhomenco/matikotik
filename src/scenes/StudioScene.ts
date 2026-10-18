import Phaser from 'phaser';
import { isRecording, saveRecording, startRecording, stopRecording } from '../audio/recorder';
import { music } from '../audio/music';
import { voice } from '../audio/voice';
import { COLORS, H, W } from '../config';
import { ALL_PHRASE_IDS, PHRASE_GROUPS, PHRASES } from '../data/phrases';
import { Button } from '../ui/Button';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

const GROUP_OF: Record<string, string> = Object.fromEntries(
  PHRASE_GROUPS.flatMap((g) => Object.keys(g.phrases).map((id) => [id, g.title])),
);

/**
 * Студия записи: взрослый читает фразу, Варя повторяет её в микрофон.
 * Записи сохраняются в public/voice и попадают в игру при следующей сборке.
 * Работает только в режиме разработки (npm run dev или npm run app).
 */
export class StudioScene extends BaseScene {
  private index = 0;
  private phrase!: Phaser.GameObjects.Text;
  private group!: Phaser.GameObjects.Text;
  private status!: Phaser.GameObjects.Text;
  private progress!: Phaser.GameObjects.Text;
  private mark!: Phaser.GameObjects.Text;
  private recBtn!: Button;
  private recDot!: Phaser.GameObjects.Arc;
  private busy = false;

  constructor() {
    super('Studio');
  }

  create(): void {
    this.initBase({ homeTo: 'Title' });
    music.play('none');
    this.add.rectangle(W / 2, H / 2, W, H, 0x2a2350);
    title(this, W / 2, 56, 'Студия записи', 52, '#e8433f');
    this.index = Math.max(0, ALL_PHRASE_IDS.findIndex((id) => !voice.isRecorded(id)));
    this.busy = false;

    const g = this.add.graphics();
    g.fillStyle(0xfffaf0, 1);
    g.fillRoundedRect(140, 120, 1000, 330, 36);
    this.group = txt(this, W / 2, 160, '', 26, { color: '#8a6cf0' });
    this.phrase = txt(this, W / 2, 285, '', 56, { wrap: 920 });
    this.mark = txt(this, 1085, 160, '', 30, { color: '#4cbf56' });
    this.progress = txt(this, W / 2, 415, '', 24, { weight: '800', color: '#7d7385' });

    new Button(this, 150, 545, '◀', () => this.move(-1), { w: 110, h: 100, color: COLORS.primary, size: 44 });
    this.recBtn = new Button(this, 430, 545, '● Записать', () => void this.toggleRecord(), { w: 330, h: 120, color: COLORS.red, size: 40 });
    this.recDot = this.add.circle(290, 545, 12, 0xffffff).setVisible(false);
    new Button(this, 780, 545, '▶ Послушать', () => void voice.say([this.id]), { w: 300, h: 120, color: COLORS.green, size: 36 });
    new Button(this, 1060, 545, '▶', () => this.move(1), { w: 110, h: 100, color: COLORS.primary, size: 44 });
    new Button(this, W / 2, 655, 'Следующая незаписанная', () => this.nextMissing(), { w: 460, h: 70, color: COLORS.purple, size: 28 });
    this.status = txt(this, W / 2, 470, '', 24, { color: '#ffe28a' });
    txt(this, 20, H - 16, 'Пробел — запись / стоп, ← → — фразы', 18, { color: '#ffffff' }).setOrigin(0, 1).setAlpha(0.7);

    this.input.keyboard?.on('keydown-SPACE', () => void this.toggleRecord());
    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.refresh();
  }

  private get id(): string {
    return ALL_PHRASE_IDS[this.index];
  }

  private refresh(): void {
    this.group.setText(GROUP_OF[this.id] ?? '');
    this.phrase.setText(PHRASES[this.id]);
    this.mark.setText(voice.isRecorded(this.id) ? '✓ есть' : '');
    const done = ALL_PHRASE_IDS.filter((id) => voice.isRecorded(id)).length;
    this.progress.setText(`Фраза ${this.index + 1} из ${ALL_PHRASE_IDS.length}   •   записано ${done}`);
  }

  private move(d: number): void {
    if (isRecording() || this.busy) return;
    this.index = (this.index + d + ALL_PHRASE_IDS.length) % ALL_PHRASE_IDS.length;
    this.status.setText('');
    this.refresh();
  }

  private nextMissing(): void {
    for (let k = 1; k <= ALL_PHRASE_IDS.length; k++) {
      const i = (this.index + k) % ALL_PHRASE_IDS.length;
      if (!voice.isRecorded(ALL_PHRASE_IDS[i])) {
        this.index = i;
        this.refresh();
        return;
      }
    }
    this.status.setText('Все фразы записаны! Ура!');
  }

  private async toggleRecord(): Promise<void> {
    if (this.busy) return;
    if (!isRecording()) {
      try {
        voice.stop();
        await startRecording();
      } catch {
        this.status.setText('Не получилось включить микрофон. Проверьте, что он подключён и разрешён.');
        return;
      }
      this.recBtn.label?.setText('■ Стоп');
      this.recDot.setVisible(true);
      this.tweens.add({ targets: this.recDot, alpha: 0.2, duration: 400, yoyo: true, repeat: -1 });
      this.status.setText('Идёт запись… Говорите!');
      // Страховка: длинные записи останавливаем сами.
      const id = this.id;
      this.time.delayedCall(12000, () => {
        if (isRecording() && this.id === id) void this.toggleRecord();
      });
      return;
    }
    this.busy = true;
    this.recBtn.label?.setText('● Записать');
    this.tweens.killTweensOf(this.recDot);
    this.recDot.setVisible(false).setAlpha(1);
    this.status.setText('Сохраняю…');
    try {
      const wav = await stopRecording();
      const ok = await saveRecording(this.id, wav);
      if (!ok) {
        this.status.setText('Сохранять записи можно только в режиме разработки (npm run dev).');
      } else {
        voice.markRecorded(this.id);
        this.status.setText('Готово! Слушаем…');
        this.refresh();
        await new Promise((r) => setTimeout(r, 250));
        await voice.say([this.id]);
        this.status.setText('Если понравилось — жмите ▶ и записывайте следующую.');
      }
    } catch {
      this.status.setText('Что-то пошло не так. Попробуйте ещё раз.');
    }
    this.busy = false;
  }
}
