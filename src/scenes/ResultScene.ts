import { sfx } from '../audio/sfx';
import { COLORS, H, REST_AFTER_MIN, W } from '../config';
import { STAGES, type StageResult } from '../data/levels';
import { session } from '../data/wardrobe';
import { Cat } from '../game/Cat';
import { save } from '../save/save';
import { Button } from '../ui/Button';
import { fireworks } from '../ui/effects';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

/** Итоги этапа: звёзды, рыбки, открытие следующего места. */
export class ResultScene extends BaseScene {
  constructor() {
    super('Result');
  }

  create(r: StageResult): void {
    this.initBase({ hud: true });
    this.add.image(W / 2, H / 2, 'bg_title');
    const stage = STAGES[r.stage];
    const ratio = r.total > 0 ? r.firstTry / r.total : 1;
    const stars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
    const opened = save.completeStage(r.stage, stage.id, stars);
    if (stage.id === 'dragon') save.update((d) => (d.dragonDefeated = true));

    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.15);
    g.fillRoundedRect(W / 2 - 400, 110, 800, 520, 40);
    g.fillStyle(COLORS.panel, 1);
    g.fillRoundedRect(W / 2 - 400, 100, 800, 520, 40);

    title(this, W / 2, 170, stage.id === 'dragon' ? 'Победа!' : 'Уровень пройден!', 60, '#4cbf56');
    txt(this, W / 2, 235, stage.name, 34, { color: '#3a8dde' });

    for (let i = 0; i < 3; i++) {
      const s = this.add.image(W / 2 - 130 + i * 130, 330, 'star_empty').setScale(1.3);
      if (i < stars) {
        this.time.delayedCall(500 + i * 450, () => {
          s.setTexture('star').setScale(0.2);
          sfx.star();
          this.tweens.add({ targets: s, scale: 1.4, duration: 400, ease: 'Back.Out' });
        });
      }
    }

    this.add.image(W / 2 - 60, 440, 'item_fish').setScale(1.1);
    txt(this, W / 2 + 30, 440, `+${r.fish}`, 52, { color: '#ff9f43' });

    const cat = new Cat(this, 135, 660).setScale(1.1);
    cat.happy();
    this.time.addEvent({ delay: 1400, loop: true, callback: () => cat.hop(40) });

    this.time.delayedCall(300, () => {
      sfx.win();
      const parts = ['r_done'];
      if (opened && r.stage + 1 < STAGES.length) parts.push('r_new');
      void this.say(parts);
      if (stars === 3 || stage.id === 'dragon') fireworks(this, stage.id === 'dragon' ? 10 : 4, () => sfx.firework());
    });

    new Button(this, W / 2 - 150, 555, 'Ещё раз', () => this.go(stage.scene, { stage: r.stage }), { w: 240, h: 90, color: COLORS.orange, size: 34 });
    new Button(this, W / 2 + 150, 555, 'На карту', () => this.go('Map'), { w: 260, h: 90, color: COLORS.green, size: 34 });

    if (!session.restShown && Date.now() - session.start > REST_AFTER_MIN * 60_000) {
      session.restShown = true;
      this.time.delayedCall(2600, () => this.restOverlay());
    }
  }

  /** Котик устал и предлагает отдохнуть. */
  private restOverlay(): void {
    const layer = this.add.container(0, 0).setDepth(2000);
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x1a2a4a, 0.75).setInteractive());
    layer.add(title(this, W / 2, 200, 'Пора отдохнуть!', 64, '#8a6cf0'));
    layer.add(txt(this, W / 2, 290, 'Котик немного устал. Поиграем ещё потом!', 34, { color: '#ffffff' }));
    const cat = new Cat(this, W / 2, 520).setScale(1.3);
    cat.happy();
    layer.add(cat);
    layer.add(txt(this, W / 2 + 120, 390, 'z z z', 44, { color: '#ffffff' }));
    layer.add(new Button(this, W / 2, 630, 'Ещё чуть-чуть', () => layer.destroy(), { w: 320, h: 80, color: COLORS.primary, size: 32 }));
    void this.say(['f_rest']);
  }
}
