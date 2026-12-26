/** 數學的動手題：自己輸入數字（題目沿用現場出題的句型）、在數線上點位置 */
import type { HandDraft, HandMake, HandSkill } from './hands-core.ts';
import { arrange, gcd, lcm, lowest, mixed, raw, signed, tidy, type Frac, type Level, type Rng, type Skill } from './mathgen-core.ts';
import { GRADE3 } from './mathgen-g3.ts';
import { GRADE5 } from './mathgen-g5.ts';

// ── 輸入數字 ─────────────────────────────

/** 題目本身就列出選項的句子，改成自己輸入會變得很怪 */
const LISTED = /其中一種|下面|哪一個說法/;
/** 改寫成帶分數或假分數的題目：照抄題目的數字也相等，會算對 */
const REWRITE = /寫成(帶|假)分數/;
/** 沿用同一批句型：答案是一個數字或分數、不用看圖、不是「3 公分 5 毫米」這種寫法的，才改成自己輸入。國一每一題都給負號，免得有負號的那格就是提示 */
export const typed = (skills: readonly Skill[], grade: number, level: Level): HandMake => (r) => {
  const skill = r.of(skills), d = skill.make[level].length ? r.of(skill.make[level])(r) : null;
  if (!d || typeof d.a === 'string' || d.f || d.figure || LISTED.test(d.q) || REWRITE.test(d.q) || !arrange(d, grade, r)) return null;
  const more = { q: d.q, s: d.s, unitId: skill.unitId, unit: d.u, ...(grade === 7 ? { signed: true } : {}) }, tail = d.u ? ` ${d.u}` : '';
  if (typeof d.a === 'number') return { kind: 'number', form: 'plain', accept: [`${tidy(d.a)}`], shown: signed(tidy(d.a)) + tail, ...more };
  // 剛好是整數的分數不出，免得孩子不知道該寫 1 還是 8/8
  if (d.a[0] % d.a[1] === 0) return null;
  if (grade === 7) { const flip = d.a[1] < 0 ? -1 : 1, a: Frac = [d.a[0] * flip, d.a[1] * flip]; return { kind: 'number', form: 'fraction', accept: [raw(a)], shown: signed(a) + tail, ...more }; }
  // 三、四年級還沒學約分，照原來的分母寫；四年級要能寫帶分數
  const text = grade <= 3 ? raw(d.a) : grade === 4 ? mixed(d.a) : lowest(d.a);
  return { kind: 'number', form: grade <= 3 ? 'fraction' : 'mixed', accept: [raw(d.a)], shown: text + tail, ...more };
};

// ── 數線 ─────────────────────────────

/** 從 lo 開始，每一大格分成 cut 小格，一共 big 大格；每大格寫一個數字 */
export interface Ruler { lo: number; /** 一大格是多少 */ unit: number; big: number; cut: number }
const ruler = ({ lo, unit, big, cut }: Ruler) => ({ n: big * cut, labels: Array.from({ length: big + 1 }, (_, i) => [i * cut, signed(tidy(lo + i * unit))] as const) });
export const drawn = (q: string, on: Ruler, at: number, shown: string, s: string, unitId: string): HandDraft | null =>
  !Number.isInteger(at) || at <= 0 || at >= on.big * on.cut || at % on.cut === 0 ? null : { kind: 'line', q, ...ruler(on), accept: [`${at}`], shown, s, unitId };
/** 每一小格多大、從哪裡數起 */
export const counted = (on: Ruler, at: number, step: string): string => { const base = Math.floor(at / on.cut); return `一大格分成 ${on.cut} 小格，一小格是 ${step}。從 ${signed(tidy(on.lo + base * on.unit))} 往右數 ${at - base * on.cut} 小格就是答案。`; };
export const point = (what: string): string => `在數線上點出 ${what} 的位置。`;

const whole = (r: Rng, unit: number, cut: number, big: number): { on: Ruler; at: number; x: number; step: number } => {
  const lo = r.n(0, Math.floor(9000 / unit) - big) * unit, on = { lo, unit, big, cut }, at = r.n(1, big * cut - 1);
  return { on, at, x: lo + at * (unit / cut), step: unit / cut };
};
const NUM = 'math-3-number', FRAC3 = 'math-3-fraction', DEC3 = 'math-3-decimal', FD5 = 'math-5-frac-dec', RATE = 'math-5-rate';

