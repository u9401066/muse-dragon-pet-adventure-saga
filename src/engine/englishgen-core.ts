/** 英語出題的共用零件：認字、分類、拼字，三、五年級只差用哪些字（純函式） */
import { CLASS, clash, sortable, type Word } from './englishgen-words.ts';
import type { Draft, Level, Make, Rng, Skill } from './mathgen-core.ts';

export type Makes = Skill['make'];
export const G = (one: Make[], two: Make[], three: Make[]): Readonly<Record<Level, readonly Make[]>> => ({ 1: one, 2: two, 3: three });
/** 中文和英文之間空一格 */
const gap = (text: string): string => text.replace(/([\u4e00-\u9fff])(?=[A-Za-z])/g, '$1 ').replace(/([A-Za-z])(?=[\u4e00-\u9fff])/g, '$1 ');
/** 一定剛好三個錯誤選項，次序打散 */
export const draft = (r: Rng, q: string, a: string, w: readonly string[], s: string): Draft | null => {
  const wrong = [...new Set(w)].filter((x) => x !== a);
  return wrong.length < 3 ? null : { q: gap(q), a: gap(a), w: r.mix(wrong).slice(0, 3).map(gap), s: gap(s) };
};
/** 換掉一個條件：從清單裡拿一個不一樣的 */
export const other = <T,>(r: Rng, list: readonly T[], ...not: T[]): T => r.of(list.filter((x) => !not.includes(x)));

/** 兩個字差幾個字母 */
export function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
    row = next;
  }
  return row[b.length]!;
}
/** 拼法最像的幾個字：開頭相同的先算 */
const alike = (w: Word, all: readonly Word[]): Word[] =>
  all.filter((x) => /^[a-z]+$/.test(x.en) && !clash(w, x)).map((x) => ({ x, d: apart(w.en, x.en) - (x.en[0] === w.en[0] ? 1.5 : 0) + Math.abs(x.en.length - w.en.length) * 0.3 })).sort((a, b) => a.d - b.d || (a.x.en < b.x.en ? -1 : 1)).slice(0, 5).map(({ x }) => x);
/** 一組互相不會混淆的字 */
export function apartFrom(r: Rng, w: Word, pool: readonly Word[], count: number): Word[] {
  const out = [w];
  for (const x of r.mix(pool)) if (out.length <= count && out.every((y) => !clash(x, y))) out.push(x);
  return out.slice(1);
}

// ── 認字 ─────────────────────────────

export const toEnglish = (pool: readonly Word[]): Make => (r) => {
  const w = r.of(pool), rest = apartFrom(r, w, pool.filter((x) => x.theme === w.theme), 3);
  return draft(r, `「${w.zh}」的英文是哪一個？`, w.en, rest.map((x) => x.en), `「${w.zh}」是 ${w.en}。${rest.map((x) => `${x.en} 是「${x.zh}」`).join('，')}。`);
};
export const toChinese = (pool: readonly Word[], all: readonly Word[]): Make => (r) => {
  const w = r.of(pool.filter((x) => /^[a-z]{3,}$/.test(x.en))), rest = apartFrom(r, w, alike(w, all), 3), [x] = rest;
  return rest.length < 3 ? null : draft(r, `${w.en} 是什麼意思？`, w.zh, rest.map((y) => y.zh), `${w.en} 是「${w.zh}」。${x!.en} 是「${x!.zh}」，兩個字有些像，要看清楚每一個字母。`);
};

// ── 分類 ─────────────────────────────

const label = (w: Word): string => `「${CLASS[w.theme]}」`;
export function grouping(words: readonly Word[]): Makes {
  const pool = sortable(words), themes = [...new Set(pool.map((w) => w.theme))], from = (r: Rng, t: string, n: number): Word[] => r.mix(pool.filter((w) => w.theme === t)).slice(0, n);
  return G([(r) => {
    const ts = r.mix(themes).slice(0, 4), ws = ts.map((t) => from(r, t, 1)[0]!), [w, ...rest] = ws;
    return draft(r, `哪一個字屬於${label(w!)}？`, w!.en, rest.map((x) => x.en), `${w!.en} 是「${w!.zh}」，屬於${label(w!)}。${rest.map((x) => `${x.en} 是「${x.zh}」`).join('，')}，都不是。`);
  }], [(r) => {
    const [t, u] = r.mix(themes), three = from(r, t!, 3), [w] = from(r, u!, 1);
    return draft(r, r.of(['哪一個字和另外三個「不」同類？', '四個字裡有三個是同一類，哪一個不是？']), w!.en, three.map((x) => x.en), `${three.map((x) => x.en).join('、')} 都是${label(three[0]!)}，${w!.en}（${w!.zh}）是${label(w!)}。先想每個字的意思，再找共同點。`);
  }], [(r) => {
    const [t, u, v] = r.mix(themes), [a, b] = from(r, t!, 2), [c] = from(r, u!, 1), [d] = from(r, v!, 1), show = (x: Word, y: Word) => `${x.en} 和 ${y.en}`, four = r.mix([a!, b!, c!, d!]);
    const pairs = four.flatMap((x, i) => four.slice(i + 1).map((y) => [x, y] as const)), right = pairs.find(([x, y]) => x.theme === y.theme)!;
    return draft(r, `${four.map((x) => x.en).join('、')}，哪兩個字是同一類？`, show(...right), pairs.filter((p) => p !== right).map((p) => show(...p)), `${a!.en}（${a!.zh}）和 ${b!.en}（${b!.zh}）都是${label(a!)}。${c!.en} 是「${c!.zh}」，${d!.en} 是「${d!.zh}」，各是另一類。`);
  }]);
}

