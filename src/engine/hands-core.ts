/**
 * 動手題的共用零件（docs/practice.md「動手題」）：六種作答方式與判定規則。純函式。
 * 故意不用題庫的 Question：戰鬥、劇情、解咒與心石試煉只認得 Question 的四選一，型別不同就混不進去。
 */
import type { Difficulty } from './battle.ts';
import type { Rng } from './mathgen-core.ts';

/** 畫面上怎麼作答，以及每一種作答寫成什麼文字（送去結算的就是這段文字） */
export type Task =
  /** 自己輸入數字：整數與小數、分數、可以寫帶分數。作答寫成 12.5、3/4 或 1 3/4；signed 是可以寫負號（國一），作答寫成 -12.5、-3/4 */
  | { kind: 'number'; form: 'plain' | 'fraction' | 'mixed'; unit?: string | undefined; signed?: boolean | undefined }
  /** 在數線上點位置：一共 n 小格，labels 是寫了數字的刻度。作答是從左邊數來第幾小格 */
  | { kind: 'line'; n: number; labels: readonly (readonly [at: number, text: string])[] }
  /** 點出錯字：text 是寫錯的句子，many 是告訴孩子有幾個錯字（0 是不說）。作答是第幾個字，由小到大用逗號隔開 */
  | { kind: 'typo'; text: string; many: number }
  /** 排詞語、拼字母。slots 有寫時是固定的格數，用不到的會剩下；沒寫就要全部用完。作答是排好的字，中間用 gap 隔開 */
  | { kind: 'tiles'; tiles: readonly string[]; gap: '' | ' '; end: string; slots?: number | undefined; /** 念出來的英文字；沒有聲音時改看 hint */ hear?: string | undefined; hint?: string | undefined; /** 有同音字，念出來也要給中文 */ twin?: boolean | undefined }
  /** 排出先後。作答是原本的編號，照排好的先後用逗號隔開 */
  | { kind: 'order'; items: readonly string[] }
  /** 兩欄配對。作答是左邊每一項配到右邊第幾項，用逗號隔開 */
  | { kind: 'match'; left: readonly string[]; right: readonly string[] };

export type Hand = Task & {
  id: string; unitId: string; difficulty: Difficulty; prompt: string;
  /** 所有算對的作答；數字題比大小相等，其他的要一字不差 */
  accept: readonly string[];
  /** 正確答案，寫給孩子看的；配對題一對一行 */
  shown: string;
  explanation: string;
};
/** 一題的草稿；數字湊不出合理的題目時回傳 null，換一組再出 */
export type HandDraft = Task & { q: string; accept: readonly string[]; shown: string; s: string; /** 這一題的單元和技能預設的不同時才寫 */ unitId?: string };
export type HandMake = (r: Rng) => HandDraft | null;
export interface HandSkill { id: string; unitId: string; name: string; make: Readonly<Record<Difficulty, readonly HandMake[]>> }

/** 把 12.5、3/4、1 3/4 讀成數字，前面可以有負號；寫不完整或分母是 0 時回傳 null */
export function valueOf(text: string): number | null {
  const m = /^([-−])?(?:(\d{1,9}(?:\.\d{1,6})?)|(?:(\d{1,6}) )?(\d{1,6})\/(\d{1,6}))$/.exec(text.trim());
  if (!m) return null;
  const sign = m[1] ? -1 : 1;
  if (m[2]) return sign * Number(m[2]);
  return Number(m[5]) === 0 ? null : sign * (Number(m[3] ?? 0) + Number(m[4]) / Number(m[5]));
}
/** 判定對錯的唯一入口：畫面與結算都用它 */
export function judge(h: Pick<Hand, 'kind' | 'accept'>, text: string): boolean {
  if (h.kind !== 'number') return h.accept.includes(text);
  const given = valueOf(text);
  return given !== null && h.accept.some((a) => Math.abs(valueOf(a)! - given) < 1e-9);
}

/** 錯題本與結果頁沒有作答的畫面，把題目寫成看得懂的一段文字 */
export function written(h: Hand): string {
  switch (h.kind) {
    case 'number': return h.prompt;
    case 'line': return `${h.prompt}（${h.labels[0]![1]} 到 ${h.labels.at(-1)![1]} 平分成 ${h.n} 小格）`;
    case 'typo': return `${h.prompt}「${h.text}」`;
    case 'tiles': return h.hear ? `拼出這個英文字：${h.hint}` : `${h.prompt}（${h.tiles.join('、')}）`;
    case 'order': return `${h.prompt}（${h.items.join('；')}）`;
    case 'match': return `${h.prompt}（${h.left.join('；')}）`;
  }
}

/** 打散，而且不會剛好就是答案 */
export function stir<T>(r: Rng, list: readonly T[]): T[] {
  const out = r.mix(list);
  return out.every((x, i) => x === list[i]) ? [...out.slice(1), out[0]!] : out;
}
/** 排先後：items 照正確的先後給 */
export function ranked(r: Rng, q: string, items: readonly string[], s: string, more: { unitId?: string; note?: readonly string[] } = {}): HandDraft {
  const mixed = stir(r, items);
  return { kind: 'order', q, items: mixed, accept: [items.map((x) => mixed.indexOf(x)).join()], shown: items.map((x, i) => (more.note ? `${x}（${more.note[i]}）` : x)).join(' → '), s, ...(more.unitId ? { unitId: more.unitId } : {}) };
}
/** 兩欄配對：pairs 是正確的配法 */
export function paired(r: Rng, q: string, pairs: readonly (readonly [string, string])[], s: string, unitId?: string): HandDraft {
  const right = stir(r, pairs.map(([, b]) => b));
  return { kind: 'match', q, left: pairs.map(([a]) => a), right, accept: [pairs.map(([, b]) => right.indexOf(b)).join()], shown: pairs.map(([a, b]) => `${a}：${b}`).join('\n'), s, ...(unitId ? { unitId } : {}) };
}
