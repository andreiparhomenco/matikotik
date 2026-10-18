import { chance, exprIds, exprText, isRound, numberIds, pick, rnd, rndStep, shuffle } from './numbers';

/**
 * Уровни сложности:
 *  1 — до 10
 *  2 — до 20
 *  3 — круглые десятки до 100 (30 + 20)
 *  4 — десятки и единицы до 100 без перехода через десяток (40 + 7, 56 − 6, 23 + 10)
 *  5 — до 200 десятками (120 + 30, 150 − 50, 140 + 7)
 */
export type Tier = 1 | 2 | 3 | 4 | 5;
export const MIN_TIER: Tier = 1;
export const MAX_TIER: Tier = 5;
export const MAX_NUMBER = 200;

export const TIER_NAMES: Record<Tier, string> = {
  1: 'до 10',
  2: 'до 20',
  3: 'десятки до 100',
  4: 'до 100',
  5: 'до 200',
};

export type Skill =
  | 'count'
  | 'compare'
  | 'add'
  | 'sub'
  | 'missing'
  | 'blocks'
  | 'diff'
  | 'build'
  | 'hide'
  | 'bowling'
  | 'elevator'
  | 'dragon';

export type Side = 'left' | 'right' | 'equal';
export type Answer = number | Side;
export type Op = '+' | '-';

export type Visual =
  | { kind: 'items'; n: number; blocks?: boolean }
  | { kind: 'pair'; a: number; b: number; blocks?: boolean }
  | { kind: 'expr'; a: number; op: Op; b: number }
  | { kind: 'sequence'; items: (number | null)[] }
  | { kind: 'none' };

export interface Task {
  skill: Skill;
  tier: Tier;
  /** Крупный текст на экране, например «3 + 2 = ?». */
  text: string;
  /** Кусочки озвучки (id фраз). */
  voice: string[];
  answer: Answer;
  options: Answer[];
  visual: Visual;
}

// ---------- варианты ответов ----------

function distractorDeltas(answer: number, tier: Tier): number[] {
  if (tier <= 2) return [1, -1, 2, -2, 3, -3];
  if (tier === 3) return answer % 10 === 0 ? [10, -10, 20, -20, 30, -30] : [1, -1, 10, -10];
  return [1, -1, 10, -10, 2, -2, 20, -20];
}

/**
 * Правильный ответ и count−1 правдоподобных неправильных, перемешанные.
 * Варианты не повторяются и не выходят за 0…max.
 */
export function makeOptions(answer: number, tier: Tier, count = 3, max = MAX_NUMBER): number[] {
  const wrong = new Set<number>();
  for (const d of shuffle(distractorDeltas(answer, tier))) {
    if (wrong.size >= count - 1) break;
    const v = answer + d;
    if (v >= 0 && v <= max && v !== answer) wrong.add(v);
  }
  // Запасной путь для крайних случаев (например, ответ 0 или 200).
  let step = 1;
  while (wrong.size < count - 1) {
    for (const v of [answer + step, answer - step]) {
      if (wrong.size < count - 1 && v >= 0 && v <= max && v !== answer) wrong.add(v);
    }
    step++;
  }
  return shuffle([answer, ...wrong]);
}

// ---------- числа по уровням ----------

/** Число для счёта или построения на данном уровне. */
export function numberForTier(tier: Tier): number {
  switch (tier) {
    case 1:
      return rnd(1, 10);
    case 2:
      return rnd(11, 20);
    case 3:
      return rndStep(10, 100, 10);
    case 4:
      return rnd(11, 99);
    case 5:
      return rnd(100, 200);
  }
}

