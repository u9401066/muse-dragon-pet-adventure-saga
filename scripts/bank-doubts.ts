#!/usr/bin/env bun
/**
 * 題庫的答案有沒有標錯一格：能用程式重新算的就算一遍，再看解說說的和標的是不是同一個（docs/difficulty.md 第 6 節）。
 *   bun run bank                 列出對不上、還沒有人看過的題
 *   bun run bank --power         故意把每一題標到別的選項，量這個檢查抓得到幾成
 * 提交時 tests/bank.smoke.ts 會跑。答案其實沒有錯，只是解說先講了別的選項，就在 data/bank-seen.tsv 補一行；標的答案或解說講的選項變了，那一行就不算數，要重看。
 * 只看得出「解說和答案對不上」。解說沒有算式、也沒有提到選項的題看不出來，答案和解說一起錯的也看不出來。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { questionFileSchema, type Question } from '../src/content/schema.ts';

export type Asked = Pick<Question, 'id' | 'prompt' | 'choices' | 'answer' | 'explanation' | 'figure'>;
export interface Doubt { id: string; /** 哪一種對不上 */ kind: '算式不對' | '算出來是別的選項' | '解說說的是別的選項' | '直接算的不一樣' | '兩個選項一樣大' | '選項重複' | '同一題兩種答案'; say: string }

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', NUM = '零一二三四五六七八九', TEN: Record<string, number> = { 十: 10, 百: 100, 千: 1000, 萬: 1e4, 億: 1e8 };
/** 全形、千分位、各種減號先寫成同一種 */
const flat = (t: string): string => t.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/＝/g, '=').replace(/＋/g, '+').replace(/[－−–]/g, '-').replace(/（/g, '(').replace(/）/g, ')')
  .replace(/％/g, '%').replace(/／/g, '/').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/…+|⋯+/g, '…').replace(/(\d)\s*餘\s*(?=\d)/g, '$1…').replace(/\(\s*(\p{Script=Han}{1,4})\s*\)/gu, '$1');

/** 國字的數：三千零四十萬零七百。讀不懂回傳 null */
function spoken(t: string): number | null {
  if (!/^[零一二兩三四五六七八九十百千萬億]+$/.test(t)) return null;
  let all = 0, part = 0, one = 0;
  for (const c of t) {
    const n = c === '兩' ? 2 : NUM.indexOf(c), ten = TEN[c] ?? 0;
    if (n >= 0) one = n;
    else if (ten >= 1e4) { all = (all + part + one) * ten; part = 0; one = 0; } else { part += (one || 1) * ten; one = 0; }
  }
  return all + part + one;
}
/** 算一個只有數字和運算符號的式子；寫法超出這些就回傳 null，不猜 */
export function calc(text: string): number | null {
  const t = text.replace(/\s+/g, '');
  let i = 0;
  const no = (): never => { throw new Error('讀不懂'); };
  const tail = (v: number): number => {
    let e = '', out = v; const under = t[i] === '⁻';
    if (under) i++;
    while (i < t.length && SUP.includes(t[i]!)) e += SUP.indexOf(t[i++]!);
    if (e) out = out ** (under ? -Number(e) : Number(e)); else if (under) no();
    if (t[i] === '%') { i++; out /= 100; }
    return out;
  };
  const atom = (): number => {
    if (t[i] === '(') { i++; const v = sum(); if (t[i++] !== ')') no(); return tail(v); }
    if (t[i] === '-') { i++; return -atom(); }
    const m = /^\d+(?:\.\d+)?/.exec(t.slice(i)) ?? no(); i += m[0].length;
    const v = Number(m[0]), mix = /^又(\d+)\/(\d+)/.exec(t.slice(i)), part = /^\/(\d+)(?![.\d⁰¹²³⁴⁵⁶⁷⁸⁹])/.exec(t.slice(i));
    if (mix) { i += mix[0].length; return v + Number(mix[1]) / Number(mix[2]); }
    if (part) { i += part[0].length; return tail(v / Number(part[1])); }
    return tail(v);
  };
  const times = (): number => { let v = atom(); while (t[i] === '×' || t[i] === '÷' || t[i] === '/') { const by = t[i++], w = atom(); v = by === '×' ? v * w : v / w; } return v; };
  const sum = (): number => { let v = times(); while (t[i] === '+' || t[i] === '-') { const by = t[i++], w = times(); v = by === '+' ? v + w : v - w; } return v; };
  try { const v = sum(); return i === t.length && Number.isFinite(v) ? v : null; } catch { return null; }
}
const same = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

