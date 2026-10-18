import Phaser from 'phaser';
import { CAT_FH, CAT_FW, CatFrame, HEAD_POS, catTextureKey, makeCatTexture } from '../art/cat';
import { HATS } from '../art/props';
import { save } from '../save/save';

/**
 * Матикотик: спрайт с анимацией и надетая шапочка из гардероба.
 * Точка привязки — лапки (низ по центру).
 */
export class Cat extends Phaser.GameObjects.Container {
  readonly sprite: Phaser.GameObjects.Sprite;
  private hat: Phaser.GameObjects.Image | null = null;
  private hatSlot: 'head' | 'eyes' = 'head';
  private key: string;

  constructor(scene: Phaser.Scene, x: number, y: number, opts: { color?: string; hat?: string | null } = {}) {
    super(scene, x, y);
    const color = opts.color ?? save.data.equipped.color;
    this.key = makeCatTexture(scene, color);
    this.sprite = scene.add.sprite(0, 0, this.key, CatFrame.sit).setOrigin(0.5, 1);
    this.add(this.sprite);
    const hatId = opts.hat === undefined ? save.data.equipped.hat : opts.hat;
    if (hatId) {
      const def = HATS.find((h) => h.id === hatId);
      if (def) {
        this.hatSlot = def.slot;
        this.hat = scene.add.image(0, 0, hatId).setOrigin(0.5, def.slot === 'head' ? 0.92 : 0.5).setScale(def.slot === 'head' ? 0.62 : 1);
        this.add(this.hat);
      }
    }
    this.sprite.on(Phaser.Animations.Events.ANIMATION_UPDATE, () => this.placeHat());
    this.placeHat();
    scene.add.existing(this);
  }

  private placeHat(): void {
    if (!this.hat) return;
    const f = Number(this.sprite.frame.name) || 0;
    const [hx, hy] = HEAD_POS[f] ?? HEAD_POS[0];
    const lx = hx - CAT_FW / 2;
    const ly = hy - CAT_FH;
    if (this.hatSlot === 'head') this.hat.setPosition(lx + 2, ly - 24);
    else this.hat.setPosition(lx + 7, ly - 2);
  }

  run(): this {
    this.sprite.play(`${this.key}_run`, true);
    return this;
  }

  pose(frame: number): this {
    this.sprite.stop();
    this.sprite.setFrame(frame);
    this.placeHat();
    return this;
  }

  sit(): this {
    return this.pose(CatFrame.sit);
  }

  happy(): this {
    return this.pose(CatFrame.happy);
  }

  jumpPose(): this {
    return this.pose(CatFrame.jump);
  }

  oops(): this {
    return this.pose(CatFrame.oops);
  }

  /** Смотреть влево (true) или вправо. */
  face(left: boolean): this {
    this.setScale(left ? -Math.abs(this.scaleY) : Math.abs(this.scaleY), this.scaleY);
    return this;
  }

  /** Весёлый подпрыжок на месте. */
  hop(height = 60): void {
    this.happy();
    this.scene.tweens.add({ targets: this, y: this.y - height, duration: 220, yoyo: true, ease: 'Quad.Out' });
  }

  get textureKey(): string {
    return this.key;
  }
}

export { catTextureKey };
