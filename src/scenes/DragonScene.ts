import Phaser from 'phaser';
import { DRAGON_FH, DRAGON_FW, DRAGON_MOUTH } from '../art/dragon';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { COLORS, H, W } from '../config';
import { STAGES } from '../data/levels';
import { Cat } from '../game/Cat';
import { chance, exprIds, rnd } from '../math/numbers';
import { dragonStone, type DragonStone } from '../math/tasks';
import { save } from '../save/save';
import { Button } from '../ui/Button';
import { burst, fireworks } from '../ui/effects';
import { title, txt } from '../ui/text';
import { BaseScene } from './BaseScene';

const FLOOR = 612;
const GRAVITY = 2600;
const JUMP_V = -1150;
const CAT_SPEED = 400;
const START_SIZE = 4;
const MAX_SIZE = 7;

interface Stone {
  data: DragonStone;
  obj: Phaser.GameObjects.Container;
}

interface FireWave {
  x: number;
  speed: number;
  emitter: Phaser.GameObjects.Particles.ParticleEmitter;
  glow: Phaser.GameObjects.Image;
}

/** Логово дракона: дракон любит круглые числа. Бросаем в него примеры с некруглым ответом — он уменьшается. */
export class DragonScene extends BaseScene {
  private stageIndex = 9;
  private cat!: Cat;
  private dragon!: Phaser.GameObjects.Sprite;
  private size = START_SIZE;
  private catVy = 0;
  private catY = FLOOR;
  private onGround = true;
  private move = 0;
  private holdLeft = false;
  private holdRight = false;
  private keys!: { left: Phaser.Input.Keyboard.Key; right: Phaser.Input.Keyboard.Key; a: Phaser.Input.Keyboard.Key; d: Phaser.Input.Keyboard.Key };
  private stones: Stone[] = [];
  private held: Stone | null = null;
  private waves: FireWave[] = [];
  private fireTimer = 0;
  private stoneTimer = 0;
  private invuln = 0;
  private active = false;
  private ended = false;
  private breathing = false;
  private throws = 0;
  private goodThrows = 0;
  private warnedFire = false;
  private sizeBar!: Phaser.GameObjects.Graphics;

  constructor() {
    super('Dragon');
  }

  create(data: { stage: number }): void {
    this.stageIndex = STAGES[data.stage]?.scene === 'Dragon' ? data.stage : 9;
    this.size = START_SIZE;
    this.catVy = 0;
    this.catY = FLOOR;
    this.onGround = true;
    this.stones = [];
    this.held = null;
    this.waves = [];
    this.fireTimer = 5;
    this.stoneTimer = 0;
    this.invuln = 0;
    this.active = false;
    this.ended = false;
    this.breathing = false;
    this.throws = 0;
    this.goodThrows = 0;
    this.warnedFire = false;
    this.holdLeft = false;
    this.holdRight = false;
    music.play('cave');

    this.add.image(W / 2, H / 2, 'bg_cave');
    this.dragon = this.add.sprite(1000, FLOOR + 8, 'dragon', 0).setOrigin(0.5, 1).setDepth(20);
    this.dragon.play('dragon_idle');
    this.applySize(false);

    this.cat = new Cat(this, 220, FLOOR).setScale(0.75).setDepth(30);
    this.cat.sit();

    this.initBase({});
    title(this, W / 2, 44, 'Логово дракона', 44, '#8a3a3a');
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(0x000000, 0.35);
    g.fillRoundedRect(W / 2 - 430, 80, 860, 64, 24);
    txt(this, W / 2, 112, 'Дракон любит круглые числа: 10, 20, 30…  Брось камешек с НЕкруглым ответом!', 24, {
      color: '#ffe28a',
      wrap: 840,
    }).setDepth(6);
    this.sizeBar = this.add.graphics().setDepth(40);
    txt(this, W - 300 - 70, 214, 'Дракон:', 22, { color: '#ffe28a' }).setDepth(41);
    this.drawSizeBar();

    // Управление
    const kb = this.input.keyboard!;
    this.keys = {
      left: kb.addKey('LEFT'),
      right: kb.addKey('RIGHT'),
      a: kb.addKey('A'),
      d: kb.addKey('D'),
    };
    kb.on('keydown-UP', () => this.jump());
    kb.on('keydown-SPACE', () => this.jump());
    kb.on('keydown-W', () => this.jump());
    kb.on('keydown-ENTER', () => this.throwStone());
    kb.on('keydown-F', () => this.throwStone());
    kb.on('keydown-DOWN', () => this.dropStone());
    this.dragon.setInteractive({ cursor: 'pointer' });
    this.dragon.on('pointerdown', () => this.throwStone());
    this.makeControls();

    void Promise.race([this.say(['d_intro']), new Promise((r) => setTimeout(r, 9000))]).then(() => {
      if (this.ended) return;
      this.active = true;
      void this.say(['d_pick']);
    });
    for (let i = 0; i < 3; i++) this.spawnStone();
  }

