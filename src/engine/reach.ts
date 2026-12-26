/**
 * 各科程度與抽題比例（docs/difficulty.md 第 2 節）。
 *
 * 故事一律從三年級讀起，題目照孩子這一科答得如何，從不同年級按比例混著抽。各科分開算，讀到下一卷也不會一起升。
 * TUNE 裡的數字是**暫定值**，等實際試玩再調；要改只改這裡。
 */
import type { SubjectProgress } from '../save/types.ts';
import type { Difficulty } from './battle.ts';

export const TUNE = {
  /** 還沒答過題的孩子，先當作這個程度。不設成 3，讓第一場就摻一點四年級的題來試 */
  start: 3.2,
  low: 3, high: 7,
  /** 每個年級的題占多少：離程度越近越多，這是常態分布的寬度 */
  width: 0.5,
  /** 占不到這麼多的年級就不抽 */
  least: 0.04,
  /** 難度一、三的題，比同年級中等題淺或深多少年級 */
  step: 0.35,
  /** 差一個年級，答對的機會變化多快 */
  slope: 1.4,
  /** 前幾題走大步，很快找到程度；之後走小步，一兩題失手不會掉下去：[答過幾題以前, 步伐] */
  pace: [[8, 0.8], [20, 0.4], [Infinity, 0.15]] as readonly (readonly [number, number])[],
} as const;

const clamp = (n: number) => Math.min(TUNE.high, Math.max(TUNE.low, n));
/** 題目代號裡的年級；劇情題沒有，不拿來估程度 */
export const gradeOf = (id: string): number | undefined => { const g = /-g([3-7])-/.exec(id)?.[1]; return g ? Number(g) : undefined; };

/** 答完一題之後的程度。answered 是這一科以前答過幾題 */
export function reachAfter(reach: number, answered: number, right: boolean, grade: number, difficulty: Difficulty, guess = 0.25): number {
  const deep = grade + (difficulty - 2) * TUNE.step, expect = guess + (1 - guess) / (1 + Math.exp(-TUNE.slope * (reach - deep)));
  return Math.round(clamp(reach + TUNE.pace.find(([n]) => answered < n)![1] * ((right ? 1 : 0) - expect)) * 1000) / 1000;
}

/** 從前沒有記程度的存檔：照讀的那一卷，再看平常答得如何 */
export function reachFrom(grade: number, p: Pick<SubjectProgress, 'answered' | 'correct'>): number {
  if (!p.answered) return grade <= 3 ? TUNE.start : clamp(grade);
  const rate = p.correct / p.answered;
  return clamp(grade + (p.answered < 10 ? 0 : rate >= 0.85 ? 0.4 : rate < 0.5 ? -0.4 : 0));
}

/** 這個程度該從哪幾個年級抽，各占多少（合計為 1） */
export function shares(reach: number): { grade: number; share: number }[] {
  const all = [3, 4, 5, 6, 7].map((grade) => ({ grade, w: Math.exp(-((grade - clamp(reach)) ** 2) / (2 * TUNE.width ** 2)) })), sum = all.reduce((n, x) => n + x.w, 0);
  const kept = all.filter((x) => x.w / sum >= TUNE.least), total = kept.reduce((n, x) => n + x.w, 0);
  return kept.map(({ grade, w }) => ({ grade, share: w / total }));
}
/** 只能選一個年級時用的 */
export const levelAt = (reach: number): number => Math.round(clamp(reach));
