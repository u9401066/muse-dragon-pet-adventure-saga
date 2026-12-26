/**
 * 學習紀錄（docs/difficulty.md 第 5 節）：每個單元練得如何、答錯的題隔幾天再遇到。
 * 全是純函式。孩子不會被催，該再想一次的題混在平常的戰鬥裡。
 */
import type { Question } from '../content/schema.ts';
import type { Difficulty } from './battle.ts';

/** 一個單元答過幾題、對幾題；run 是最近幾題的對錯，由舊到新，1 是對 */
export interface UnitRecord { n: number; ok: number; run: string }
/** 補回來的題：已經隔天答對過幾次，下一次最早哪一天 */
export interface Review { step: number; due: string }
export type Units = Readonly<Record<string, UnitRecord>>;
export type Reviews = Readonly<Record<string, Review>>;

export const STUDY = {
  /** 補對以後，隔幾天再遇到一次；每一次都答對才算學會 */
  gaps: [1, 3, 7],
  /** 只看最近幾題來判斷熟不熟 */
  recent: 10,
  /** 答過這麼多題才下判斷 */
  enough: 6,
  /** 最近答對的比例到這裡算很熟；低於 shaky 多練一點 */
  firm: 0.8, shaky: 0.6,
  /** 抽題時的份量：平常 1 */
  weight: { shaky: 2.2, middling: 1.4, few: 1.2, firm: 0.8 },
  /** 一場裡同一個單元最多占幾成 */
  most: 0.4,
  /** 一場最多再遇到幾題 */
  perDuel: 2,
  /** 最多同時記幾題，太久沒遇到的先放掉 */
  keep: 200,
} as const;

export function unitAfter(old: UnitRecord | undefined, right: boolean): UnitRecord {
  return { n: (old?.n ?? 0) + 1, ok: (old?.ok ?? 0) + (right ? 1 : 0), run: ((old?.run ?? '') + (right ? '1' : '0')).slice(-STUDY.recent) };
}
const rate = (u: UnitRecord): number => (u.run ? [...u.run].filter((c) => c === '1').length / u.run.length : 0);
export type Standing = 'unmet' | 'few' | 'practising' | 'firm';
export const STANDING: Record<Standing, string> = { unmet: '還沒遇到', few: '剛開始', practising: '還在練', firm: '很熟' };
export const standing = (u: UnitRecord | undefined): Standing => (!u?.n ? 'unmet' : u.run.length < STUDY.enough ? 'few' : rate(u) >= STUDY.firm ? 'firm' : 'practising');
/** 抽題時這個單元的份量 */
export function weightOf(u: UnitRecord | undefined): number {
  const s = standing(u), w = STUDY.weight;
  return s === 'firm' ? w.firm : s === 'practising' ? (rate(u!) < STUDY.shaky ? w.shaky : w.middling) : w.few;
}

/** 照份量抽 n 題，不重複；同一個單元不超過 most，除非別的單元已經沒有題目 */
export function pickSpread(list: readonly Question[], n: number, units: Units, rnd: () => number): Question[] {
  const cap = Math.max(1, Math.ceil(n * STUDY.most)), got = new Map<string, number>(), later: Question[] = [], out: Question[] = [];
  const order = list.map((q) => ({ q, k: rnd() ** (1 / weightOf(units[q.unitId])) })).sort((a, b) => b.k - a.k);
  for (const { q } of order) {
    if (out.length === n) break;
    const had = got.get(q.unitId) ?? 0;
    if (had >= cap) { later.push(q); continue; }
    got.set(q.unitId, had + 1); out.push(q);
  }
  return [...out, ...later.slice(0, n - out.length)];
}

/** 現場出的題，同一種技能、同一個難度算同一件事，數字和情境可以不一樣 */
export const kinOf = (id: string): string => (id.includes('-gen-') ? id.replace(/\d+$/, '') : id);
const dayAfter = (today: string, days: number): string => new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** 補對了一題：排進隔天再遇到的名單 */
export function schedule(reviews: Reviews, id: string, today: string): Record<string, Review> {
  const next = { ...reviews, [id]: { step: 0, due: dayAfter(today, STUDY.gaps[0]) } }, all = Object.entries(next);
  return all.length <= STUDY.keep ? next : Object.fromEntries(all.sort((a, b) => (a[1].due < b[1].due ? 1 : -1)).slice(0, STUDY.keep));
}
/** 這一題是在還名單上的哪一題。第二次換同單元、同難度的另一題也算 */
export function owedBy(reviews: Reviews, id: string, about: (id: string) => { unit?: string | undefined; difficulty: Difficulty } | undefined): string | undefined {
  if (reviews[id]) return id;
  const kin = kinOf(id), mine = about(id);
  return Object.keys(reviews).find((k) => {
    if (kinOf(k) === kin) return true;
    if (reviews[k]!.step !== 1 || k.includes('-gen-') || id.includes('-gen-')) return false;
    const other = about(k);
    return !!mine?.unit && other?.unit === mine.unit && other.difficulty === mine.difficulty;
  });
}
/** 又遇到了：答對往下排，三次都對就學會了；時候還沒到的不算；答錯先拿掉，由錯題本接手 */
export function reviewed(reviews: Reviews, key: string, right: boolean, today: string): Record<string, Review> {
  const now = reviews[key], rest = Object.fromEntries(Object.entries(reviews).filter(([k]) => k !== key));
  if (!now) return { ...reviews };
  if (!right) return rest;
  if (now.due > today) return { ...reviews };
  const step = now.step + 1;
  return step >= STUDY.gaps.length ? rest : { ...rest, [key]: { step, due: dayAfter(today, STUDY.gaps[step]!) } };
}
/** 今天該再遇到的，等最久的在前面 */
export const dueNow = (reviews: Reviews, today: string): string[] => Object.entries(reviews).filter(([, r]) => r.due <= today).sort((a, b) => (a[1].due < b[1].due ? -1 : 1)).map(([k]) => k);