  private makeControls(): void {
    const hold = (b: Button, set: (on: boolean) => void) => {
      b.on('pointerdown', () => set(true));
      b.on('pointerup', () => set(false));
      b.on('pointerout', () => set(false));
    };
    const left = new Button(this, 80, 676, '', () => {}, { w: 110, h: 76, color: COLORS.primary, icon: 'ic_left', iconScale: 0.8 }).setDepth(800);
    const right = new Button(this, 205, 676, '', () => {}, { w: 110, h: 76, color: COLORS.primary, icon: 'ic_right', iconScale: 0.8 }).setDepth(800);
    hold(left, (on) => (this.holdLeft = on));
    hold(right, (on) => (this.holdRight = on));
    new Button(this, 350, 676, 'Прыжок', () => this.jump(), { w: 160, h: 76, color: COLORS.green, size: 28 }).setDepth(800);
    new Button(this, 1150, 676, 'Бросить!', () => this.throwStone(), { w: 200, h: 76, color: COLORS.orange, size: 30 }).setDepth(800);
    new Button(this, 960, 676, 'Положить', () => this.dropStone(), { w: 170, h: 76, color: COLORS.purple, size: 26 }).setDepth(800);
    txt(this, 640, 168, '← → бегать,  пробел — прыжок,  Enter — бросить,  ↓ — положить', 20, { color: '#ffffff' }).setDepth(800).setAlpha(0.75);
  }

  private dragonScale(): number {
    return 0.3 + this.size * 0.11;
  }

  private applySize(animate = true): void {
    const s = this.dragonScale();
    if (animate) this.tweens.add({ targets: this.dragon, scale: s, duration: 500, ease: 'Back.Out' });
    else this.dragon.setScale(s);
  }

  private drawSizeBar(): void {
    const g = this.sizeBar;
    g.clear();
    const x0 = W - 300;
    const y0 = 214;
    g.fillStyle(0x000000, 0.4);
    g.fillRoundedRect(x0 - 12, y0 - 16, 300, 32, 14);
    for (let i = 0; i < MAX_SIZE; i++) {
      g.fillStyle(i < this.size ? 0x6fcf6a : 0x444455, 1);
      g.fillRoundedRect(x0 + i * 40, y0 - 10, 34, 20, 8);
    }
  }

  // ---------- котик ----------

  private jump(): void {
    if (!this.onGround || this.ended) return;
    this.onGround = false;
    this.catVy = JUMP_V;
    sfx.jump();
    this.cat.jumpPose();
  }

