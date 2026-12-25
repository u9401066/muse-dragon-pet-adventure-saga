/** 幼龍成長：等級、進化條件（SPEC §2.2）。公式的單一來源，純函式 */
import { lamps } from '../content/catalog.ts';
import { STAGE_LEVEL } from './battle.ts';
import type { DragonStage, Heartstones, SaveData, Subject } from '../save/types.ts';

/** 除數越小升得越快；20 約為每天 20 題、6 天升到 10 級（待試玩校準） */
const XP_UNIT = 20;
export const levelOf = (xp: number): number => Math.floor(Math.sqrt(Math.max(0, xp) / XP_UNIT)) + 1;
/** 到達某一級所需的累計經驗 */
export const xpAt = (level: number): number => XP_UNIT * (level - 1) ** 2;

export const STAGES: readonly DragonStage[] = ['egg', 'hatchling', 'juvenile', 'young', 'adult', 'ancient'];
export const STAGE_NAME: Record<DragonStage, string> = { egg: '龍蛋', hatchling: '幼龍', juvenile: '少年龍', young: '青年龍', adult: '成年龍', ancient: '古龍' };

/** 有題庫的五個主科 */
export const CORE: readonly Subject[] = ['chinese', 'math', 'english', 'science', 'social'];
/** 學科達標：作答 30 題以上且答對率六成。與熟練度（影響龍息）是兩回事 */
export const PASS = { answered: 30, rate: 0.6 };
export const passed = (p: { answered: number; correct: number }): boolean => p.answered >= PASS.answered && p.correct / p.answered >= PASS.rate;

/** 手上有幾種心石 */
export const kindsOf = (h: Heartstones): number => Object.values(h).filter((n) => n > 0).length;

export interface Need { label: string; have: number; want: number; ok: boolean }
export const RULES: Partial<Record<DragonStage, { level: number; /** 要吃下幾顆不同的心石 */ hearts: number; lights: number; bond: number }>> = {
  juvenile: { level: STAGE_LEVEL.juvenile, hearts: 1, lights: 0, bond: 0 },
  young: { level: STAGE_LEVEL.young, hearts: 2, lights: 1, bond: 0 },
  adult: { level: STAGE_LEVEL.adult, hearts: 3, lights: 3, bond: 0 },
  ancient: { level: STAGE_LEVEL.ancient, hearts: 5, lights: 5, bond: 100 },
};

/** 每地一盞。依已完結的主線回推，不依賴當下是否已下載該地區。 */
export function lightsOf({ player, progress }: SaveData): number {
  const own = lamps.filter((l) => l.grade === player.grade);
  const lit = own.filter((l) => l.acts.every(({ id, endings }) => {
    const ending = progress.story[id]?.ending;
    return !!ending && endings.includes(ending);
  })).length;
  const old = progress.lampBase;
  return Math.min(5, Math.max(lit, old?.grade === player.grade ? old.count : 0));
}

/** 下一階段與每項條件的進度；已是古龍時為 null */
export function nextStage(save: SaveData): { stage: DragonStage; needs: Need[]; ready: boolean } | null {
  const stage = STAGES[STAGES.indexOf(save.dragon.stage) + 1], rule = stage && RULES[stage];
  if (!stage || !rule) return null;
  const needs: Need[] = [{ label: '等級', have: levelOf(save.dragon.xp), want: rule.level, ok: false },
    { label: rule.hearts > 1 ? '不同的心石' : '心石', have: kindsOf(save.dragon.hearts), want: rule.hearts, ok: false }];
  if (rule.lights) needs.push({ label: '點亮的燈塔', have: lightsOf(save), want: rule.lights, ok: false });
  if (rule.bond) needs.push({ label: '親密', have: Math.floor(save.dragon.needs.bond), want: rule.bond, ok: false });
  for (const n of needs) n.ok = n.have >= n.want;
  return { stage, needs, ready: needs.every((n) => n.ok) };
}
