import Phaser from 'phaser';
import { unlockAudio } from '../audio/context';
import { voice } from '../audio/voice';
import { H, W } from '../config';
import { STAGES, type StageResult } from '../data/levels';
import { Hud } from '../ui/Hud';

/** Общие помощники для всех сцен: плавные переходы, голос, верхняя панель. */
export abstract class BaseScene extends Phaser.Scene {
  hud!: Hud;
  private leaving = false;

  protected initBase(opts: { hud?: boolean; home?: boolean; homeTo?: string } = {}): void {
    this.leaving = false;
    this.cameras.main.fadeIn(350, 255, 255, 255);
    this.input.on('pointerdown', () => unlockAudio());
    this.input.keyboard?.on('keydown', () => unlockAudio());
    if (opts.hud !== false) this.hud = new Hud(this, opts.home === false ? undefined : () => this.go(opts.homeTo ?? 'Map'));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => voice.stop());
  }

  /** Перейти в другую сцену с затуханием. */
  go(key: string, data?: object): void {
    if (this.leaving) return;
    this.leaving = true;
    voice.stop();
    this.cameras.main.fadeOut(300, 255, 255, 255);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(key, data));
  }

  say(parts: string[]): Promise<void> {
    return voice.say(parts);
  }

  /** Этап закончен — показать итоги. */
  finishStage(result: Omit<StageResult, 'fish'>): void {
    this.go('Result', { ...result, fish: this.hud?.gained ?? 0 });
  }

  stageName(index: number): string {
    return STAGES[index]?.name ?? '';
  }

  get cx(): number {
    return W / 2;
  }

  get cy(): number {
    return H / 2;
  }
}
