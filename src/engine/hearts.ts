/** 心石試煉與進化（docs/heart-stones.md）：五道門、每道三層，純函式 */
import type { Difficulty } from './battle.ts';
import { awakened, BREATHS, LOOKS, type Breath, type Look } from './breath.ts';
import type { DragonStage, Heartstones, SaveData, Trial } from '../save/types.ts';
import { airOf, RULES, STAGES } from './growth.ts';

export const LAYERS = 3;
/** 同一種心石最多帶幾顆，免得一直囤著不用 */
export const HEART_MAX = 9;
const NEW: Trial = { layer: 0, won: 0, last: '' };
export const trialOf = (save: SaveData, b: Breath): Trial => save.progress.trials[b] ?? NEW;

/** shut：氣息還沒記住；rest：今天已經拿過；full：帶不下了 */
export type Door = 'shut' | 'rest' | 'full' | 'open';
export function doorOf(save: SaveData, b: Breath, today: string): Door {
  if (!awakened(save).includes(b)) return 'shut';
  if (trialOf(save, b).last === today) return 'rest';
  return (save.dragon.hearts[b] ?? 0) >= HEART_MAX ? 'full' : 'open';
}

/** 每層的題目難度：第一次循序漸進，拿過心石之後從中等題開始 */
export const levelsOf = (layer: number, won: number): readonly Difficulty[] =>
  won === 0 ? ([[1], [2], [3]] as const)[layer]! : ([[1, 2], [2, 3], [3]] as const)[layer]!;
/** 越深越強；每拿過一顆再強一點，四顆之後不再增加 */
export function guardOf(layer: number, won: number): { hp: number; power: number; period: number } {
  const more = Math.min(won, 4);
  return { hp: [80, 100, 120][layer]! + more * 5, power: [12, 14, 16][layer]! + Math.floor(more / 2), period: 4 };
}

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));
/** 這幾種不同的心石會變成什麼樣子 */
export function formOf(gems: readonly Breath[]): Look | undefined {
  if (new Set(gems).size !== gems.length) return undefined;
  return LOOKS.find((l) => (typeof l.needs === 'number' ? l.needs > 0 && l.needs === gems.length : same(l.needs, gems)));
}
export const holds = (h: Heartstones, gems: readonly Breath[]): boolean => new Set(gems).size === gems.length && gems.every((b) => (h[b] ?? 0) > 0);
export const spend = (h: Heartstones, gems: readonly Breath[]): Heartstones => Object.fromEntries(BREATHS.flatMap((b) => { const n = (h[b] ?? 0) - (gems.includes(b) ? 1 : 0); return n > 0 ? [[b, n]] : []; }));

/** 進化到這個階段要吃下幾顆不同的心石 */
export const heartsFor = (stage: DragonStage): number => RULES[stage]?.hearts ?? 0;
/** 這幾種氣息都練得夠深，長得成這個階段（或這種樣子） */
export const deepEnough = (save: SaveData, stage: DragonStage, gems: readonly Breath[]): boolean => gems.every((b) => airOf(save.dragon.essence, b) >= (RULES[stage]?.air ?? 0));
/** 已經長到能換這種樣子 */
export const grownFor = (l: Look, stage: DragonStage): boolean => STAGES.indexOf(stage) >= STAGES.indexOf(l.from);
/** 隨時可以換上的外觀 */
export const formsOf = (save: SaveData): Look[] => LOOKS.filter((l) => l.id === 'silver' || (grownFor(l, save.dragon.stage) && save.dragon.forms.includes(l.id)));