// ── 拼字 ─────────────────────────────

/** 有兩種通行拼法，或寫錯時剛好變成別的字，不考拼字 */
export const SKIP = new Set(['foggy', 'shirt', 'donut', 'pajamas', 'scared', 'quiet', 'pizza', 'mosquito', 'yogurt', 'sea', 'letter', 'neighbor', 'apologize', 'gray']);
const plain = (pool: readonly Word[], lo: number, hi: number): Word[] => pool.filter((w) => new RegExp(`^[a-z]{${lo},${hi}}$`).test(w.en) && !SKIP.has(w.en));
const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const SWAP: [RegExp, string][] = [[/ph/, 'f'], [/ck/, 'k'], [/ch/, 'sh'], [/sh/, 'ch'], [/ee/, 'ea'], [/ea/, 'ee'], [/oo/, 'u'], [/ai/, 'ay'], [/ou/, 'ow'], [/ow/, 'ou'], [/er$/, 'ar'], [/or$/, 'er'], [/ar/, 'er'], [/le$/, 'el'], [/tion/, 'sion'], [/ie/, 'ei'], [/ey$/, 'y'], [/igh/, 'ig'], [/([bdfglmnprt])\1/, '$1'], [/^k(?=n)/, ''], [/wr/, 'r'], [/([^aeiou])e$/, '$1'], [/c(?=[aou])/, 'k'], [/ur/, 'er'], [/ir/, 'er']];
/** 孩子常見的拼錯法：聽音拼錯、少寫雙字母、漏掉字尾的 e、相鄰字母對調 */
export function misspell(word: string, taken: ReadonlySet<string>): string[] {
  const out = SWAP.map(([re, to]) => word.replace(re, to));
  for (let i = 1; i < word.length - 1; i++) {
    const at = VOWELS.indexOf(word[i]!);
    if (at >= 0 && !VOWELS.includes(word[i - 1]!) && !VOWELS.includes(word[i + 1]!)) for (const x of { a: 'eo', e: 'ai', i: 'ea', o: 'ae', u: 'oa' }[VOWELS[at]!]!) out.push(word.slice(0, i) + x + word.slice(i + 1));
    if (i < word.length - 2 && VOWELS.includes(word[i]!) && VOWELS.includes(word[i + 1]!)) out.push(word.slice(0, i) + word[i + 1]! + word[i]! + word.slice(i + 2));
  }
  return [...new Set(out)].filter((x) => x !== word && !taken.has(x));
}
/** 少一個母音字母 */
export const vowelGap = (pool: readonly Word[]): Make => (r) => {
  const w = r.of(plain(pool, 3, 8)), at = r.of([...w.en].map((c, i) => (VOWELS.includes(c) ? i : -1)).filter((i) => i > 0).concat(-1));
  if (at < 0) return null;
  const c = w.en[at]!;
  return draft(r, `「${w.zh}」的英文是 ${w.en.slice(0, at)}_${w.en.slice(at + 1)}。空格要填哪一個字母？`, c, VOWELS, `「${w.zh}」要拼成 ${w.en}，空格是 ${c}。中間的母音字母容易記錯，可以邊唸邊寫。`);
};
export const rightSpelling = (pool: readonly Word[], taken: ReadonlySet<string>, lo: number): Make => (r) => {
  const w = r.of(plain(pool, lo, 12)), bad = r.mix(misspell(w.en, taken)).slice(0, 3);
  return bad.length < 3 ? null : draft(r, `「${w.zh}」的英文，哪一個拼法正確？`, w.en, bad, `「${w.zh}」要拼成 ${w.en}。${bad[0]} 的唸法或樣子很像，但字母不對。`);
};
/** 把打散的字母拼成某一類的字 */
export const unscramble = (pool: readonly Word[], lo: number, hi: number): Make => (r) => {
  const w = r.of(sortable(plain(pool, lo, hi))), key = [...w.en].sort().join(''), mixed = r.mix([...w.en]).join('、');
  const rest = apartFrom(r, w, pool.filter((x) => x.theme === w.theme && /^[a-z]+$/.test(x.en) && Math.abs(x.en.length - w.en.length) <= 1 && [...x.en].sort().join('') !== key), 3);
  if (rest.length < 3 || mixed.replace(/、/g, '') === w.en) return null;
  const [x] = rest, extra = [...x!.en].find((c) => x!.en.split(c).length > w.en.split(c).length);
  return draft(r, `把 ${mixed} 全部用上，每個字母用一次，可以拼成哪一個字？`, w.en, rest.map((y) => y.en), `這些字母可以排成 ${w.en}（${w.zh}）。${extra ? `${x!.en} 裡的 ${extra} 在題目裡不夠用` : `${x!.en} 用不完所有的字母`}，所以不對。`);
};
