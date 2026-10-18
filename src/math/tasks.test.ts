import { describe, expect, it } from 'vitest';
import { recordResult, newSkill } from './adaptive';
import { exprIds, isRound, numberIds, numberWords } from './numbers';
import {
  arithmeticTask,
  blocksTask,
  bowlingTask,
  buildTask,
  calc,
  compareTask,
  countTask,
  diffTask,
  dragonStone,
  elevatorStep,
  elevatorTask,
  hideTask,
  jumpTask,
  makeOptions,
  missingTask,
  operands,
  type Task,
  type Tier,
} from './tasks';
import { ALL_PHRASE_IDS, PHRASES } from '../data/phrases';

const TIERS: Tier[] = [1, 2, 3, 4, 5];
const RUNS = 400;

function checkOptions(t: Task) {
  expect(t.options).toContain(t.answer);
  expect(new Set(t.options).size).toBe(t.options.length);
  for (const o of t.options) {
    if (typeof o === 'number') {
      expect(o).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(o)).toBe(true);
    }
  }
}

function checkVoice(t: Task) {
  for (const id of t.voice) expect(PHRASES[id], `нет фразы ${id}`).toBeDefined();
}

describe('числа словами', () => {
  it('собирает числительные', () => {
    expect(numberWords(0)).toBe('ноль');
    expect(numberWords(7)).toBe('семь');
    expect(numberWords(10)).toBe('десять');
    expect(numberWords(15)).toBe('пятнадцать');
    expect(numberWords(40)).toBe('сорок');
    expect(numberWords(47)).toBe('сорок семь');
    expect(numberWords(100)).toBe('сто');
    expect(numberWords(123)).toBe('сто двадцать три');
    expect(numberWords(110)).toBe('сто десять');
    expect(numberWords(119)).toBe('сто девятнадцать');
    expect(numberWords(200)).toBe('двести');
  });

  it('для каждого числа 0…200 есть все кусочки озвучки', () => {
    for (let n = 0; n <= 200; n++) {
      for (const id of numberIds(n)) expect(PHRASES[id], `${n}: ${id}`).toBeDefined();
    }
  });

  it('озвучивает примеры', () => {
    expect(exprIds(30, '+', 20)).toEqual(['n30', 'w_plus', 'n20']);
    expect(exprIds(56, '-', 6)).toEqual(['n50', 'n6', 'w_minus', 'n6']);
  });

  it('круглые числа', () => {
    expect(isRound(10)).toBe(true);
    expect(isRound(120)).toBe(true);
    expect(isRound(0)).toBe(false);
    expect(isRound(25)).toBe(false);
  });

  it('id фраз уникальны и записываемы', () => {
    expect(new Set(ALL_PHRASE_IDS).size).toBe(ALL_PHRASE_IDS.length);
    for (const id of ALL_PHRASE_IDS) expect(id).toMatch(/^[a-z0-9_]+$/);
  });
});

