/** 幼龍成長：等級、進化條件（SPEC §2.2）。公式的單一來源，純函式 */
import type { DragonStage, SaveData, Subject } from '../save/types.ts';

/** 除數越小升得越快；20 約為每天 20 題、6 天升到 10 級（待試玩校準） */
const XP_UNIT = 20;
export const levelOf = (xp: number): number => Math.floor(Math.sqrt(Math.max(0, xp) / XP_UNIT)) + 1;
/** 到達某一級所需的累計經驗 */
export const xpAt = (level: number): number => XP_UNIT * (level - 1) ** 2;

export const STAGES: readonly DragonStage[] = ['egg', 'hatchling', 'juvenile', 'young', 'adult', 'ancient'];
export const STAGE_NAME: Record<DragonStage, string> = { egg: '龍蛋', hatchling: '幼龍', juvenile: '少年龍', young: '青年龍', adult: '成年龍', ancient: '古龍' };

/** 有題庫的五個主科；進化的「全學科」以此計算 */
export const CORE: readonly Subject[] = ['chinese', 'math', 'english', 'science', 'social'];
/** 學科達標：作答 30 題以上且答對率六成。與熟練度（影響龍息）是兩回事 */
export const PASS = { answered: 30, rate: 0.6 };
export const passed = (p: { answered: number; correct: number }): boolean => p.answered >= PASS.answered && p.correct / p.answered >= PASS.rate;

export interface Need { label: string; have: number; want: number; ok: boolean }
export const RULES: Partial<Record<DragonStage, { level: number; subjects: number; lights: number; bond: number }>> = {
  juvenile: { level: 10, subjects: 1, lights: 0, bond: 0 },
  young: { level: 25, subjects: 3, lights: 1, bond: 0 },
  adult: { level: 50, subjects: 5, lights: 3, bond: 0 },
  ancient: { level: 80, subjects: 5, lights: 5, bond: 100 },
};

/** 下一階段與每項條件的進度；已是古龍時為 null */
export function nextStage(save: SaveData): { stage: DragonStage; needs: Need[]; ready: boolean } | null {
  const stage = STAGES[STAGES.indexOf(save.dragon.stage) + 1], rule = stage && RULES[stage];
  if (!stage || !rule) return null;
  const all = CORE.map((s) => save.progress.subjects[s]), done = all.filter(passed).length;
  const needs: Need[] = [{ label: '等級', have: levelOf(save.dragon.xp), want: rule.level, ok: false }];
  if (rule.subjects === 1 && done === 0) {
    // 第一次進化：把最接近的一科拆開說明，讓孩子知道還差什麼
    const best = all.reduce((a, b) => (Math.min(b.answered, PASS.answered) * (b.correct + 1) > Math.min(a.answered, PASS.answered) * (a.correct + 1) ? b : a));
    needs.push({ label: '同一種氣息的題數', have: best.answered, want: PASS.answered, ok: false },
      { label: '那一種的答對率（%）', have: best.answered ? Math.floor((best.correct / best.answered) * 100) : 0, want: PASS.rate * 100, ok: false });
  } else needs.push({ label: '記住的氣息', have: done, want: rule.subjects, ok: false });
  if (rule.lights) needs.push({ label: '點亮的燈塔', have: save.progress.lighthouses, want: rule.lights, ok: false });
  if (rule.bond) needs.push({ label: '親密', have: Math.floor(save.dragon.needs.bond), want: rule.bond, ok: false });
  for (const n of needs) n.ok = n.have >= n.want;
  return { stage, needs, ready: needs.every((n) => n.ok) };
}
