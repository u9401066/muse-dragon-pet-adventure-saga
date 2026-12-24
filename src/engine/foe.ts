/** 對手與回合規則（純函式，不依賴畫面）。限時規則見 SPEC §2.4 */
import type { Foe } from '../content/schema.ts';
import type { Subject } from '../save/types.ts';
import type { Difficulty } from './battle.ts';

/** 種類 → 學科的唯一對照表（WORLD §7.2.1）。只供抽題，不得顯示給玩家 */
export const KIND_SUBJECT: Record<Foe['kind'], Subject> = {
  stone: 'math',
  paper: 'chinese',
  sea: 'english',
  wild: 'science',
  relic: 'social',
};

export type TimeMode = 'standard' | 'relaxed' | 'off';

/** 限時秒數＝難度基礎（20/30/45）＋字數÷閱讀速度；加長 1.5 倍；不限時回傳 null */
export function timeLimit(difficulty: Difficulty, chars: number, grade: number, mode: TimeMode = 'standard'): number | null {
  if (mode === 'off') return null;
  const speed = grade <= 3 ? 3 : grade <= 5 ? 4 : 5;
  const seconds = { 1: 20, 2: 30, 3: 45 }[difficulty] + Math.max(0, chars) / speed;
  return Math.round(seconds * (mode === 'relaxed' ? 1.5 : 1));
}

/** 剩餘時間比例 → 速度加成 0–0.5；不限時固定給一半，不讓選擇放寬的孩子吃虧太多 */
export function speedBonus(left: number, limit: number | null): number {
  if (limit === null || limit <= 0) return 0.25;
  return Math.min(Math.max(left / limit, 0), 1) * 0.5;
}

export const isTooHard = (foeLevel: number, childGrade: number): boolean => foeLevel > childGrade;
