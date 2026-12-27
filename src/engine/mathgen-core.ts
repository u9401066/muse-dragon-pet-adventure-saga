/** 程式出題的共用零件：種子亂數、選項整理、常見錯誤的算法（純函式） */

/** 分數 [分子, 分母] */
export type Frac = readonly [number, number];
export type Value = number | string | Frac;
export type Level = 1 | 2 | 3;

/** 一題的草稿。w 是由常見錯誤算出來的錯誤答案，重要的排前面 */
export interface Draft {
  q: string;
  a: Value;
  w: Value[];
  /** 問的是「規則消失以後會算成多少」時，規則還在的正確答案。題目、解析和畫面都會把兩個分開說 */
  real?: Value;
  /** 解析：算法與常見錯誤 */
  s: string;
  /** 答案的單位 */
  u?: string;
  /** 複名數、時刻等特別的寫法 */
  f?: (n: number) => string;
  /** 附圖：SVG 原始碼，規則同題庫的 figure */
  figure?: string;
}
/** 數字湊不出合理的題目時回傳 null，換一組數字再出 */
export type Make = (r: Rng) => Draft | null;
export interface Skill { id: string; unitId: string; codes: string[]; name: string; make: Readonly<Record<Level, readonly Make[]>> }

export interface Rng {
  /** lo 到 hi 的整數，兩端都包含 */
  n(lo: number, hi: number): number;
  of<T>(list: readonly T[]): T;
  mix<T>(list: readonly T[]): T[];
  who(): string;
  /** 不同的幾個人 */
  people(count: number): string[];
}

/** 沒有在劇情裡出現過的名字 */
const NAMES = ['艾德', '貝莎', '黛娜', '珂拉', '羅蘭', '伊妲', '瑪歌', '休伯', '雷蒙', '妮娜', '艾瑪', '喬安', '漢斯', '莉絲', '狄克', '羅賓', '席拉', '蓋文', '亞倫', '班恩'];