/** Пара операндов для сложения или вычитания на данном уровне. */
export function operands(tier: Tier, op: Op): { a: number; b: number } {
  if (op === '+') {
    switch (tier) {
      case 1: {
        const a = rnd(1, 9);
        return { a, b: rnd(1, 10 - a) };
      }
      case 2: {
        const sum = rnd(11, 20);
        const a = rnd(Math.max(1, sum - 10), Math.min(sum - 1, 12));
        return { a, b: sum - a };
      }
      case 3: {
        const a = rndStep(10, 90, 10);
        return { a, b: rndStep(10, 100 - a, 10) };
      }
      case 4: {
        const kind = rnd(0, 2);
        if (kind === 0) return { a: rndStep(10, 90, 10), b: rnd(1, 9) }; // 40 + 7
        if (kind === 1) {
          const a = rnd(11, 89);
          if (a % 10 === 9) return { a: a - 1, b: 1 };
          return { a, b: rnd(1, 9 - (a % 10)) }; // 52 + 6, без перехода через десяток
        }
        const a = rnd(11, 79);
        return { a, b: rndStep(10, 99 - a, 10) }; // 23 + 10
      }
      case 5: {
        const kind = rnd(0, 2);
        if (kind === 0) {
          const a = rndStep(100, 190, 10);
          return { a, b: rndStep(10, 200 - a, 10) }; // 120 + 30
        }
        if (kind === 1) return { a: rndStep(100, 190, 10), b: rnd(1, 9) }; // 140 + 7
        return { a: 100, b: rnd(11, 99) }; // 100 + 47
      }
    }
  }
  switch (tier) {
    case 1: {
      const a = rnd(2, 10);
      return { a, b: rnd(1, a - 1) };
    }
    case 2: {
      const a = rnd(11, 20);
      return { a, b: rnd(1, Math.min(10, a - 1)) };
    }
    case 3: {
      const a = rndStep(20, 100, 10);
      return { a, b: rndStep(10, a - 10, 10) };
    }
    case 4: {
      const kind = rnd(0, 2);
      if (kind === 0) {
        const a = rnd(21, 99);
        return { a, b: a % 10 === 0 ? 10 : a % 10 }; // 47 − 7
      }
      if (kind === 1) {
        let a = rnd(21, 99);
        if (a % 10 === 0) a += 5;
        return { a, b: rnd(1, a % 10) }; // 56 − 4, без заёма
      }
      const a = rnd(31, 99);
      return { a, b: rndStep(10, a - 11, 10) }; // 63 − 20
    }
    case 5: {
      const kind = rnd(0, 2);
      if (kind === 0) {
        const a = rndStep(110, 200, 10);
        return { a, b: rndStep(10, a - 100, 10) }; // 150 − 50
      }
      if (kind === 1) {
        const a = rndStep(100, 190, 10) + rnd(1, 9);
        return { a, b: a % 10 }; // 147 − 7
      }
      return { a: rndStep(110, 200, 10), b: 100 }; // 180 − 100
    }
  }
}

export function calc(a: number, op: Op, b: number): number {
  return op === '+' ? a + b : a - b;
}

// ---------- задания ----------

export function countTask(tier: Tier): Task {
  const n = numberForTier(tier);
  return {
    skill: 'count',
    tier,
    text: 'Сколько?',
    voice: [tier <= 2 ? 'q_count' : 'q_count_blocks'],
    answer: n,
    options: makeOptions(n, tier),
    visual: { kind: 'items', n },
  };
}

/** Пара чисел для сравнения. */
function comparePair(tier: Tier): { a: number; b: number } {
  if (chance(0.2)) {
    const n = numberForTier(tier);
    return { a: n, b: n };
  }
  let a: number;
  let b: number;
  do {
    a = numberForTier(tier);
    // На уровнях 4–5 часто берём близкие числа: 47 и 43, 120 и 150.
    if (tier >= 4 && chance(0.5)) {
      b = tier === 4 ? Math.floor(a / 10) * 10 + rnd(0, 9) : Math.floor(a / 10) * 10 + rndStep(-30, 30, 10);
    } else {
      b = numberForTier(tier);
    }
  } while (a === b || b < 1 || b > MAX_NUMBER);
  return { a, b };
}

/** Где больше / меньше: ответ 'left', 'right' или 'equal'. */
export function compareTask(tier: Tier, columns = false): Task {
  const { a, b } = comparePair(tier);
  const askMore = chance(0.7);
  let answer: Side = 'equal';
  if (a !== b) answer = (a > b) === askMore ? 'left' : 'right';
  const voice = columns
    ? [askMore ? 'q_bigger_col' : 'q_smaller_col']
    : [askMore ? 'q_compare_more' : 'q_compare_less'];
  return {
    skill: 'compare',
    tier,
    text: askMore ? 'Где больше?' : 'Где меньше?',
    voice,
    answer,
    options: ['left', 'equal', 'right'],
    visual: { kind: 'pair', a, b, blocks: columns },
  };
}

export function arithmeticTask(tier: Tier, op: Op, optionCount = 3): Task {
  const { a, b } = operands(tier, op);
  const answer = calc(a, op, b);
  const story = op === '-' && tier === 1;
  return {
    skill: op === '+' ? 'add' : 'sub',
    tier,
    text: `${exprText(a, op, b)} = ?`,
    voice: story
      ? ['q_was', ...numberIds(a), 'q_swam', ...numberIds(b), 'q_left']
      : ['q_solve', ...exprIds(a, op, b)],
    answer,
    options: makeOptions(answer, tier, optionCount),
    visual: { kind: 'expr', a, op, b },
  };
}

