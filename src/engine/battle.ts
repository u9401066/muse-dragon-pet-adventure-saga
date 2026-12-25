/**
 * 希爾薇 × 幼龍雙人戰鬥公式（草稿版，依 SPEC §2.4 / §2.6）
 *
 * 雙成長線：主人工作 → 希爾薇斬擊加成（封頂 +40%）；
 * 小孩課業熟練度 → 幼龍龍息。學科 gamify 為主軸，工作線為加成。
 * 獎勵結算一律 server action，前端不申報金額（AGENTS.md）。
 */
import type { DragonStage } from '../save/types.ts';

export type Difficulty = 1 | 2 | 3;

/** 答對基礎傷害（依題目難度） */
export const SLASH_BASE: Record<Difficulty, number> = { 1: 10, 2: 18, 3: 30 };

/** 幼龍龍息階段基礎值 */
export const BREATH_BASE: Record<DragonStage, number> = {
  egg: 0,
  hatchling: 15,
  juvenile: 34,
  young: 62,
  adult: 100,
  ancient: 155,
};

export interface SlashInput {
  difficulty: Difficulty;
  sylvieLevel: number;
  /** 連對數 */
  streak: number;
  /** 速度加成 0–0.5（封頂 +50%） */
  speedBonus?: number;
  /** 見習版希爾薇固定 +10%（SPEC §2.19） */
  apprentice?: boolean;
}

/** 希爾薇斬擊 = 基礎 × (1+min(2%×(等級−1),40%)) × 連對加成 × 速度加成 */
export function slashDamage(input: SlashInput): number {
  const levelBonus = input.apprentice
    ? 0.1
    : Math.min(0.02 * Math.max(0, input.sylvieLevel - 1), 0.4);
  const streakBonus = Math.min(0.05 * Math.max(0, input.streak), 0.5);
  const speedBonus = Math.min(Math.max(input.speedBonus ?? 0, 0), 0.5);
  return Math.round(SLASH_BASE[input.difficulty] * (1 + levelBonus) * (1 + streakBonus) * (1 + speedBonus));
}

export interface BreathInput {
  stage: DragonStage;
  /** 這種氣息的力道 0–100（breath.ts 的 forceOf） */
  mastery: number;
  hunger: number;
  /** 龍的等級；沒給就用這一階段剛開始的數字 */
  level?: number | undefined;
}

/** 每一階段從第幾級開始（進化條件，growth.ts） */
export const STAGE_LEVEL: Record<DragonStage, number> = { egg: 1, hatchling: 1, juvenile: 10, young: 25, adult: 50, ancient: 80 };
const ORDER: readonly DragonStage[] = ['egg', 'hatchling', 'juvenile', 'young', 'adult', 'ancient'];
/** 龍息的基礎：同一階段裡每升一級都長一點，走到下一階段門檻時補上差距的四成；剩下的留給進化那一刻 */
export function breathBase(stage: DragonStage, level: number = STAGE_LEVEL[stage]): number {
  const next = ORDER[ORDER.indexOf(stage) + 1];
  if (!next || stage === 'egg') return BREATH_BASE[stage];
  const way = Math.min(1, Math.max(0, (level - STAGE_LEVEL[stage]) / (STAGE_LEVEL[next] - STAGE_LEVEL[stage])));
  return BREATH_BASE[stage] + (BREATH_BASE[next] - BREATH_BASE[stage]) * 0.4 * way;
}

/** 幼龍龍息 = 階段基礎 × (1+熟練度/100) × 飽食係數（hunger≥50 為 1，<50 線性降至 0.6） */
export function breathDamage(input: BreathInput): number {
  const hungerFactor = input.hunger >= 50 ? 1 : 0.6 + 0.4 * (Math.max(0, input.hunger) / 50);
  return Math.round(breathBase(input.stage, input.level) * (1 + input.mastery / 100) * hungerFactor);
}

/** 暴擊率 = 5% + mood/10% + mastery/10%（封頂 40%），暴擊傷害 ×1.8 */
export function critRate(mood: number, mastery: number): number {
  return Math.min(0.05 + mood / 1000 + mastery / 1000, 0.4);
}

export const CRIT_MULTIPLIER = 1.8;

/** 親密度降低合擊門檻的舊公式；現行戰鬥改用星星（docs/battle.md），此式保留待試玩後決定 */
export function comboStreakNeeded(bond: number): number {
  return Math.max(3, 5 - Math.floor(Math.max(0, bond) / 25));
}

/** 連攜「緋紅龍息斬」傷害 =（斬擊 + 龍息）× 1.5 */
export function comboDamage(slash: number, breath: number): number {
  return Math.round((slash + breath) * 1.5);
}

/** 希爾薇等級：level = floor(sqrt((knightXp+battleXp)/80))+1（SPEC §2.14） */
export function sylvieLevel(knightXp: number, battleXp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, knightXp + battleXp) / 80)) + 1;
}

/** 難度自動調整：連對 3 升一階、連錯 2 降一階（SPEC §2.4） */
export function adjustDifficulty(current: Difficulty, streak: number, wrongStreak: number): Difficulty {
  if (streak >= 3 && current < 3) return (current + 1) as Difficulty;
  if (wrongStreak >= 2 && current > 1) return (current - 1) as Difficulty;
  return current;
}