  private spawnStone(): void {
    if (this.stones.length >= 3) return;
    const tier = save.tier('dragon');
    const good = chance(0.6);
    const data = dragonStone(tier, !good);
    const maxX = Math.max(260, this.dragon.x - this.dragon.displayWidth * 0.45 - 60);
    let x = rnd(90, maxX);
    for (let tries = 0; tries < 10 && this.stones.some((s) => Math.abs(s.obj.x - x) < 150); tries++) x = rnd(90, maxX);
    const c = this.add.container(x, FLOOR - 26).setDepth(25);
    c.add(this.add.image(0, 0, 'stone').setScale(0.75));
    c.add(txt(this, 0, 2, data.text, data.text.length > 7 ? 26 : 32, { color: '#3b2f4a' }));
    c.setScale(0);
    this.tweens.add({ targets: c, scale: 1, duration: 300, ease: 'Back.Out' });
    this.stones.push({ data, obj: c });
  }

  private pickStone(s: Stone): void {
    this.held = s;
    this.stones = this.stones.filter((x) => x !== s);
    sfx.pop();
    s.obj.setDepth(35);
    this.tweens.add({ targets: s.obj, scale: 1.25, duration: 200 });
    void this.say(exprIds(s.data.a, s.data.op, s.data.b));
  }

  private dropStone(): void {
    if (!this.held || this.ended) return;
    const s = this.held;
    this.held = null;
    s.obj.setScale(1).setDepth(25);
    s.obj.setPosition(Math.max(80, this.cat.x - 110), FLOOR - 26);
    this.stones.push(s);
    sfx.click();
  }

  private throwStone(): void {
    if (!this.held || this.ended || !this.active) return;
    const s = this.held;
    this.held = null;
    this.throws++;
    sfx.whoosh();
    this.cat.hop(30);
    const tx = this.dragon.x - this.dragon.displayWidth * 0.15;
    const ty = this.dragon.y - this.dragon.displayHeight * 0.45;
    const sx = s.obj.x;
    const sy = s.obj.y;
    const t = { v: 0 };
    this.tweens.add({
      targets: t,
      v: 1,
      duration: 550,
      onUpdate: () => {
        s.obj.x = sx + (tx - sx) * t.v;
        s.obj.y = sy + (ty - sy) * t.v - Math.sin(t.v * Math.PI) * 160;
        s.obj.angle = t.v * 360;
      },
      onComplete: () => this.hitDragon(s),
    });
  }

  private hitDragon(s: Stone): void {
    s.obj.destroy();
    sfx.hit();
    const { data } = s;
    const bubble = txt(this, this.dragon.x - 60, this.dragon.y - this.dragon.displayHeight - 30, `${data.text} = ${data.value}`, 46, {
      color: data.round ? '#e8433f' : '#4cbf56',
      stroke: '#ffffff',
      strokeThickness: 10,
    }).setDepth(60);
    this.tweens.add({ targets: bubble, y: bubble.y - 60, alpha: 0, delay: 1600, duration: 600, onComplete: () => bubble.destroy() });
    save.record('dragon', !data.round);
    if (data.round) {
      // Круглое число — дракону вкусно, он растёт.
      this.size = Math.min(MAX_SIZE, this.size + 1);
      this.dragon.stop().setFrame(4);
      sfx.grow();
      sfx.roar();
      void this.say(['d_grow']);
      this.time.delayedCall(900, () => !this.ended && this.dragon.play('dragon_idle'));
    } else {
      this.goodThrows++;
      this.size -= 1;
      this.dragon.stop().setFrame(5);
      sfx.shrink();
      burst(this, this.dragon.x, this.dragon.y - this.dragon.displayHeight / 2, 18);
      this.hud.addFish(2, this.dragon.x, this.dragon.y - 100);
      if (this.size <= 0) {
        this.win();
        return;
      }
      void this.say(['d_shrink']);
      this.time.delayedCall(700, () => !this.ended && this.dragon.play('dragon_idle'));
    }
    this.applySize();
    this.drawSizeBar();
  }