const int1: HandMake = (r) => { const { on, at, x, step } = whole(r, r.of([100, 1000]), 10, r.n(1, 2)); return drawn(point(`${x}`), on, at, `${x}`, counted(on, at, `${step}`), NUM); };
const int2: HandMake = (r) => { const [unit, cut] = r.of([[100, 5], [100, 4], [1000, 5], [1000, 4], [500, 5], [200, 4]] as const), { on, at, x, step } = whole(r, unit, cut, r.n(2, 4)); return drawn(point(`${x}`), on, at, `${x}`, `${counted(on, at, `${step}`)}要先算一小格是多少，不是每一條數線都是 10 格。`, NUM); };
const int3: HandMake = (r) => {
  const [unit, cut] = r.of([[100, 10], [100, 5], [1000, 10], [1000, 5]] as const), { on, at, x, step } = whole(r, unit, cut, 2), move = r.n(2, cut - 1), more = r.n(0, 1) === 1, from = more ? at - move : at + move;
  if (from < 1 || from >= on.big * cut) return null;
  const base = tidy(on.lo + from * step), d = move * step;
  return drawn(`比 ${base} ${more ? '多' : '少'} ${d} 的數在哪裡？在數線上點出來。`, on, at, `${x}`, `${base} ${more ? '+' : '−'} ${d} = ${x}。${counted(on, at, `${step}`)}`, NUM);
};

const frac1: HandMake = (r) => { const d = r.n(3, 12), k = r.n(1, d - 1), on = { lo: 0, unit: 1, big: 1, cut: d }; return drawn(point(`${k}/${d}`), on, k, `${k}/${d}`, `0 到 1 平分成 ${d} 份，一份是 1/${d}。從 0 往右數 ${k} 份，就是 ${k}/${d}。`, FRAC3); };
const frac2: HandMake = (r) => { const d = r.n(4, 12), k = r.n(2, d - 1), on = { lo: 0, unit: 1, big: 1, cut: d }; return drawn(`${k} 個 1/${d} 合起來，在數線上的哪裡？`, on, k, `${k}/${d}`, `0 到 1 平分成 ${d} 份，一份是 1/${d}，${k} 個 1/${d} 是 ${k}/${d}。`, FRAC3); };
const frac3: HandMake = (r) => {
  const d = r.n(5, 12), a = r.n(1, d - 1), b = r.n(1, d - 1), add = r.n(0, 1) === 1, k = add ? a + b : a - b;
  return k <= 0 || k >= d ? null : drawn(`${a}/${d} ${add ? '+' : '−'} ${b}/${d} 的答案在哪裡？在數線上點出來。`, { lo: 0, unit: 1, big: 1, cut: d }, k, `${k}/${d}`, `分母相同，把份數${add ? '相加' : '相減'}：${a}/${d} ${add ? '+' : '−'} ${b}/${d} = ${k}/${d}。0 到 1 平分成 ${d} 份，從 0 往右數 ${k} 份。`, FRAC3);
};

const tenth = (r: Rng, big: number) => { const on = { lo: r.n(0, 12), unit: 1, big, cut: 10 }, at = r.n(1, big * 10 - 1); return { on, at, x: tidy(on.lo + at / 10) }; };
const dec1: HandMake = (r) => { const { on, at, x } = tenth(r, 1); return drawn(point(`${x}`), on, at, `${x}`, counted(on, at, '0.1'), DEC3); };
const dec2: HandMake = (r) => { const { on, at, x } = tenth(r, 2), k = Math.round(x * 10); return drawn(r.of([point(`${x}`), `${k} 個 0.1 合起來，在數線上的哪裡？`]), on, at, `${x}`, `${k} 個 0.1 是 ${x}。${counted(on, at, '0.1')}`, DEC3); };
const dec3: HandMake = (r) => {
  const { on, at, x } = tenth(r, 2), move = r.n(3, 15), add = r.n(0, 1) === 1, a = tidy(add ? x - move / 10 : x + move / 10), b = tidy(move / 10);
  return a <= 0 || Number.isInteger(a) ? null : drawn(`${a} ${add ? '+' : '−'} ${b} 的答案在哪裡？在數線上點出來。`, on, at, `${x}`, `${a} ${add ? '+' : '−'} ${b} = ${x}。${counted(on, at, '0.1')}`, DEC3);
};

