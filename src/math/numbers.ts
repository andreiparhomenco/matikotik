import { PHRASES } from '../data/phrases';

/** Случайное целое от min до max включительно. */
export function rnd(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** Случайное число, кратное step, от min до max включительно. */
export function rndStep(min: number, max: number, step: number): number {
  return rnd(Math.ceil(min / step), Math.floor(max / step)) * step;
}

export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function chance(p: number): boolean {
  return Math.random() < p;
}

/** Круглое число — это десятки: 10, 20, 30… (ноль не считаем). */
export function isRound(n: number): boolean {
  return n > 0 && n % 10 === 0;
}

/** Кусочки озвучки для числа: 123 → ['n100', 'n20', 'n3']. Поддерживаются числа от −299 до 299. */
export function numberIds(n: number): string[] {
  if (n < 0) return ['w_minus', ...numberIds(-n)];
  if (n === 0) return ['n0'];
  const parts: string[] = [];
  let rest = n;
  if (rest >= 200) {
    parts.push('n200');
    rest -= 200;
  } else if (rest >= 100) {
    parts.push('n100');
    rest -= 100;
  }
  if (rest >= 20) {
    const tens = Math.floor(rest / 10) * 10;
    parts.push(`n${tens}`);
    rest -= tens;
  }
  if (rest > 0) parts.push(`n${rest}`);
  return parts;
}

/** Число словами: 123 → «сто двадцать три». */
export function numberWords(n: number): string {
  return numberIds(n)
    .map((id) => PHRASES[id])
    .join(' ');
}

/** Озвучка примера: 30 + 20 → ['n30', 'w_plus', 'n20']. */
export function exprIds(a: number, op: '+' | '-', b: number): string[] {
  return [...numberIds(a), op === '+' ? 'w_plus' : 'w_minus', ...numberIds(b)];
}

/** Текст примера для экрана: «30 + 20». */
export function exprText(a: number, op: '+' | '-', b: number): string {
  return `${a} ${op === '+' ? '+' : '−'} ${b}`;
}