  /** Для автотестов: взять камешек нужного вида и бросить в дракона. */
  debugSolve(goodStone: boolean): void {
    if (!this.active || this.ended) return;
    if (this.held) this.dropStone();
    const data = dragonStone(save.tier('dragon'), !goodStone);
    const obj = this.add.container(this.cat.x, this.cat.y - 150).setDepth(35);
    obj.add(this.add.image(0, 0, 'stone').setScale(0.75));
    obj.add(txt(this, 0, 2, data.text, 30, { color: '#3b2f4a' }));
    this.held = { data, obj };
    this.throwStone();
  }

  // ---------- огонь ----------

  private breatheFire(): void {
    if (this.breathing || this.ended) return;
    this.breathing = true;
    this.dragon.stop().setFrame(2);
    sfx.warn();
    if (!this.warnedFire) {
      this.warnedFire = true;
      void this.say(['d_fire']);
    }
    this.tweens.add({ targets: this.dragon, x: this.dragon.x + 12, duration: 80, yoyo: true, repeat: 5 });
    this.time.delayedCall(1300, () => {
      if (this.ended) return;
      this.dragon.setFrame(3);
      sfx.fire();
      const s = this.dragonScale();
      const mouthX = this.dragon.x + (DRAGON_MOUTH[0] - DRAGON_FW / 2) * s;
      const mouthY = this.dragon.y - (DRAGON_FH - DRAGON_MOUTH[1]) * s;
      // Струя из пасти к полу
      const jet = this.add.particles(mouthX, mouthY, 'flame', {
        angle: { min: 150, max: 170 },
        speed: { min: 380, max: 520 },
        gravityY: 600,
        lifespan: 600,
        scale: { start: 0.9 * s + 0.3, end: 0.2 },
        alpha: { start: 1, end: 0 },
        blendMode: 'ADD',
        frequency: 12,
      }).setDepth(28);
      this.time.delayedCall(500, () => jet.stop());
      this.time.delayedCall(1200, () => jet.destroy());
      // Огненная волна по полу — через неё надо перепрыгнуть
      this.time.delayedCall(250, () => {
        if (this.ended) return;
        const startX = mouthX - 80;
        const emitter = this.add.particles(startX, FLOOR - 20, 'flame', {
          speedY: { min: -220, max: -80 },
          speedX: { min: -40, max: 40 },
          lifespan: 450,
          scale: { start: 1.1, end: 0.2 },
          alpha: { start: 1, end: 0 },
          blendMode: 'ADD',
          frequency: 16,
        }).setDepth(29);
        const glow = this.add.image(startX, FLOOR - 30, 'flame').setScale(1.6).setDepth(28).setBlendMode('ADD');
        this.waves.push({ x: startX, speed: 380 + this.size * 25, emitter, glow });
      });
      this.time.delayedCall(800, () => {
        this.breathing = false;
        if (!this.ended) this.dragon.play('dragon_idle');
      });
    });
  }

  private burnCat(): void {
    if (this.invuln > 0) return;
    this.invuln = 1.6;
    sfx.bump();
    this.cat.oops();
    this.cat.sprite.setTint(0x555555);
    this.time.delayedCall(1400, () => this.cat.sprite.clearTint());
    if (this.onGround) {
      this.onGround = false;
      this.catVy = -700;
    }
    this.tweens.add({ targets: this.cat, x: Math.max(70, this.cat.x - 160), duration: 400 });
    if (save.data.fish > 0) this.hud.addFish(-1);
    const smoke = this.add.particles(this.cat.x, this.cat.y - 60, 'smoke', {
      speed: { min: 30, max: 90 },
      lifespan: 900,
      scale: { start: 0.6, end: 1.4 },
      alpha: { start: 0.7, end: 0 },
      emitting: false,
    }).setDepth(40);
    smoke.explode(12);
    this.time.delayedCall(1000, () => smoke.destroy());
  }

  // ---------- победа ----------