/** 分數放在分得更細的數線上，要先擴分 */
export const finer = (unitId: string): HandMake => (r) => {
  const d = r.n(2, 6), m = r.n(2, 4), k = r.n(1, d - 1), cut = d * m;
  return cut > 12 || gcd(k, d) > 1 ? null : drawn(point(`${k}/${d}`), { lo: 0, unit: 1, big: 1, cut }, k * m, `${k}/${d}`, `0 到 1 平分成 ${cut} 小格，一小格是 1/${cut}。${k}/${d} = ${k * m}/${cut}，所以從 0 往右數 ${k * m} 小格。`, unitId);
};
export const cent = (unitId: string): HandMake => (r) => { const lo = r.n(2, 98) / 10, on = { lo, unit: 0.1, big: 2, cut: 10 }, at = r.n(1, 19), x = tidy(lo + at / 100); return drawn(point(`${x}`), on, at, `${x}`, counted(on, at, '0.01'), unitId); };
export const beyond = (unitId: string): HandMake => (r) => {
  const d = r.n(3, 6), big = r.n(2, 3), k = r.n(d + 1, big * d - 1), both = lowest([k, d]);
  return gcd(k, d) > 1 || big * d > 18 ? null : drawn(point(r.of([`${k}/${d}`, both])), { lo: 0, unit: 1, big, cut: d }, k, `${k}/${d}（也就是 ${both}）`, `每一大格是 1，平分成 ${d} 小格，一小格是 1/${d}。${k}/${d} 是 ${both}，從 ${Math.floor(k / d)} 再往右數 ${k % d} 小格。`, unitId);
};
/** 小數、百分率放在用分數分格的數線上 */
const convert: HandMake = (r) => {
  const cut = r.of([4, 5, 8, 10, 20]), k = r.n(1, cut - 1), x = tidy(k / cut), pct = r.n(0, 1) === 1 && Number.isInteger(x * 100), text = pct ? `${tidy(x * 100)}%` : `${x}`;
  return drawn(point(text), { lo: 0, unit: 1, big: 1, cut }, k, text, `0 到 1 平分成 ${cut} 小格，一小格是 1 ÷ ${cut} = ${tidy(1 / cut)}。${pct ? `${text} = ${x}，` : ''}${x} ÷ ${tidy(1 / cut)} = ${k}，從 0 往右數 ${k} 小格。`, pct ? RATE : FD5);
};
const unlike: HandMake = (r) => {
  const b = r.n(2, 6), d = r.n(2, 6), a: Frac = [r.n(1, b - 1), b], c: Frac = [r.n(1, d - 1), d], cut = lcm(b, d), add = r.n(0, 1) === 1, x = a[0] * (cut / b), y = c[0] * (cut / d), k = add ? x + y : x - y;
  if (b === d || cut > 12 || gcd(...a) > 1 || gcd(...c) > 1 || k <= 0 || k % cut === 0) return null;
  const big = k > cut ? 2 : 1, op = add ? '+' : '−';
  return big * cut > 24 ? null : drawn(`${raw(a)} ${op} ${raw(c)} 的答案在哪裡？在數線上點出來。`, { lo: 0, unit: 1, big, cut }, k, lowest([k, cut]), `先通分：${raw(a)} = ${x}/${cut}，${raw(c)} = ${y}/${cut}，${x}/${cut} ${op} ${y}/${cut} = ${k}/${cut}。一小格是 1/${cut}，從 0 往右數 ${k} 小格。`, FD5);
};
const times: HandMake = (r) => {
  const d = r.n(3, 8), a = r.n(1, d - 1), k = r.n(2, 5), at = a * k, big = Math.floor(at / d) + 1;
  return gcd(a, d) > 1 || at % d === 0 || big > 3 || big * d > 24 ? null : drawn(`${a}/${d} 的 ${k} 倍在哪裡？在數線上點出來。`, { lo: 0, unit: 1, big, cut: d }, at, lowest([at, d]), `分子乘以 ${k}，分母不變：${a}/${d} × ${k} = ${at}/${d}。一小格是 1/${d}，從 0 往右數 ${at} 小格。`, FD5);
};

export const MATH3: readonly HandSkill[] = [
  { id: 'number', unitId: NUM, name: '自己輸入數字', make: { 1: [typed(GRADE3, 3, 1)], 2: [typed(GRADE3, 3, 2)], 3: [typed(GRADE3, 3, 3)] } },
  { id: 'line', unitId: NUM, name: '在數線上點位置', make: { 1: [int1, frac1, dec1], 2: [int2, frac2, dec2], 3: [int3, frac3, dec3] } },
];
export const MATH5: readonly HandSkill[] = [
  { id: 'number', unitId: 'math-5-operations', name: '自己輸入數字', make: { 1: [typed(GRADE5, 5, 1)], 2: [typed(GRADE5, 5, 2)], 3: [typed(GRADE5, 5, 3)] } },
  { id: 'line', unitId: FD5, name: '在數線上點位置', make: { 1: [finer(FD5), cent(FD5)], 2: [beyond(FD5), convert], 3: [unlike, times] } },
];
