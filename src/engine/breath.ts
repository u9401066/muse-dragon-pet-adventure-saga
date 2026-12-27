/** 五種氣息與龍的外觀（docs/elements.md）。學科只在這裡對照，玩家看到的是氣息 */
import type { Foe } from '../content/schema.ts';
import type { DragonStage, SaveData, Subject } from '../save/types.ts';
import { KIND_SUBJECT } from './foe.ts';
import { airOf, STAGES } from './growth.ts';

export const BREATHS = ['fire', 'wood', 'ice', 'wind', 'earth'] as const;
export type Breath = (typeof BREATHS)[number];
export interface BreathInfo { name: string; subject: Subject; /** 介面用色 */ color: string; /** 吐息由內到外 */ glow: readonly [string, string, string, string]; /** 缺這種氣息的失名者 */ wakes: string }
export const BREATH: Record<Breath, BreathInfo> = {
  fire: { name: '火息', subject: 'math', color: '#c4561f', glow: ['#fff9ca', '#ffcf52', '#ee5b22', '#bc3521'], wakes: '石頭做的' },
  wood: { name: '木息', subject: 'chinese', color: '#4d7f33', glow: ['#f6ffd8', '#b9dc6a', '#5e9a3c', '#356b2b'], wakes: '紙上來的' },
  ice: { name: '冰息', subject: 'english', color: '#2f7fb0', glow: ['#ffffff', '#c4ecfa', '#62b3dc', '#2f7fb0'], wakes: '海上來的' },
  wind: { name: '風息', subject: 'science', color: '#7c6aa8', glow: ['#ffffff', '#e4ddf4', '#ab9bd0', '#7c6aa8'], wakes: '山野裡的' },
  earth: { name: '土息', subject: 'social', color: '#8a5f2b', glow: ['#fff3cf', '#e3b965', '#a9763a', '#70491f'], wakes: '舊東西變的' },
};
export const breathOf = (kind: Foe['kind']): Breath => BREATHS.find((b) => BREATH[b].subject === KIND_SUBJECT[kind])!;

/** 旺度 0–5 就是那種氣息的等級 */
export const vigor = (save: SaveData, b: Breath): number => airOf(save.dragon.essence, b);
/** 已喚起的氣息：練到 1 級，塔底的門就會開 */
export const awakened = (save: SaveData): Breath[] => BREATHS.filter((b) => save.dragon.breaths.includes(b) || airOf(save.dragon.essence, b) >= 1);
/** 龍息的力道 0–100：一半看平常答得好不好，一半看這種氣息練到幾級 */
export const forceOf = (save: SaveData, b: Breath): number => save.progress.subjects[BREATH[b].subject].mastery / 2 + vigor(save, b) * 10;

const doneToday = (save: SaveData, today: string) => (save.daily.date === today ? save.daily.practiced : []);
/** 今天練了會多給星莓的氣息：有夥伴可以找、今天還沒練過的裡面，最久沒用的那一種；一樣久的都算。今天領過了就沒有。龍巢的推薦和打贏時的獎勵都問這裡 */
export function restedAirs(save: SaveData, friends: readonly Pick<Foe, 'id' | 'kind'>[], today: string): Breath[] {
  if (save.daily.date === today && save.daily.rested) return [];
  const last = (b: Breath) => save.progress.breathed[b] ?? '', done = doneToday(save, today);
  const can = BREATHS.filter((b) => last(b) !== today && friends.some((f) => breathOf(f.kind) === b && !done.includes(f.id))), oldest = can.map(last).sort()[0];
  return can.filter((b) => last(b) === oldest);
}

/** 龍巢推薦今天找誰練習：上面那幾種氣息裡，今天還沒練過的夥伴，照日期一天輪一位 */
export function mateOf(save: SaveData, friends: readonly Foe[], today: string): Foe | undefined {
  const airs = restedAirs(save, friends, today), done = doneToday(save, today), can = friends.filter((f) => airs.includes(breathOf(f.kind)) && !done.includes(f.id));
  return can[Math.floor(Date.parse(today) / 86_400_000) % can.length];
}

export interface Look { id: string; name: string; from: DragonStage; /** 指定的氣息；數字表示任意幾種 */ needs: readonly Breath[] | number }
const one = (id: string, name: string, b: Breath): Look => ({ id, name, from: 'juvenile', needs: [b] });
const two = (id: string, name: string, a: Breath, b: Breath): Look => ({ id, name, from: 'young', needs: [a, b] });
/** 樣子決定本命氣息（attuned）：那幾種氣息的法術更強，合擊時一起發動。名稱沿用 Codex 的進化圖（assets/ref/dragon-subject-lineages.webp） */
export const LOOKS: readonly Look[] = [
  { id: 'silver', name: '銀白', from: 'egg', needs: 0 },
  one('frost', '霜晶', 'ice'), one('rock', '磐岩', 'earth'), one('flame', '赤焰', 'fire'), one('cloud', '流雲', 'wind'), one('branch', '森枝', 'wood'),
  two('frostrock', '凍岩', 'ice', 'earth'), two('frostflame', '霜焰', 'ice', 'fire'), two('blizzard', '暴雪', 'ice', 'wind'), two('frostwood', '霜林', 'ice', 'wood'), two('magma', '熔岩', 'earth', 'fire'),
  two('sandstorm', '飛砂', 'earth', 'wind'), two('banyan', '古榕', 'earth', 'wood'), two('thunder', '雷霆', 'fire', 'wind'), two('maple', '丹楓', 'fire', 'wood'), two('blossom', '櫻風', 'wind', 'wood'),
  { id: 'starry', name: '星紋', from: 'adult', needs: 3 }, { id: 'aurora', name: '極光', from: 'adult', needs: 4 }, { id: 'myriad', name: '萬象', from: 'adult', needs: 5 },
];
/** 本命氣息。星紋以上不指定種類，就用練得最深的那幾種 */
export function attuned(save: SaveData): Breath[] {
  const needs = LOOKS.find((l) => l.id === save.dragon.look)?.needs ?? 0;
  return typeof needs !== 'number' ? [...needs] : [...BREATHS].sort((a, b) => (save.dragon.essence[b] ?? 0) - (save.dragon.essence[a] ?? 0)).slice(0, needs);
}
/** 心石之前的舊規則：記住氣息就能換。只用來轉換舊存檔，現在的規則在 hearts.ts */
export function looksFor(save: SaveData): Look[] {
  const have = awakened(save), stage = STAGES.indexOf(save.dragon.stage);
  return LOOKS.filter((l) => stage >= STAGES.indexOf(l.from) && (typeof l.needs === 'number' ? have.length >= l.needs : l.needs.every((b) => have.includes(b))));
}
