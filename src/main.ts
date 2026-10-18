import '@fontsource/nunito/cyrillic-800.css';
import '@fontsource/nunito/cyrillic-900.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import Phaser from 'phaser';
import { H, W } from './config';
import { BootScene } from './scenes/BootScene';
import { BowlingScene } from './scenes/BowlingScene';
import { ColumnJumpScene } from './scenes/ColumnJumpScene';
import { ColumnsScene } from './scenes/ColumnsScene';
import { DragonScene } from './scenes/DragonScene';
import { ElevatorScene } from './scenes/ElevatorScene';
import { HideSeekScene } from './scenes/HideSeekScene';
import { MapScene } from './scenes/MapScene';
import { ResultScene } from './scenes/ResultScene';
import { RunnerScene } from './scenes/RunnerScene';
import { StudioScene } from './scenes/StudioScene';
import { TitleScene } from './scenes/TitleScene';
import { WardrobeScene } from './scenes/WardrobeScene';
import { TaskPanel } from './ui/TaskPanel';
import { voice } from './audio/voice';

async function start(): Promise<void> {
  // Ждём шрифт, чтобы русские буквы сразу рисовались красиво.
  try {
    await Promise.all([document.fonts.load('900 40px Nunito', 'Матикотик'), document.fonts.load('800 40px Nunito', 'Матикотик')]);
  } catch {
    // без шрифта тоже можно играть
  }
  document.getElementById('loading')?.remove();

  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    width: W,
    height: H,
    backgroundColor: '#8fd3ff',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: 0 }, debug: false },
    },
    input: { activePointers: 2 },
    scene: [
      BootScene,
      TitleScene,
      MapScene,
      RunnerScene,
      ColumnsScene,
      ColumnJumpScene,
      HideSeekScene,
      BowlingScene,
      ElevatorScene,
      DragonScene,
      ResultScene,
      WardrobeScene,
      StudioScene,
    ],
  });

  // Помощник для автоматической проверки (tools/playtest.cjs).
  (window as unknown as { __matikotik: object }).__matikotik = {
    game,
    answer(correct = true) {
      if (TaskPanel.active) {
        TaskPanel.active.debugAnswer(correct);
        return true;
      }
      const scene = game.scene.getScenes(true)[0] as Phaser.Scene & { debugSolve?: (c: boolean) => void };
      scene?.debugSolve?.(correct);
      return Boolean(scene?.debugSolve);
    },
    scene() {
      return game.scene.getScenes(true).map((s) => s.scene.key);
    },
    /** Сказать фразу и вернуть, сколько миллисекунд она звучала. */
    async say(parts: string[]) {
      const t0 = performance.now();
      await voice.say(parts);
      return Math.round(performance.now() - t0);
    },
  };
}

void start();
