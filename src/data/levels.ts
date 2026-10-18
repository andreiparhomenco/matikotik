import type { RunnerTheme } from '../art/backgrounds';

export type StageScene = 'Runner' | 'Columns' | 'ColumnJump' | 'HideSeek' | 'Bowling' | 'Elevator' | 'Dragon';

export interface StageDef {
  id: string;
  name: string;
  scene: StageScene;
  /** Фраза при входе на этап. */
  intro: string;
  /** Для беговых уровней: фон, тип заданий и предметы для счёта. */
  theme?: RunnerTheme;
  task?: 'count' | 'compare' | 'add' | 'sub';
  item?: string;
  obstacles?: string[];
  icon: string;
}

/** Путешествие Матикотика: этапы открываются по очереди. */
export const STAGES: StageDef[] = [
  { id: 'home', name: 'Дом', scene: 'Runner', intro: 'l_home', theme: 'home', task: 'count', item: 'item_yarn', obstacles: ['obs_ball', 'obs_box'], icon: 'item_yarn' },
  { id: 'garden', name: 'Сад', scene: 'Runner', intro: 'l_garden', theme: 'garden', task: 'compare', item: 'item_apple', obstacles: ['obs_stone', 'obs_puddle'], icon: 'item_apple' },
  { id: 'forest', name: 'Лес', scene: 'Runner', intro: 'l_forest', theme: 'forest', task: 'add', item: 'item_mushroom', obstacles: ['obs_log', 'obs_stone'], icon: 'item_mushroom' },
  { id: 'river', name: 'Речка', scene: 'Runner', intro: 'l_river', theme: 'river', task: 'sub', item: 'item_fish_blue', obstacles: ['obs_box', 'obs_stone'], icon: 'item_fish_blue' },
  { id: 'columns', name: 'Город Столбиков', scene: 'Columns', intro: 'l_columns', icon: 'cube_4' },
  { id: 'jump', name: 'Прыжки', scene: 'ColumnJump', intro: 'l_jump', icon: 'cube_10' },
  { id: 'hide', name: 'Прятки', scene: 'HideSeek', intro: 'l_hide', icon: 'spot_box' },
  { id: 'bowling', name: 'Боулинг', scene: 'Bowling', intro: 'l_bowling', icon: 'pin' },
  { id: 'elevator', name: 'Лифт под землю', scene: 'Elevator', intro: 'e_intro', icon: 'ic_down' },
  { id: 'dragon', name: 'Логово дракона', scene: 'Dragon', intro: 'd_intro', icon: 'dragon_icon' },
];

export interface StageResult {
  stage: number;
  correct: number;
  firstTry: number;
  total: number;
  fish: number;
}