/** 同一串文字永遠得到同一組亂數（xmur3 ＋ mulberry32） */
export function rng(key: string): Rng {
  let h = 1779033703 ^ key.length;
  for (let i = 0; i < key.length; i++) { h = Math.imul(h ^ key.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
  const next = (): number => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = (lo: number, hi: number): number => lo + Math.floor(next() * (hi - lo + 1));
  const mix = <T,>(list: readonly T[]): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = n(0, i); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
  const of = <T,>(list: readonly T[]): T => list[n(0, list.length - 1)]!;
  return { n, of, mix, who: () => of(NAMES), people: (count) => mix(NAMES).slice(0, count) };
}

export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;
/** 去掉浮點誤差；題目最多用到三位小數 */
export const tidy = (n: number): number => Math.round(n * 10000) / 10000;
/** 不約分、不化帶分數的寫法 */
export const raw = ([n, d]: Frac): string => `${n}/${d}`;
/** 約到最簡，超過 1 寫成帶分數，和題庫一致 */
export function lowest([n, d]: Frac): string {
  const g = gcd(n, d), a = n / g, b = d / g, whole = Math.floor(a / b);
  return b === 1 ? `${a}` : whole === 0 ? `${a}/${b}` : `${whole}又${a % b}/${b}`;
}

/** 帶分數，不約分：四年級還沒學約分 */
export const mixed = ([n, d]: Frac): string => { const whole = Math.floor(n / d), rest = n % d; return rest === 0 ? `${whole}` : whole === 0 ? `${n}/${d}` : `${whole}又${rest}/${d}`; };
/** 國一的寫法：負號寫在最前面，約到最簡，不化帶分數 */
export function signed(v: number | Frac): string {
  const [n, d] = typeof v === 'number' ? [tidy(v), 1] : v, g = Number.isInteger(n) ? gcd(Math.abs(n), Math.abs(d)) || 1 : 1, a = Math.abs(n) / g, b = Math.abs(d) / g;
  return `${n !== 0 && n < 0 !== d < 0 ? '−' : ''}${b === 1 ? a : `${a}/${b}`}`;
}
/** 算式中間的負數要加括號 */
export const par = (v: number | Frac): string => { const t = signed(v); return t.startsWith('−') ? `(${t})` : t; };

const isFrac = (v: Value): v is Frac => typeof v === 'object';
const size = (v: Value): number | null => (typeof v === 'number' ? v : isFrac(v) ? v[0] / v[1] : null);

/** 整理成四個選項；錯誤選項不夠三個就回傳 null，不用沒有道理的數字湊 */
export function arrange(d: Draft, grade: number, r: Rng): { choices: string[]; answer: number; real?: string } | null {
  const show = (v: Value): string => {
    if (typeof v === 'string') return v;
    // 三年級還沒學約分與帶分數，照算出來的樣子寫；四年級不約分
    const text = isFrac(v) ? (grade <= 3 ? (v[0] === v[1] ? '1' : raw(v)) : grade === 4 ? mixed(v) : grade >= 7 ? signed(v) : lowest(v)) : d.f ? d.f(tidy(v)) : grade >= 7 ? signed(v) : `${tidy(v)}`;
    return d.u ? `${text} ${d.u}` : text;
  };
  // 負數和 0 國一才當答案；有單位的量（人數、公分）答案是正的，選項就不放負數
  const right = size(d.a), minus = grade >= 7 && !(d.u && right !== null && right > 0);
  if (right !== null && !minus && !(right > 0)) return null;
  const whole = typeof d.a === 'number' && Number.isInteger(tidy(d.a)), taken = [right], choices = [show(d.a)];
  for (const v of d.w) {
    if (choices.length === 4) break;
    const x = size(v), text = show(v);
    if (choices.includes(text)) continue;
    if (x !== null) {
      if (!Number.isFinite(x) || right === null || (!minus && x <= 0) || (right !== 0 && x !== 0 && (Math.abs(x) > Math.abs(right) * 100 || Math.abs(x) < Math.abs(right) / 100))) continue;
      if (typeof v === 'number' && (whole ? !Number.isInteger(tidy(v)) : Math.abs(v * 1000 - Math.round(v * 1000)) > 1e-6)) continue;
      if (taken.some((t) => t !== null && Math.abs(t - x) < 1e-9)) continue;
    }
    taken.push(x); choices.push(text);
  }
  if (choices.length < 4) return null;
  const order = r.mix(choices);
  return { choices: order, answer: order.indexOf(choices[0]!), ...(d.real !== undefined && { real: show(d.real) }) };
}

// ── 常見錯誤 ─────────────────────────────

const digit = (n: number, i: number): number => Math.floor(n / 10 ** i) % 10;
const PLACES = [0, 1, 2, 3];

/** 忘了某一位的進位；最後一個是每一位都沒進位 */
export function addSlips(a: number, b: number): number[] {
  const out: number[] = [];
  let carry = 0, bare = 0;
  for (const i of PLACES) {
    const sum = digit(a, i) + digit(b, i) + carry;
    bare += ((digit(a, i) + digit(b, i)) % 10) * 10 ** i;
    carry = sum >= 10 ? 1 : 0;
    if (carry) out.push(a + b - 10 ** (i + 1));
  }
  return [...out, bare];
}
/** 忘了某一位的退位；最後一個是每一位都用大的減小的 */
export function subSlips(a: number, b: number): number[] {
  const out: number[] = [];
  let borrow = 0, bare = 0;
  for (const i of PLACES) {
    bare += Math.abs(digit(a, i) - digit(b, i)) * 10 ** i;
    borrow = digit(a, i) - borrow < digit(b, i) ? 1 : 0;
    if (borrow) out.push(a - b + 10 ** (i + 1));
  }
  return [...out, bare];
}
/** 乘以一位數：忘了加進位，或進位加錯位 */
export function mulSlips(a: number, k: number): number[] {
  const len = `${a}`.length;
  let bare = 0;
  for (let i = 0; i < len; i++) { const p = digit(a, i) * k; bare += (i === len - 1 ? p : p % 10) * 10 ** i; }
  return [bare, a * k + 10, a * k - 10, a * (k - 1)];
}
/** 除以一位數：每一位的餘數沒有合到下一位，或漏寫商中間的 0 */
export function divSlips(a: number, k: number): number[] {
  const parts = [...`${a}`].map((c) => Math.floor(Number(c) / k)), q = a / k;
  return [Number(parts.join('')), Number(`${q}`.replace(/0/g, '') || 0), q + 10, q - 10, q + 1, q - 1];
}

/** 比較兩邊：錯的選項是「說反了」與「差算錯」 */
export function versus(a: string, b: string, x: number, y: number, alt: number, word: string, unit: string): { a: string; w: string[]; hi: string; lo: string; d: number } | null {
  const d = tidy(Math.abs(x - y)), slip = tidy(Math.abs(alt));
  if (d === 0 || slip === 0 || slip === d) return null;
  const [hi, lo] = x > y ? [a, b] : [b, a];
  return { a: `${hi}${word} ${d} ${unit}`, w: [`${lo}${word} ${d} ${unit}`, `${hi}${word} ${slip} ${unit}`, `${lo}${word} ${slip} ${unit}`], hi, lo, d };
}
/** 夠不夠：錯的選項是「說反了」與「差算錯」 */
export function enough(have: number, need: number, alt: number, unit: string): { a: string; w: string[]; ok: boolean; d: number } | null {
  const d = tidy(Math.abs(have - need)), slip = tidy(Math.abs(alt)), ok = have > need;
  if (d === 0 || slip === 0 || slip === d) return null;
  const say = (yes: boolean, n: number) => (yes ? `夠，還剩 ${n} ${unit}` : `不夠，還差 ${n} ${unit}`);
  return { a: say(ok, d), w: [say(!ok, d), say(ok, slip), say(!ok, slip)], ok, d };
}