  private win(): void {
    this.ended = true;
    this.active = false;
    for (const w of this.waves) {
      w.emitter.destroy();
      w.glow.destroy();
    }
    this.waves = [];
    this.drawSizeBar();
    sfx.pop();
    const poof = this.add.particles(this.dragon.x, this.dragon.y - 80, 'smoke', {
      speed: { min: 80, max: 260 },
      lifespan: 1200,
      scale: { start: 1, end: 2.5 },
      alpha: { start: 0.9, end: 0 },
      emitting: false,
    }).setDepth(50);
    poof.explode(40);
    this.tweens.add({ targets: this.dragon, scale: 0, angle: 360, duration: 700, ease: 'Back.In' });
    this.cat.happy();
    void this.say(['d_win']);
    fireworks(this, 10, () => sfx.firework());
    this.time.addEvent({ delay: 900, repeat: 3, callback: () => this.cat.hop(70) });
    this.time.delayedCall(4500, () =>
      this.finishStage({ stage: this.stageIndex, correct: this.goodThrows, firstTry: this.goodThrows, total: Math.max(this.throws, 1) }),
    );
  }

  update(_t: number, dms: number): void {
    const dt = Math.min(dms, 50) / 1000;
    if (this.ended) {
      this.cat.y = this.catY;
      return;
    }

    // Движение котика
    const left = this.keys.left.isDown || this.keys.a.isDown || this.holdLeft;
    const right = this.keys.right.isDown || this.keys.d.isDown || this.holdRight;
    this.move = (right ? 1 : 0) - (left ? 1 : 0);
    const maxX = this.dragon.x - this.dragon.displayWidth * 0.3;
    this.cat.x = Phaser.Math.Clamp(this.cat.x + this.move * CAT_SPEED * dt, 60, Math.max(120, maxX));
    if (!this.onGround) {
      this.catVy += GRAVITY * dt;
      this.catY += this.catVy * dt;
      if (this.catY >= FLOOR) {
        this.catY = FLOOR;
        this.catVy = 0;
        this.onGround = true;
        sfx.land();
      }
    }
    this.cat.y = this.catY;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.onGround && this.invuln <= 0.2) {
      if (this.move !== 0) {
        this.cat.face(this.move < 0);
        if (!this.cat.sprite.anims.isPlaying) this.cat.run();
      } else if (this.cat.sprite.anims.isPlaying) {
        this.cat.sit();
      }
    }
    if (this.move !== 0 && !this.onGround) this.cat.face(this.move < 0);

    // Камешек в лапах
    if (this.held) this.held.obj.setPosition(this.cat.x, this.cat.y - 150);
    else {
      const s = this.stones.find((st) => Math.abs(st.obj.x - this.cat.x) < 60 && this.catY > FLOOR - 80);
      if (s && this.active) this.pickStone(s);
    }

    if (!this.active) return;

    // Дракон гоняется за котиком (но держится справа)
    const targetX = Phaser.Math.Clamp(this.cat.x + 420, 760, 1130);
    const dx = targetX - this.dragon.x;
    if (!this.breathing) this.dragon.x += Math.sign(dx) * Math.min(Math.abs(dx), (40 + this.size * 8) * dt);
    if (Math.abs(this.cat.x - (this.dragon.x - this.dragon.displayWidth * 0.3)) < 30 && this.catY > FLOOR - 120) this.burnCat();

    // Огонь
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.fireTimer = 4 + Math.random() * 2.5 - this.size * 0.15;
      this.breatheFire();
    }
    for (const w of this.waves) {
      w.x -= w.speed * dt;
      w.emitter.setPosition(w.x, FLOOR - 20);
      w.glow.setPosition(w.x, FLOOR - 30);
      if (Math.abs(w.x - this.cat.x) < 40 && this.catY > FLOOR - 70) this.burnCat();
    }
    this.waves = this.waves.filter((w) => {
      if (w.x < -80) {
        w.emitter.destroy();
        w.glow.destroy();
        return false;
      }
      return true;
    });

    // Новые камешки
    this.stoneTimer -= dt;
    if (this.stoneTimer <= 0 && this.stones.length + (this.held ? 1 : 0) < 3) {
      this.stoneTimer = 1.5;
      this.spawnStone();
    }
  }
}