/** 同一種單位換算用；不在表上的不換，也不說它錯 */
const UNIT: Record<string, readonly [kind: string, size: number]> = {
  毫米: ['長', 1], 公分: ['長', 10], 公尺: ['長', 1000], 公里: ['長', 1e6], 公克: ['重', 1], 公斤: ['重', 1000], 公噸: ['重', 1e6], 毫升: ['容', 1], 公升: ['容', 1000],
  平方公分: ['面', 1], 平方公尺: ['面', 1e4], 公畝: ['面', 1e6], 公頃: ['面', 1e8], 平方公里: ['面', 1e10], 立方公分: ['容', 1], 立方公尺: ['容', 1e6], 秒: ['時', 1], 分鐘: ['時', 60], 小時: ['時', 3600],
};
const HAN = '\\p{Script=Han}', SIDE = `(?:[\\d.()+\\-×÷/%${SUP}⁻…\\s]|又(?=\\s*\\d))`;
export interface Sum { text: string; ok: boolean; /** 等號兩邊依序算出來的數 */ values: number[] }
/** 一段話裡每一條算得動的等式。單位可以寫在數字後面或括號裡；有 x、□、比、大約的跳過 */
export function sums(text: string): Sum[] {
  const out: Sum[] = [], unit = `(?:\\s*\\(?${HAN}{1,4}\\)?)?`, part = `${SIDE}+${unit}`;
  // 算式中間的單位先拿掉（35 元 × 3），等號旁邊的留著，換算要用
  const t = flat(text).replace(new RegExp(`(\\d%?)\\s*(?!又)${HAN}{1,4}\\s*(?=[+\\-×÷)])`, 'gu'), '$1 ');
  for (const m of t.matchAll(new RegExp(`${part}(?:\\s*=\\s*${part})+(?![\\d.])`, 'gu'))) {
    const before = t.slice(0, m.index).trimEnd(), after = t.slice(m.index + m[0].length).trimStart();
    if (/[A-Za-z□?？△○°′≈<>≤≥∠|…]$|\d\s*[:：]$|[^\p{Script=Han}]=$/u.test(before) || new RegExp(`\\d\\s*${HAN}{1,2}$`, 'u').test(before)) continue;
    const sides = m[0].split('=').map((s) => { const [, sum = '', , name = ''] = new RegExp(`^(${SIDE}+)(\\(?(${HAN}+)\\)?)?$`, 'u').exec(s.trim()) ?? []; return { sum: sum.trim(), name }; });
    // 後面還接著 x、比、幾分幾秒的，最後那一段不完整
    if (/^(?:[A-Za-z□?？△○°′≈∠=|<>+\-×÷/\d(]|[:：]\s*\d)/.test(after)) sides.pop();
    // 「5 支 = 8 × 5 = 40 元」的第一段是說明，不是數
    if (sides.length > 2 && sides[0]!.name && calc(sides[0]!.sum) !== null && /^[\d.]+$/.test(sides[0]!.sum)) sides.shift();
    const values: number[] = []; let ok = true, clear = sides.length > 1;
    sides.forEach(({ sum, name }, k) => {
      const left = sides[k - 1], rest = /^(\d+)\s*…\s*(\d+)$/.exec(sum), by = rest && /^(\d+)\s*÷\s*(\d+)$/.exec(left?.sum ?? '');
      if (rest) { if (!by) clear = false; else { if (+by[2]! * +rest[1]! + +rest[2]! !== +by[1]! || +rest[2]! >= +by[2]!) ok = false; values.push(+rest[1]!); } return; }
      const v = calc(sum), was = values.at(-1);
      if (v === null) { clear = false; return; }
      values.push(v);
      if (!left || was === undefined) return;
      if (/…/.test(left.sum)) { clear = false; return; }
      const a = UNIT[left.name], b = UNIT[name];
      if (left.name && left.name !== name) { if (!name || !a || !b || a[0] !== b[0]) { if (!same(was, v)) clear = false; } else if (!same(was * a[1], v * b[1])) ok = false; } else if (!same(was, v)) ok = false;
    });
    if (clear) out.push({ text: sides.map((s) => `${s.sum}${s.name}`).join(' = '), ok, values });
  }
  return out;
}

/** 解說裡講別人怎麼算錯的那幾句，不拿來當答案；整句是「常見錯誤」「如果」的整句不看，「不是 75 度」只略過那一小段 */
const WRONG = /常見|容易|最常|如果|要是|若|以為|忘|才是用|選 |就(會|變)|誤|錯|只(考|算|寫|看|用)/, NOT = /不是|不能|不會|不等於|沒有|不夠|而不|則/;
export const plainly = (e: string): string => e.split(/(?<=[。！？])/).filter((s) => !WRONG.test(s)).map((s) => s.split(/(?=[，；、])/).filter((c) => !NOT.test(c)).join('')).join('');

/** 選項是一個數（可以帶單位）時，它是多少 */
export function valueOf(choice: string): { n: number; unit: string } | null {
  const m = new RegExp(`^(-?[\\d.]+(?:\\s*又\\s*\\d+/\\d+|/\\d+)?%?)\\s*(${HAN}{0,4})$`, 'u').exec(flat(choice).trim());
  if (m) { const n = calc(m[1]!); return n === null ? null : { n, unit: m[2]! }; }
  const p = /^(.+)分之(.+)$/.exec(choice), a = p && spoken(p[1]!), b = p && spoken(p[2]!);
  return a && b !== null ? { n: b / a, unit: '' } : null;
}

/** 一段話裡出現過的數，由前到後 */
const NUMBER = '-?\\d+(?:\\.\\d+)?(?:\\s*又\\s*\\d+/\\d+|/\\d+)?%?|[零一二兩三四五六七八九十]+分之[零一二兩三四五六七八九十]+';
const pick = (text: string, how: string): number[] => [...flat(text).matchAll(new RegExp(how, 'gu'))].flatMap((m) => valueOf(m[1]!.trim())?.n ?? []);
const sentences = (t: string): string[] => t.split(/(?<=[。！？])/);
/** 解說算出來、或說「就是這個」的數：等式右邊、「是、共、得」後面、每一句的最後一個 */
const results = (said: string): number[] => [...sums(said).flatMap((s) => s.values.slice(1)), ...pick(said, `(?:是|為|共|得|剩下?|要|成|有|=|所以|到|約)\\s*(${NUMBER})`), ...sentences(said).flatMap((s) => pick(s, `(${NUMBER})`).slice(-1))];

const plain = (t: string): string => flat(t).replace(/[\s。.!！?？]/g, '').toLowerCase(), ENGLISH = /^[a-z' ]+$/i;
/** 這段話有沒有提到這個選項。英文要整個字：bat 不算提到 at */
const tells = (text: string, choice: string): boolean => (ENGLISH.test(choice) ? new RegExp(`(^|[^a-z])${choice}([^a-z]|$)`, 'i').test(text) : plain(text).includes(plain(choice)));

/** 看一題。回傳對不上的地方；看不出來就是空的 */
export function doubtsOf(q: Asked): Doubt[] {
  const out: Doubt[] = [], add = (kind: Doubt['kind'], say: string) => { out.push({ id: q.id, kind, say }); }, list = q.choices;
  // 解說裡故意舉錯的例子，那一句會說它錯
  for (const s of sentences(q.explanation).filter((x) => !/錯|誤|以為|不對/.test(x)).flatMap(sums)) if (!s.ok) add('算式不對', s.text);
  if (!list || typeof q.answer !== 'number') return out;
  const mine = list[q.answer]!, values = list.map(valueOf), me = values[q.answer];
  if (new Set(list.map((c) => c.trim())).size < list.length) add('選項重複', list.join('／'));
  const twin = me && !/最簡|約分/.test(q.prompt) ? list.find((_, i) => i !== q.answer && values[i] && values[i].unit === me.unit && same(values[i].n, me.n)) : undefined;
  if (twin !== undefined) add('兩個選項一樣大', `「${mine}」和「${twin}」`);
  // 題目只有一條算式：直接算
  const ask = /^(?:計算)?\s*([^\p{Script=Han}]+?|[^\p{Script=Han}]*\d又\d[^\p{Script=Han}]*)\s*(?:=\s*[?？]?|的(?:值|答案|結果|和|差|積|商)?(?:是多少|為何)?[?？])$/u.exec(flat(q.prompt).trim()), sum = ask && calc(ask[1]!);
  if (me && sum !== null && !same(sum, me.n)) add('直接算的不一樣', `${ask![1]} = ${Math.round(sum * 1e6) / 1e6}，標的是「${mine}」`);
  if (values.every((v) => v !== null) && new Set(values.map((v) => v!.unit)).size === 1) {
    const got = results(plainly(q.explanation)), other = got.map((n) => list.findIndex((_, i) => same(values[i]!.n, n))).filter((i) => i >= 0).at(-1);
    if (other !== undefined && !got.some((n) => same(n, me!.n))) add('算出來是別的選項', `標的是「${mine}」，解說算出來是「${list[other]}」`);
    return out;
  }
  // 解說第一句多半就在說正確的那一個。後面才是別的選項為什麼不對，拿來比會一直誤報
  const first = plainly(sentences(q.explanation)[0]!), others = list.filter((c, i) => i !== q.answer && (ENGLISH.test(c) || plain(c).length > 1) && !plain(mine).includes(plain(c)) && tells(first, c));
  if (others.length === 1 && !tells(first, mine)) add('解說說的是別的選項', `標的是「${mine}」，解說先提到「${others[0]}」`);
  return out;
}
/** 整個題庫一起看：每一題，加上同一題出現兩次、答案卻不同 */
export function doubtsIn(all: readonly Asked[]): Doubt[] {
  const by = new Map<string, Asked>(), out = all.flatMap(doubtsOf);
  for (const q of all) {
    const k = plain(q.prompt) + (q.figure ?? ''), old = by.get(k), mine = q.choices?.[q.answer as number], his = old?.choices?.[old.answer as number];
    if (!old) by.set(k, q);
    // 兩題的選項不一樣，各有各的答案；對方的答案也在自己的選項裡，才是對不上
    else if (mine && his && mine !== his && (q.choices!.includes(his) || old.choices!.includes(mine))) out.push({ id: q.id, kind: '同一題兩種答案', say: `標的是「${mine}」，${old.id} 標的是「${his}」` });
  }
  return out;
}

const ROOT = `${import.meta.dir}/..`;
/** 看過、確定沒有錯的：題號、對不上的地方（要一模一樣才算數）、為什麼沒有錯 */
export const seen = (): string[][] => readFileSync(`${ROOT}/data/bank-seen.tsv`, 'utf-8').trim().split('\n').slice(1).map((l) => l.split('\t'));
export const unseen = (doubts: readonly Doubt[], known = seen()): Doubt[] => doubts.filter((d) => !known.some(([id, say]) => id === d.id && say === d.say));
export const files = (dir = `${ROOT}/data/questions`): { file: string; questions: Question[] }[] =>
  readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((file) => ({ file, questions: questionFileSchema.parse(JSON.parse(readFileSync(`${dir}/${file}`, 'utf-8'))).questions }));

if (import.meta.main) {
  const all = files().flatMap((f) => f.questions), bad = doubtsIn(all), left = unseen(bad);
  for (const d of left) console.log(`${d.id}\t${d.say}\t${d.kind}`);
  console.log(`${all.length} 題，對不上 ${bad.length} 處，其中 ${bad.length - left.length} 處看過沒有錯，還要看 ${left.length} 處`);
  if (process.argv.includes('--power')) {
    const by = new Map<string, [number, number]>(), odd = new Set(bad.map((d) => d.id));
    for (const q of all) if (typeof q.answer === 'number' && !odd.has(q.id)) q.choices?.forEach((_, i) => {
      if (i === q.answer) return;
      const k = q.id.split('-')[0]!, n = by.get(k) ?? [0, 0]; n[0]++; if (doubtsOf({ ...q, answer: i }).length) n[1]++; by.set(k, n);
    });
    for (const [k, [n, hit]] of by) console.log(`${k}：標到別的選項 ${n} 種，抓到 ${hit}（${Math.round((hit / n) * 100)}%）`);
  }
}
