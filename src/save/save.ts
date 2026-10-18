import { newSkill, recordResult, type SkillState } from '../math/adaptive';
import type { Skill, Tier } from '../math/tasks';

const KEY = 'matikotik.save.v1';

export interface SaveData {
  version: 1;
  fish: number;
  /** Сколько этапов открыто (1 — открыт только первый). */
  unlocked: number;
  /** Звёзды за этап: id этапа → 0…3. */
  stars: Record<string, number>;
  skills: Partial<Record<Skill, SkillState>>;
  /** С какого уровня начинаются задания (выбирает взрослый). */
  startTier: Tier;
  owned: string[];
  equipped: { hat: string | null; color: string };
  sound: boolean;
  music: boolean;
  dragonDefeated: boolean;
}

function defaults(): SaveData {
  return {
    version: 1,
    fish: 0,
    unlocked: 1,
    stars: {},
    skills: {},
    startTier: 1,
    owned: ['color_ginger'],
    equipped: { hat: null, color: 'color_ginger' },
    sound: true,
    music: true,
    dragonDefeated: false,
  };
}

let data: SaveData = load();

function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaults(), ...JSON.parse(raw) };
  } catch {
    // Повреждённое сохранение — начинаем заново.
  }
  return defaults();
}

export function persist(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Нет доступа к хранилищу — играем без сохранения.
  }
}

export const save = {
  get data(): SaveData {
    return data;
  },

  tier(skill: Skill): Tier {
    return data.skills[skill]?.tier ?? data.startTier;
  },

  record(skill: Skill, firstTry: boolean): void {
    const state = data.skills[skill] ?? newSkill(data.startTier);
    data.skills[skill] = recordResult(state, firstTry);
    persist();
  },

  addFish(n: number): void {
    data.fish = Math.max(0, data.fish + n);
    persist();
  },

  completeStage(index: number, id: string, stars: number): boolean {
    data.stars[id] = Math.max(data.stars[id] ?? 0, stars);
    const opened = index + 2 > data.unlocked;
    if (opened) data.unlocked = index + 2;
    persist();
    return opened;
  },

  setStartTier(tier: Tier): void {
    data.startTier = tier;
    data.skills = {};
    persist();
  },

  reset(): void {
    data = defaults();
    persist();
  },

  update(fn: (d: SaveData) => void): void {
    fn(data);
    persist();
  },
};
