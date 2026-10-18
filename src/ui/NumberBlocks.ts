import Phaser from 'phaser';
import { onesCubeKey } from '../art/blocks';

export interface BlocksOpts {
  maxW: number;
  maxH: number;
  maxCube?: number;
  face?: boolean;
}

/**
 * Число из кубиков, как в Numberblocks: сотни — квадраты 10×10, десятки — бело-красные
 * столбики по 10 кубиков, единицы — цветной столбик. Точка привязки — низ по центру.
 */
export class NumberBlocks extends Phaser.GameObjects.Container {
  readonly n: number;
  readonly cube: number;
  readonly blockW: number;
  readonly blockH: number;

  constructor(scene: Phaser.Scene, x: number, y: number, n: number, opts: BlocksOpts) {
    super(scene, x, y);
    this.n = n;
    const hundreds = Math.floor(n / 100);
    const tens = Math.floor((n % 100) / 10);
    const ones = n % 10;
    const single = n <= 10;
    const gapU = 0.35;

    // Ширина и высота в кубиках
    let wu = 0;
    if (single) wu = 1;
    else {
      wu += hundreds * (10 + gapU) + tens * (1 + gapU) + (ones > 0 ? 1 : 0);
      if (ones === 0) wu -= gapU;
    }
    const hu = single ? Math.max(1, n) : 10;
    const s = Math.floor(Math.min(opts.maxCube ?? 56, opts.maxW / Math.max(wu, 1), opts.maxH / hu));
    this.cube = s;
    this.blockW = wu * s;
    this.blockH = hu * s;

    let cx = -this.blockW / 2;
    const addColumn = (count: number, key: (i: number) => string) => {
      for (let i = 0; i < count; i++) {
        const img = scene.add.image(cx + s / 2, -s / 2 - i * s, key(i)).setDisplaySize(s, s);
        this.add(img);
      }
      if (opts.face && count > 0) {
        this.add(scene.add.image(cx + s / 2, -s / 2 - (count - 1) * s, 'block_face').setDisplaySize(s, s));
      }
      cx += s * (1 + gapU);
    };

    if (single) {
      addColumn(n, (i) => (n === 10 ? 'cube_10' : onesCubeKey(n, i)));
    } else {
      for (let h = 0; h < hundreds; h++) {
        const img = scene.add.image(cx + (10 * s) / 2, -(10 * s) / 2, 'hundred').setDisplaySize(10 * s, 10 * s);
        this.add(img);
        if (opts.face) this.add(scene.add.image(cx + 5 * s, -9.2 * s, 'block_face').setDisplaySize(s * 3, s * 3));
        cx += s * (10 + gapU);
      }
      for (let t = 0; t < tens; t++) addColumn(10, () => 'cube_10');
      if (ones > 0) addColumn(ones, (i) => onesCubeKey(ones, i));
    }
    scene.add.existing(this);
  }
}