export function missingTask(tier: Tier): Task {
  let step = 1;
  let start: number;
  if (tier === 1) start = rnd(0, 6);
  else if (tier === 2) start = rnd(7, 16);
  else if (tier === 3) {
    step = 10;
    start = rndStep(0, 60, 10);
  } else if (tier === 4) {
    if (chance(0.5)) {
      start = rnd(20, 95);
    } else {
      step = 10;
      start = rnd(1, 9) + rndStep(0, 50, 10);
    }
  } else if (chance(0.5)) {
    step = 10;
    start = rndStep(100, 160, 10);
  } else {
    start = rnd(100, 196);
  }
  const items: (number | null)[] = Array.from({ length: 5 }, (_, i) => start + i * step);
  const hole = rnd(1, 4);
  const answer = items[hole] as number;
  items[hole] = null;
  return {
    skill: 'missing',
    tier,
    text: items.map((v) => (v === null ? '?' : String(v))).join('  '),
    voice: ['q_missing'],
    answer,
    options: makeOptions(answer, step === 10 ? Math.max(3, tier) as Tier : Math.min(tier, 2) as Tier),
    visual: { kind: 'sequence', items },
  };
}

/** Сколько всего кубиков в столбиках (как в Numberblocks). */
export function blocksTask(tier: Tier): Task {
  const t = countTask(tier);
  return { ...t, skill: 'blocks', voice: ['q_count_blocks'], visual: { kind: 'items', n: t.answer as number, blocks: true } };
}

/** На сколько один столбик выше другого. */
export function diffTask(tier: Tier): Task {
  let a: number;
  let b: number;
  if (tier === 1) {
    a = rnd(2, 10);
    b = rnd(1, a - 1);
  } else if (tier === 2) {
    a = rnd(8, 20);
    b = rnd(Math.max(1, a - 9), a - 1);
  } else if (tier === 3) {
    a = rndStep(20, 100, 10);
    b = rndStep(10, a - 10, 10);
  } else if (tier === 4) {
    a = rnd(21, 99);
    b = chance(0.5) ? Math.floor(a / 10) * 10 + rnd(0, a % 10) : a - rndStep(10, Math.floor(a / 10) * 10 - 10, 10);
    if (b === a) b = a - 10;
  } else {
    a = rndStep(110, 200, 10);
    b = rndStep(Math.max(10, a - 90), a - 10, 10);
  }
  if (chance(0.5)) [a, b] = [b, a];
  const answer = Math.abs(a - b);
  return {
    skill: 'diff',
    tier,
    text: 'На сколько больше?',
    voice: ['q_diff'],
    answer,
    options: makeOptions(answer, tier),
    visual: { kind: 'pair', a, b, blocks: true },
  };
}

/** Построй число из кубиков и столбиков-десятков. */
export function buildTask(tier: Tier): Task {
  const n = numberForTier(tier);
  return {
    skill: 'build',
    tier,
    text: `Построй ${n}`,
    voice: ['q_build', ...numberIds(n)],
    answer: n,
    options: [],
    visual: { kind: 'none' },
  };
}

/** Прыжки по столбикам: пример, ответ — один из optionCount столбиков. */
export function jumpTask(tier: Tier, optionCount = 4): Task {
  const t = arithmeticTask(tier, chance(0.6) ? '+' : '-', optionCount);
  const v = t.visual as { a: number; op: Op; b: number };
  return { ...t, voice: ['q_jump', ...exprIds(v.a, v.op, v.b)] };
}

// ---------- прятки ----------

export function hideTask(tier: Tier, spots = 6): Task {
  type Clue = { id: string; base: number; answer: number; text: string; voice: string[] };
  const clues: (() => Clue | null)[] = [];
  const more = (id: string, delta: number, base: number): Clue => ({
    id,
    base,
    answer: base + delta,
    text: `на ${Math.abs(delta)} ${delta > 0 ? 'больше' : 'меньше'}, чем ${base}`,
    voice: [id, ...numberIds(base)],
  });
  const expr = (): Clue => {
    const op: Op = chance(0.6) ? '+' : '-';
    const { a, b } = operands(tier, op);
    const val = calc(a, op, b);
    return { id: 'h_expr', base: a, answer: val, text: `ответ ${exprText(a, op, b)}`, voice: ['h_expr', ...exprIds(a, op, b)] };
  };
  const between = (lo: number): Clue => ({
    id: 'h_between',
    base: lo,
    answer: lo + 1,
    text: `между ${lo} и ${lo + 2}`,
    voice: ['h_between', ...numberIds(lo), 'w_and', ...numberIds(lo + 2)],
  });

  if (tier === 1) {
    clues.push(() => more('h_more1', 1, rnd(1, 9)), () => more('h_less1', -1, rnd(2, 10)), expr);
  } else if (tier === 2) {
    clues.push(() => more('h_more1', 1, rnd(10, 19)), () => more('h_less1', -1, rnd(11, 20)), () => between(rnd(9, 18)), expr);
  } else if (tier === 3) {
    clues.push(() => more('h_more10', 10, rndStep(10, 90, 10)), () => more('h_less10', -10, rndStep(20, 100, 10)), expr);
  } else if (tier === 4) {
    clues.push(
      () => more('h_more10', 10, rnd(11, 89)),
      () => more('h_less10', -10, rnd(21, 99)),
      () => more('h_less1', -1, rndStep(30, 90, 10)),
      () => more('h_more1', 1, rndStep(20, 90, 10) - 1),
      expr,
    );
  } else {
    clues.push(
      () => more('h_more10', 10, rnd(100, 190)),
      () => more('h_less10', -10, rnd(110, 200)),
      () => more('h_more1', 1, rnd(100, 199)),
      () => between(rnd(100, 197)),
      expr,
    );
  }
  let clue: Clue | null = null;
  while (!clue) clue = pick(clues)();
  return {
    skill: 'hide',
    tier,
    text: `Я там, где число ${clue.text}`.replace('число ответ', 'ответ'),
    voice: clue.voice,
    answer: clue.answer,
    options: makeOptions(clue.answer, tier, spots),
    visual: { kind: 'none' },
  };
}

