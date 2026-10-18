import { MAX_TIER, MIN_TIER, type Tier } from './tasks';

export interface SkillState {
  tier: Tier;
  /** Сколько раз подряд ответила правильно с первой попытки. */
  streak: number;
  /** Сколько раз подряд понадобилось больше одной попытки. */
  misses: number;
}

export const STREAK_TO_LEVEL_UP = 3;
export const MISSES_TO_LEVEL_DOWN = 2;

export function newSkill(tier: Tier): SkillState {
  return { tier, streak: 0, misses: 0 };
}

/**
 * Подстройка сложности: 3 правильных ответа подряд с первой попытки — задания чуть сложнее,
 * 2 задания подряд с ошибками — чуть проще. Уровень не опускается ниже minTier.
 */
export function recordResult(state: SkillState, firstTry: boolean, minTier: Tier = MIN_TIER): SkillState {
  if (firstTry) {
    const streak = state.streak + 1;
    if (streak >= STREAK_TO_LEVEL_UP && state.tier < MAX_TIER) {
      return { tier: (state.tier + 1) as Tier, streak: 0, misses: 0 };
    }
    return { tier: state.tier, streak, misses: 0 };
  }
  const misses = state.misses + 1;
  if (misses >= MISSES_TO_LEVEL_DOWN && state.tier > minTier) {
    return { tier: (state.tier - 1) as Tier, streak: 0, misses: 0 };
  }
  return { tier: state.tier, streak: 0, misses };
}
