import Phaser from 'phaser';
import type { Task } from '../math/tasks';
import { NumberBlocks } from './NumberBlocks';
import { txt } from './text';

/** Картинка к заданию: предметы, столбики из кубиков, пример или числовой ряд. */
export class TaskVisual extends Phaser.GameObjects.Container {
  private items: Phaser.GameObjects.Image[] = [];
  private hintLabels: Phaser.GameObjects.Text[] = [];
  /** Для заданий на сравнение группы кликабельны: событие 'side' с 'left' или 'right'. */

  constructor(scene: Phaser.Scene, x: number, y: number, task: Task, w: number, h: number, itemKey = 'item_star') {
    super(scene, x, y);
    const v = task.visual;
    switch (v.kind) {
      case 'items':
        if (v.n <= 20 && !v.blocks) this.itemsGrid(v.n, 0, 0, w, h, itemKey);
        else this.add(new NumberBlocks(scene, 0, h / 2, v.n, { maxW: w, maxH: h, face: true }));
        break;
      case 'pair': {
        const half = w / 2 - 30;
        const useBlocks = v.blocks || task.tier >= 3 || Math.max(v.a, v.b) > 20;
        const showNums = task.tier >= 3;
        ([
          ['left', v.a, -w / 4],
          ['right', v.b, w / 4],
        ] as const).forEach(([side, n, cx]) => {
          const gh = showNums ? h - 60 : h;
          if (useBlocks) this.add(new NumberBlocks(scene, cx, h / 2 - (showNums ? 60 : 0), n, { maxW: half, maxH: gh, face: true, maxCube: 40 }));
          else this.itemsGrid(n, cx, showNums ? -30 : 0, half, gh, itemKey);
          if (showNums) this.add(txt(scene, cx, h / 2 - 26, String(n), 48, { stroke: '#ffffff' }));
          const zone = scene.add.zone(cx, 0, half + 40, h).setInteractive({ cursor: 'pointer' });
          zone.on('pointerdown', () => this.emit('side', side));
          this.add(zone);
        });
        const line = scene.add.graphics();
        line.lineStyle(4, 0xd8c8b0, 1);
        line.lineBetween(0, -h / 2 + 10, 0, h / 2 - 10);
        this.add(line);
        break;
      }
      case 'expr': {
        const { a, op, b } = v;
        const total = op === '+' ? a + b : a;
        if (total <= 10 || (task.tier <= 2 && total <= 20)) {
          if (op === '+') {
            const gw = (w - 80) * (a / (a + b));
            const gw2 = (w - 80) - gw;
            this.itemsGrid(a, -w / 2 + gw / 2, 0, Math.max(gw, 90), h, itemKey);
            this.add(txt(scene, -w / 2 + gw + 40, 0, '+', 72, { color: '#3a8dde', stroke: '#ffffff' }));
            this.itemsGrid(b, w / 2 - gw2 / 2, 0, Math.max(gw2, 90), h, itemKey);
          } else {
            this.itemsGrid(a, 0, 0, w, h, itemKey);
            // Последние b предметов «уплывают» и становятся бледными.
            this.items.slice(a - b).forEach((it, i) => {
              scene.tweens.add({
                targets: it,
                alpha: 0.25,
                y: it.y - 16,
                delay: 600 + i * 120,
                duration: 500,
              });
              const cross = txt(scene, it.x, it.y - 16, '✕', it.displayHeight * 0.9, { color: '#f06464' }).setAlpha(0);
              this.add(cross);
              scene.tweens.add({ targets: cross, alpha: 0.9, delay: 900 + i * 120, duration: 300 });
            });
          }
        } else if (task.tier <= 4 && a <= 100 && b <= 100) {
          const half = w / 2 - 50;
          this.add(new NumberBlocks(scene, -w / 4, h / 2, a, { maxW: half, maxH: h, maxCube: 30 }));
          this.add(txt(scene, 0, 0, op === '+' ? '+' : '−', 72, { color: '#3a8dde', stroke: '#ffffff' }));
          this.add(new NumberBlocks(scene, w / 4, h / 2, b, { maxW: half, maxH: h, maxCube: 30 }));
        }
        break;
      }
      case 'sequence': {
        const n = v.items.length;
        const cw = Math.min(150, (w - 20) / n - 14);
        v.items.forEach((val, i) => {
          const cx = -((n - 1) * (cw + 14)) / 2 + i * (cw + 14);
          const g = scene.add.graphics();
          g.fillStyle(val === null ? 0xffe28a : 0xffffff, 1);
          g.lineStyle(5, val === null ? 0xe0a800 : 0x8ec5ff, 1);
          g.fillRoundedRect(cx - cw / 2, -70, cw, 140, 20);
          g.strokeRoundedRect(cx - cw / 2, -70, cw, 140, 20);
          this.add(g);
          this.add(txt(scene, cx, 0, val === null ? '?' : String(val), cw > 110 ? 64 : 52, { color: val === null ? '#e07b00' : '#3b2f4a' }));
        });
        break;
      }
      case 'none':
        break;
    }
    scene.add.existing(this);
  }

  /** Предметы рядами по 5 (как «десяток»), при n > 10 — две группы по 10. */
  private itemsGrid(n: number, cx: number, cy: number, w: number, h: number, key: string): void {
    const groups = n > 10 ? [10, n - 10] : [n];
    const cols = Math.min(5, n);
    const rowsPerGroup = groups[0] > 5 ? 2 : 1;
    const totalRows = rowsPerGroup * groups.length;
    const gapGroup = groups.length > 1 ? 24 : 0;
    const size = Math.min(84, (w - 10) / cols, (h - gapGroup) / totalRows);
    const startY = cy - (totalRows * size + gapGroup) / 2 + size / 2;
    let row = 0;
    groups.forEach((count, gi) => {
      for (let i = 0; i < count; i++) {
        const r = Math.floor(i / 5);
        const c = i % 5;
        const inRow = Math.min(5, count - r * 5);
        const x = cx - ((inRow - 1) * size) / 2 + c * size;
        const y = startY + (row + r) * size + gi * gapGroup;
        const img = this.scene.add.image(x, y, key).setDisplaySize(size * 0.86, size * 0.86);
        img.setAngle(((i * 37) % 11) - 5);
        this.items.push(img);
        this.add(img);
      }
      row += Math.ceil(count / 5);
    });
  }

  /** Подсказка: подписать предметы номерами 1, 2, 3… */
  hint(): void {
    if (this.hintLabels.length || this.items.length === 0) return;
    this.items.forEach((it, i) => {
      if (it.alpha < 0.5) return;
      const t = txt(this.scene, it.x, it.y, String(i + 1), Math.max(22, it.displayHeight * 0.45), {
        color: '#ffffff',
        stroke: '#3a8dde',
        strokeThickness: 6,
      }).setAlpha(0);
      this.add(t);
      this.hintLabels.push(t);
      this.scene.tweens.add({ targets: t, alpha: 1, delay: i * 250, duration: 200 });
    });
  }
}
