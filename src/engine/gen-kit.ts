/** 自然與社會出題共用的小零件：難度分組、由資料判斷對錯的說法、挑出唯一的一個（純函式） */
import type { Draft, Level, Make, Rng } from './mathgen-core.ts';

export const levels = (one: Make[], two: Make[], three: Make[]): Readonly<Record<Level, readonly Make[]>> => ({ 1: one, 2: two, 3: three });
export const FOUR = ['甲', '乙', '丙', '丁'] as const;
/** 虛構的村名 */
export const VILLAGES = ['白樺村', '銀杏村', '赤楊村', '冬青村', '榛果村', '柳蔭村'] as const;
export const sum = (n: readonly number[]): number => n.reduce((a, b) => a + b, 0);

/** 只有一個最大（或最小）時回傳它的位置，並列就回傳 null */
export function only(values: readonly number[], most: boolean): number | null {
  const best = most ? Math.max(...values) : Math.min(...values), at = values.indexOf(best);
  return values.lastIndexOf(best) === at ? at : null;
}
/** 只有一個符合條件時回傳它的位置 */
export function single<T>(list: readonly T[], ok: (x: T, i: number) => boolean): number | null {
  const hit = list.flatMap((x, i) => (ok(x, i) ? [i] : []));
  return hit.length === 1 ? hit[0]! : null;
}
/** 答錯時最可能選的排前面，其餘補在後面 */
export const others = <T>(r: Rng, list: readonly T[], right: T, first: readonly T[] = []): T[] => [...first, ...r.mix(list)].filter((x, i, all) => x !== right && all.indexOf(x) === i);

/** 一個可以用資料判斷對錯的說法；why 說明它為什麼對或為什麼錯 */
export interface Claim { t: string; ok: boolean; why: string }
/** 四個說法裡只有一個對（flip 時只有一個不對） */
export function claims(r: Rng, q: string, list: readonly Claim[], more: Partial<Draft> = {}, flip = false): Draft | null {
  const yes = list.filter((c) => c.ok !== flip), no = r.mix(list.filter((c) => c.ok === flip)).slice(0, 3);
  if (!yes.length || no.length < 3) return null;
  const a = r.of(yes);
  return { q, a: a.t, w: no.map((c) => c.t), s: flip ? `「${a.t}」不對：${a.why}。其他三句都和資料相符。` : `${a.why}，所以「${a.t}」正確。「${no[0]!.t}」不對，因為${no[0]!.why}。`, ...more };
}
/** 同 claims；最像的錯誤說法和正解用同一個理由時，解析不重複說兩次 */
export function oneTrue(r: Rng, q: string, list: readonly Claim[], more: Partial<Draft> = {}): Draft | null {
  const d = claims(r, q, list, more), why = d && list.find((c) => c.t === d.a)!.why;
  return d && (d.s.includes(`不對，因為${why}。`) ? { ...d, s: `${why}，所以「${d.a}」正確。其他三句都和資料不合。` } : d);
}