// ---------- лифт ----------

/** Шаг лифта вниз на текущем уровне. */
export function elevatorStep(tier: Tier, depth: number, maxDepth: number): number {
  const room = maxDepth - depth;
  let step: number;
  if (tier === 1) step = 10;
  else if (tier === 2) step = pick([10, 10, 20]);
  else step = rndStep(10, tier === 5 ? 80 : 50, 10);
  return Math.max(10, Math.min(step, Math.max(10, room)));
}

export function elevatorTask(tier: Tier, depth: number, step: number): Task {
  const answer = depth + step;
  return {
    skill: 'elevator',
    tier,
    text: `${depth} + ${step} = ?`,
    voice: ['e_at', ...numberIds(depth), 'e_down', ...numberIds(step), 'e_q'],
    answer,
    options: makeOptions(answer, Math.max(3, tier) as Tier, 3, 300),
    visual: { kind: 'none' },
  };
}

// ---------- дракон ----------

export interface DragonStone {
  text: string;
  value: number;
  round: boolean;
  a: number;
  op: Op;
  b: number;
}

/** Камешек с примером. Круглый ответ (10, 20…) дракону нравится — он растёт. */
export function dragonStone(tier: Tier, wantRound: boolean): DragonStone {
  let a = 0;
  let b = 0;
  let op: Op = '+';
  const make = () => {
    op = '+';
    switch (tier) {
      case 1:
        if (wantRound) {
          a = rnd(1, 9);
          b = 10 - a;
        } else {
          a = rnd(1, 8);
          b = rnd(1, 9 - a);
        }
        break;
      case 2:
        if (wantRound) {
          if (chance(0.5)) {
            a = rnd(1, 9);
            b = 10 - a;
          } else {
            a = rnd(11, 19);
            b = 20 - a;
          }
        } else {
          a = rnd(10, 18);
          b = rnd(1, 19 - a);
        }
        break;
      case 3:
        if (wantRound && chance(0.3)) {
          op = '-';
          a = rndStep(30, 90, 10);
          b = rndStep(10, a - 10, 10);
        } else {
          a = rndStep(10, 80, 10);
          b = wantRound ? rndStep(10, 90 - a, 10) : rnd(1, 9);
        }
        break;
      case 4: {
        // 47 + 3 = 50 — круглое; 47 + 2 = 49 — нет. Без перехода через десяток.
        a = rnd(11, 88);
        if (a % 10 === 0) a += 3;
        if (a % 10 === 9) a -= 1;
        const toTen = 10 - (a % 10);
        b = wantRound ? toTen : rnd(1, toTen - 1);
        break;
      }
      case 5:
        a = rndStep(100, 180, 10);
        if (wantRound) b = rndStep(10, 200 - a, 10);
        else b = rnd(1, 9);
        break;
    }
  };
  make();
  const value = calc(a, op, b);
  return { text: exprText(a, op, b), value, round: isRound(value), a, op, b };
}

// ---------- боулинг ----------

/** Вопрос после броска: сколько упало / сколько стоит / сколько очков. */
export function bowlingTask(tier: Tier, fallen: number, total: number, points: number | null): Task {
  let answer: number;
  let voice: string[];
  let text: string;
  if (points !== null) {
    answer = points;
    voice = ['b_points'];
    text = 'Сколько очков?';
  } else if (tier >= 2 && chance(0.6)) {
    answer = total - fallen;
    voice = ['b_standing'];
    text = 'Сколько кеглей стоят?';
  } else {
    answer = fallen;
    voice = ['b_knocked'];
    text = 'Сколько кеглей упало?';
  }
  return {
    skill: 'bowling',
    tier,
    text,
    voice,
    answer,
    options: makeOptions(answer, points !== null ? 3 : 1, 3, points !== null ? MAX_NUMBER : total),
    visual: { kind: 'none' },
  };
}