describe('варианты ответов', () => {
  it('всегда содержат ответ и не повторяются', () => {
    for (const tier of TIERS) {
      for (const answer of [0, 1, 9, 10, 20, 99, 100, 199, 200]) {
        for (const count of [3, 4, 6]) {
          const opts = makeOptions(answer, tier, count);
          expect(opts).toHaveLength(count);
          expect(opts).toContain(answer);
          expect(new Set(opts).size).toBe(count);
          for (const o of opts) expect(o).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
});

describe('сложение и вычитание по уровням', () => {
  it('операнды не выходят за рамки уровня', () => {
    for (let i = 0; i < RUNS * 3; i++) {
      for (const tier of TIERS) {
        for (const op of ['+', '-'] as const) {
          const { a, b } = operands(tier, op);
          const r = calc(a, op, b);
          expect(a).toBeGreaterThan(0);
          expect(b).toBeGreaterThan(0);
          expect(r).toBeGreaterThanOrEqual(op === '-' ? 1 : 2);
          const limit = { 1: 10, 2: 20, 3: 100, 4: 99, 5: 200 }[tier];
          expect(Math.max(a, r)).toBeLessThanOrEqual(limit);
          if (tier === 2 && op === '+') expect(r).toBeGreaterThan(10);
          if (tier === 3) {
            expect(a % 10).toBe(0);
            expect(b % 10).toBe(0);
          }
          if (tier === 4) {
            // Без перехода через десяток: единицы складываются/вычитаются без переноса.
            if (op === '+') expect((a % 10) + (b % 10)).toBeLessThanOrEqual(9);
            else expect(a % 10).toBeGreaterThanOrEqual(b % 10);
          }
          if (tier === 5) {
            if (op === '+') expect((a % 10) + (b % 10)).toBeLessThanOrEqual(9);
            else expect(a % 10).toBeGreaterThanOrEqual(b % 10);
          }
        }
      }
    }
  });

  it('задания с правильным ответом', () => {
    for (let i = 0; i < RUNS; i++) {
      for (const tier of TIERS) {
        for (const op of ['+', '-'] as const) {
          const t = arithmeticTask(tier, op);
          const v = t.visual as { a: number; b: number; op: '+' | '-' };
          expect(t.answer).toBe(calc(v.a, v.op, v.b));
          checkOptions(t);
          checkVoice(t);
        }
        const j = jumpTask(tier);
        expect(j.options).toHaveLength(4);
        checkOptions(j);
        checkVoice(j);
      }
    }
  });
});

describe('остальные задания', () => {
  it('счёт, кубики, построение', () => {
    for (let i = 0; i < RUNS; i++) {
      for (const tier of TIERS) {
        for (const t of [countTask(tier), blocksTask(tier)]) {
          const n = (t.visual as { n: number }).n;
          expect(t.answer).toBe(n);
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(200);
          checkOptions(t);
          checkVoice(t);
        }
        const b = buildTask(tier);
        expect(b.answer).toBeGreaterThanOrEqual(1);
        checkVoice(b);
      }
    }
  });

  it('сравнение', () => {
    for (let i = 0; i < RUNS; i++) {
      for (const tier of TIERS) {
        const t = compareTask(tier, i % 2 === 0);
        const { a, b } = t.visual as { a: number; b: number };
        const more = t.voice[0] === 'q_compare_more' || t.voice[0] === 'q_bigger_col';
        const expected = a === b ? 'equal' : (a > b) === more ? 'left' : 'right';
        expect(t.answer).toBe(expected);
        expect(Math.max(a, b)).toBeLessThanOrEqual(200);
        expect(Math.min(a, b)).toBeGreaterThanOrEqual(1);
        checkVoice(t);
      }
    }
  });

  it('разница столбиков', () => {
    for (let i = 0; i < RUNS; i++) {
      for (const tier of TIERS) {
        const t = diffTask(tier);
        const { a, b } = t.visual as { a: number; b: number };
        expect(a).not.toBe(b);
        expect(Math.min(a, b)).toBeGreaterThanOrEqual(1);
        expect(t.answer).toBe(Math.abs(a - b));
        checkOptions(t);
      }
    }
  });

  it('пропущенное число', () => {
    for (let i = 0; i < RUNS; i++) {
      for (const tier of TIERS) {
        const t = missingTask(tier);
        const items = (t.visual as { items: (number | null)[] }).items;
        const hole = items.indexOf(null);
        expect(hole).toBeGreaterThan(0);
        const s = hole === 1 ? (items[2]! - items[0]!) / 2 : items[1]! - items[0]!;
        expect(t.answer).toBe(items[0]! + s * hole);
        expect(Math.max(...items.filter((x): x is number => x !== null), t.answer as number)).toBeLessThanOrEqual(200);
        checkOptions(t);
      }
    }
  });

  it('прятки', () => {
    for (let i = 0; i < RUNS; i++) {
      for (const tier of TIERS) {
        const t = hideTask(tier);
        expect(t.options).toHaveLength(6);
        expect(t.answer as number).toBeLessThanOrEqual(200);
        checkOptions(t);
        checkVoice(t);
      }
    }
  });

  it('лифт', () => {
    for (const tier of TIERS) {
      let depth = 0;
      for (let r = 0; r < 5; r++) {
        const step = elevatorStep(tier, depth, tier >= 5 ? 200 : 100);
        expect(step % 10).toBe(0);
        const t = elevatorTask(tier, depth, step);
        expect(t.answer).toBe(depth + step);
        checkOptions(t);
        checkVoice(t);
        depth += step;
      }
    }
  });

  it('камешки дракона', () => {
    for (let i = 0; i < RUNS; i++) {
      for (const tier of TIERS) {
        for (const want of [true, false]) {
          const s = dragonStone(tier, want);
          expect(s.round).toBe(want);
          expect(s.value).toBe(calc(s.a, s.op, s.b));
          expect(s.value).toBeGreaterThan(0);
          expect(s.value).toBeLessThanOrEqual(200);
          expect(s.b).toBeGreaterThan(0);
        }
      }
    }
  });

  it('боулинг', () => {
    for (let fallen = 0; fallen <= 10; fallen++) {
      for (const tier of TIERS) {
        const t = bowlingTask(tier, fallen, 10, null);
        expect([fallen, 10 - fallen]).toContain(t.answer);
        checkOptions(t);
        for (const o of t.options) expect(o as number).toBeLessThanOrEqual(10);
      }
    }
    const p = bowlingTask(3, 3, 10, 60);
    expect(p.answer).toBe(60);
    checkOptions(p);
  });
});

describe('подстройка сложности', () => {
  it('3 верных подряд — уровень выше, 2 ошибки — ниже', () => {
    let s = newSkill(2);
    s = recordResult(s, true);
    s = recordResult(s, true);
    expect(s.tier).toBe(2);
    s = recordResult(s, true);
    expect(s.tier).toBe(3);
    s = recordResult(s, false);
    expect(s.tier).toBe(3);
    s = recordResult(s, false);
    expect(s.tier).toBe(2);
  });

  it('не выходит за пределы 1…5', () => {
    let s = newSkill(5);
    for (let i = 0; i < 10; i++) s = recordResult(s, true);
    expect(s.tier).toBe(5);
    s = newSkill(1);
    for (let i = 0; i < 10; i++) s = recordResult(s, false);
    expect(s.tier).toBe(1);
  });
});
