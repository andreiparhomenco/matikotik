import { setMuted } from '../audio/context';
import { music } from '../audio/music';
import { COLORS, H, W } from '../config';
import { Cat } from '../game/Cat';
import { TIER_NAMES, type Tier } from '../math/tasks';
import { save } from '../save/save';
import { Button } from '../ui/Button';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

export class TitleScene extends BaseScene {
  constructor() {
    super('Title');
  }

  create(): void {
    this.initBase({ hud: false });
    music.play('happy');
    this.add.image(W / 2, H / 2, 'bg_title');

    const t = title(this, W / 2, 150, 'Матикотик', 128, '#ff8a3d');
    this.tweens.add({ targets: t, scale: 1.05, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    txt(this, W / 2, 245, 'весёлая математика с котиком', 34, { color: '#ffffff', stroke: '#3a7bd5', strokeThickness: 8 });

    const cat = new Cat(this, W / 2 - 300, 610).setScale(1.5);
    cat.sit();
    this.time.addEvent({ delay: 2600, loop: true, callback: () => cat.hop(50) });
    this.time.delayedCall(400, () => void this.say(['t_title']));

    new Button(this, W / 2 + 60, 470, 'Играть!', () => this.go('Map'), { w: 360, h: 130, color: COLORS.green, size: 64 });

    // Звук и музыка
    const sound = new Button(this, W - 190, 60, '', () => {
      save.update((d) => (d.sound = !d.sound));
      setMuted(!save.data.sound);
      sound.setAlpha(save.data.sound ? 1 : 0.45);
    }, { w: 84, h: 76, color: COLORS.yellow, icon: 'speaker', iconScale: 0.8 });
    sound.setAlpha(save.data.sound ? 1 : 0.45);
    const mus = new Button(this, W - 90, 60, '', () => {
      save.update((d) => (d.music = !d.music));
      music.setEnabled(save.data.music);
      mus.setAlpha(save.data.music ? 1 : 0.45);
    }, { w: 84, h: 76, color: COLORS.pink, icon: 'ic_music', iconScale: 0.8 });
    mus.setAlpha(save.data.music ? 1 : 0.45);

    new Button(this, 70, H - 56, '', () => this.parentPanel(), { w: 84, h: 76, color: COLORS.purple, icon: 'ic_gear', iconScale: 0.8 });
    if (import.meta.env.DEV) {
      new Button(this, 270, H - 56, 'Студия записи', () => this.go('Studio'), { w: 300, h: 76, color: COLORS.red, size: 30 });
    }
    txt(this, W - 20, H - 18, 'F11 — во весь экран', 18, { color: '#ffffff' }).setOrigin(1, 1).setAlpha(0.8);
  }

  /** Настройки для взрослых: уровень заданий и сброс прогресса. */
  private parentPanel(): void {
    const layer = this.add.container(0, 0).setDepth(2000);
    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.5).setInteractive();
    layer.add(shade);
    const g = this.add.graphics();
    g.fillStyle(COLORS.panel, 1);
    g.fillRoundedRect(W / 2 - 460, 80, 920, 560, 36);
    layer.add(g);
    layer.add(txt(this, W / 2, 140, 'Для взрослых', 48));
    layer.add(txt(this, W / 2, 205, 'С какого уровня начинать задания? Дальше игра подстроится сама.', 26, { weight: '800', wrap: 820 }));

    const tierButtons: Button[] = [];
    ([1, 2, 3, 4, 5] as Tier[]).forEach((tier, i) => {
      const b = new Button(this, W / 2 - 340 + i * 170, 300, TIER_NAMES[tier], () => {
        save.setStartTier(tier);
        tierButtons.forEach((tb, j) => tb.setColor(j === i ? COLORS.green : COLORS.primary));
      }, { w: 160, h: 90, size: 24, color: save.data.startTier === tier ? COLORS.green : COLORS.primary });
      tierButtons.push(b);
      layer.add(b);
    });

    layer.add(txt(this, W / 2, 395, `Открыто этапов: ${save.data.unlocked} из 10   •   Рыбок: ${save.data.fish}`, 26, { weight: '800' }));

    let confirm = false;
    const reset = new Button(this, W / 2 - 190, 520, 'Сбросить прогресс', () => {
      if (!confirm) {
        confirm = true;
        reset.label?.setText('Точно сбросить?');
        reset.setColor(COLORS.red);
        return;
      }
      save.reset();
      layer.destroy();
      this.scene.restart();
    }, { w: 340, h: 90, size: 28, color: COLORS.orange });
    layer.add(reset);
    layer.add(new Button(this, W / 2 + 190, 520, 'Готово', () => layer.destroy(), { w: 300, h: 90, size: 34, color: COLORS.green }));
    layer.setAlpha(0);
    this.tweens.add({ targets: layer, alpha: 1, duration: 200 });
  }
}

