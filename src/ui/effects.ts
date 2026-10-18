import Phaser from 'phaser';

const CONFETTI = [0xff6fa3, 0xffd23f, 0x5cc25b, 0x38b6e8, 0x8a6cf0, 0xff9f43];

/** Конфетти и звёздочки из точки. */
export function burst(scene: Phaser.Scene, x: number, y: number, count = 28): void {
  const em = scene.add.particles(x, y, 'confetti', {
    speed: { min: 200, max: 520 },
    angle: { min: 200, max: 340 },
    gravityY: 900,
    lifespan: 1300,
    rotate: { start: 0, end: 540 },
    scale: { min: 0.8, max: 1.4 },
    tint: CONFETTI,
    emitting: false,
  });
  em.setDepth(1000);
  em.explode(count);
  const stars = scene.add.particles(x, y, 'item_star', {
    speed: { min: 120, max: 300 },
    lifespan: 900,
    scale: { start: 0.5, end: 0 },
    alpha: { start: 1, end: 0 },
    emitting: false,
  });
  stars.setDepth(1000);
  stars.explode(8);
  scene.time.delayedCall(1600, () => {
    em.destroy();
    stars.destroy();
  });
}

/** Салют из нескольких вспышек. */
export function fireworks(scene: Phaser.Scene, count = 6, onEach?: () => void): void {
  for (let i = 0; i < count; i++) {
    scene.time.delayedCall(i * 380, () => {
      const x = 200 + Math.random() * 880;
      const y = 120 + Math.random() * 260;
      onEach?.();
      const em = scene.add.particles(x, y, 'spark', {
        speed: { min: 120, max: 360 },
        lifespan: 1100,
        gravityY: 200,
        scale: { start: 1.2, end: 0 },
        tint: CONFETTI[i % CONFETTI.length],
        blendMode: 'ADD',
        emitting: false,
      });
      em.setDepth(1000);
      em.explode(50);
      scene.time.delayedCall(1300, () => em.destroy());
    });
  }
}

/** Летит рыбка из точки к счётчику рыбок. */
export function flyFish(scene: Phaser.Scene, fromX: number, fromY: number, toX: number, toY: number, onArrive: () => void): void {
  const f = scene.add.image(fromX, fromY, 'item_fish').setDepth(1100).setScale(0.8);
  scene.tweens.add({
    targets: f,
    x: toX,
    y: toY,
    scale: 0.5,
    duration: 650,
    ease: 'Cubic.In',
    onComplete: () => {
      f.destroy();
      onArrive();
    },
  });
}
