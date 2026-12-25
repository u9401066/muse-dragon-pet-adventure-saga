/** 角色數值：把戰鬥真正用的公式攤開來看（「旅伴」的狀態頁）。數字和 duel.ts 的算法一致 */
import type { SaveData } from '../save/types.ts';
import { breathDamage, comboDamage, type Difficulty, slashDamage } from './battle.ts';
import { BREATH, BREATHS, type Breath } from './breath.ts';
import { PLAYER_HP } from './duel.ts';
import type { Perks } from './gear.ts';
import { levelOf, xpAt } from './growth.ts';

/** 沒有裝備時的值，與現在的值 */
export interface Stat { base: number; now: number }
export interface Progress { level: number; /** 這一級已經累積的 */ have: number; /** 這一級總共要的 */ want: number }
export interface Stats {
  hp: number;
  sylvie: Progress; dragon: Progress;
  /** 答對簡單、普通、困難的題，劍技的傷害 */
  slash: Record<Difficulty, Stat>;
  /** 五種氣息各自的旺盛程度與龍息傷害 */
  breaths: { id: Breath; name: string; mastery: number; power: Stat }[];
  /** 合擊：普通題的劍技加上最旺的那種龍息 */
  combo: Stat;
}

const KNIGHT_UNIT = 80;
const knightAt = (level: number) => KNIGHT_UNIT * (level - 1) ** 2;
const step = (xp: number, level: number, at: (l: number) => number): Progress => ({ level, have: Math.max(0, Math.round(xp - at(level))), want: at(level + 1) - at(level) });

export function statsOf(save: SaveData, perks: Pick<Perks, 'slash' | 'breath'>): Stats {
  const { dragon, sylvie, progress } = save, tuned = (n: number, by: number): Stat => ({ base: n, now: Math.round(n * (1 + by)) });
  const slash = (difficulty: Difficulty) => tuned(slashDamage({ difficulty, sylvieLevel: sylvie.level, streak: 0 }), perks.slash);
  const breaths = BREATHS.map((id) => { const { mastery } = progress.subjects[BREATH[id].subject]; return { id, name: BREATH[id].name, mastery: Math.round(mastery), power: tuned(breathDamage({ stage: dragon.stage, level: levelOf(dragon.xp), mastery, hunger: dragon.needs.hunger }), perks.breath) }; });
  const best = breaths.reduce((a, b) => (b.power.now > a.power.now ? b : a)), plain = slashDamage({ difficulty: 2, sylvieLevel: sylvie.level, streak: 0 });
  return {
    hp: PLAYER_HP, sylvie: step(sylvie.knightXp + sylvie.battleXp, sylvie.level, knightAt), dragon: step(dragon.xp, levelOf(dragon.xp), xpAt),
    slash: { 1: slash(1), 2: slash(2), 3: slash(3) }, breaths,
    combo: { base: comboDamage(plain, best.power.base), now: comboDamage(plain, best.power.now) },
  };
}
