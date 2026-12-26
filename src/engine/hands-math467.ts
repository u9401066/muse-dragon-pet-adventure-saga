/** 四、六年級與國一的數學動手題：輸入數字沿用現場出題的句型，數線題照各年級的課綱另外出 */
import type { HandMake, HandSkill } from './hands-core.ts';
import { beyond, cent, counted, drawn, finer, point, typed, type Ruler } from './hands-math.ts';
import { gcd, lcm, lowest, mixed, par, raw, signed, tidy, type Frac, type Skill } from './mathgen-core.ts';
import { GRADE4 } from './mathgen-g4.ts';
import { GRADE6 } from './mathgen-g6.ts';
import { GRADE7 } from './mathgen-g7.ts';

const number = (skills: readonly Skill[], grade: number, unitId: string): HandSkill => ({ id: 'number', unitId, name: '自己輸入數字', make: { 1: [typed(skills, grade, 1)], 2: [typed(skills, grade, 2)], 3: [typed(skills, grade, 3)] } });
const where = (what: string): string => `${what} 的答案在哪裡？在數線上點出來。`;
/** 0 到 big，每 1 分成 cut 小格 */
const ones = (big: number, cut: number): Ruler => ({ lo: 0, unit: 1, big, cut });

// ── 四年級：大數、兩位小數、等值分數、帶分數 ─────────────────

const BIG = 'math-4-number', PART = 'math-4-decimal';
const large: HandMake = (r) => {
  const unit = r.of([10000, 100000]), big = r.n(1, 2), on = { lo: r.n(1, 9 - big) * unit, unit, big, cut: 10 }, at = r.n(1, big * 10 - 1), x = on.lo + at * unit / 10;
  return drawn(point(`${x}`), on, at, `${x}`, counted(on, at, `${unit / 10}`), BIG);
};
const larger: HandMake = (r) => {
  const unit = r.of([10000, 100000]), cut = r.of([5, 10]), on = { lo: r.n(1, 7) * unit, unit, big: 2, cut }, step = unit / cut, at = r.n(1, 2 * cut - 1), move = r.n(2, cut - 1), more = r.n(0, 1) === 1, from = more ? at - move : at + move, x = on.lo + at * step, base = on.lo + from * step;
  return from < 1 || from >= 2 * cut ? null : drawn(`比 ${base} ${more ? '多' : '少'} ${move * step} 的數在哪裡？在數線上點出來。`, on, at, `${x}`, `${base} ${more ? '+' : '−'} ${move * step} = ${x}。${counted(on, at, `${step}`)}`, BIG);
};
/** 同分母的假分數、帶分數加減，答案會跨過 1 */
const over: HandMake = (r) => {
  const d = r.n(4, 8), add = r.n(0, 1) === 1, a = r.n(2, 2 * d), b = r.n(2, 2 * d - 1), k = add ? a + b : a - b;
  return a % d === 0 || b % d === 0 || k <= d || k >= 3 * d || k % d === 0 ? null : drawn(where(`${mixed([a, d])} ${add ? '+' : '−'} ${mixed([b, d])}`), ones(3, d), k, mixed([k, d]), `先都換成假分數：${a}/${d} ${add ? '+' : '−'} ${b}/${d} = ${k}/${d}，也就是 ${mixed([k, d])}。從 ${Math.floor(k / d)} 往右數 ${k % d} 小格。`, PART);
};
const tenths: HandMake = (r) => {
  const on = { lo: r.n(2, 80) / 10, unit: 0.1, big: 2, cut: 10 }, at = r.n(1, 19), x = tidy(on.lo + at / 100), b = r.n(11, 199) / 100, add = r.n(0, 1) === 1, a = tidy(add ? x - b : x + b);
  return a <= 0 ? null : drawn(where(`${a} ${add ? '+' : '−'} ${b}`), on, at, `${x}`, `小數點對齊再算：${a} ${add ? '+' : '−'} ${b} = ${x}。${counted(on, at, '0.01')}`, PART);
};

// ── 六年級：比值、分數除法、百分率、比例分配 ─────────────────

const RATIO = 'math-6-ratio', DIVIDE = 'math-6-divide';
const worth: HandMake = (r) => {
  const b = r.n(3, 8), a = r.n(1, 3 * b - 1), k = r.n(2, 5), big = Math.floor(a / b) + 1;
  return gcd(a, b) > 1 || big * b > 24 ? null : drawn(`${a * k}：${b * k} 的比值在哪裡？在數線上點出來。`, ones(big, b), a, lowest([a, b]), `比值是前項除以後項：${a * k} ÷ ${b * k} = ${raw([a, b])}。0 到 1 平分成 ${b} 小格，從 0 往右數 ${a} 小格。`, RATIO);
};
const percent: HandMake = (r) => {
  const cut = r.of([4, 5, 10, 20]), k = r.n(1, cut - 1), all = r.of([20, 40, 60, 80, 200, 400]), x = all * k / cut;
  return drawn(`${all} 的 ${tidy(k / cut * 100)}% 在哪裡？在數線上點出來。`, { lo: 0, unit: all, big: 1, cut }, k, `${tidy(x)}`, `${all} × ${tidy(k / cut)} = ${tidy(x)}。0 到 ${all} 平分成 ${cut} 小格，一小格是 ${tidy(all / cut)}，從 0 往右數 ${k} 小格。`, RATIO);
};
const divided: HandMake = (r) => {
  const a: Frac = [r.n(1, 7), r.n(2, 8)], b: Frac = r.n(0, 2) === 0 ? [r.n(2, 6), 1] : [r.n(1, 7), r.n(2, 8)], g = gcd(a[0] * b[1], a[1] * b[0]), n = a[0] * b[1] / g, d = a[1] * b[0] / g, big = Math.floor(n / d) + 1;
  if (gcd(...a) > 1 || gcd(...b) > 1 || a[0] >= a[1] || (b[1] > 1 && b[0] >= b[1]) || d < 3 || d > 12 || big > 3 || big * d > 24) return null;
  const by = b[1] === 1 ? `${b[0]}` : raw(b);
  return drawn(where(`${raw(a)} ÷ ${by}`), ones(big, d), n, lowest([n, d]), `除以 ${by}，就是乘以 ${b[0] === 1 ? b[1] : `${b[1]}/${b[0]}`}：${raw(a)} ÷ ${by} = ${n}/${d}。一小格是 1/${d}，從 0 往右數 ${n} 小格。`, DIVIDE);
};
/** 把一段路照比分成兩段 */
const share: HandMake = (r) => {
  const a = r.n(1, 7), b = r.n(1, 7), all = (a + b) * r.n(2, 9), [from, to] = r.of([['村口', '磨坊'], ['城門', '牧場'], ['鐘樓', '碼頭'], ['旅店', '修院']] as const), x = all * a / (a + b);
  return a + b < 4 || gcd(a, b) > 1 ? null : drawn(`${from}在 0，${to}在 ${all}。茶亭把這段路分成 ${a}：${b}，${from}這邊是 ${a} 份。茶亭在哪裡？`, { lo: 0, unit: all, big: 1, cut: a + b }, a, `${x}`, `全長是 ${a} + ${b} = ${a + b} 份，一份是 ${all} ÷ ${a + b} = ${all / (a + b)}。從 0 往右數 ${a} 份，就是 ${x}。`, RATIO);
};
const blend: HandMake = (r) => {
  const cut = r.of([6, 8, 10, 12]), pick = (): Frac => { const d = r.of([2, 3, 4, 5, 6].filter((x) => cut % x === 0)); return [r.n(1, d - 1), d]; }, a = pick(), b = pick(), c = pick(), v = a[0] / a[1] + b[0] / b[1] * (c[0] / c[1]), k = v * cut, big = Math.floor(v) + 1;
  if ([a, b, c].some((x) => gcd(...x) > 1) || Math.abs(k - Math.round(k)) > 1e-9) return null;
  const n = Math.round(k), p: Frac = [b[0] * c[0], b[1] * c[1]];
  return big * cut > 24 ? null : drawn(where(`${raw(a)} + ${raw(b)} × ${raw(c)}`), ones(big, cut), n, lowest([n, cut]), `先乘再加：${raw(b)} × ${raw(c)} = ${lowest(p)}，${raw(a)} + ${lowest(p)} = ${n}/${cut}。一小格是 1/${cut}，從 0 往右數 ${n} 小格。`, DIVIDE);
};

// ── 國一：負數、相反數、中點、距離、方程式的解 ─────────────────

const INT = 'math-7-numbers', LINEAR = 'math-7-linear';
/** 跨過 0 的數線：一大格 unit，分成 cut 小格 */
const across = (lo: number, unit: number, big: number, cut: number): Ruler => ({ lo: lo * unit, unit, big, cut });
const below: HandMake = (r) => {
  const cut = r.of([5, 10]), unit = r.of([cut, cut * 2]), on = across(r.n(-3, -1), unit, cut === 5 ? r.n(2, 4) : 2, cut), at = r.n(1, on.big * cut - 1), x = on.lo + at * unit / cut;
  return x >= 0 ? null : drawn(point(signed(x)), on, at, signed(x), `${counted(on, at, `${unit / cut}`)}負數在 0 的左邊，離 0 越遠就越小。`, INT);
};
const mirror: HandMake = (r) => {
  const on = across(-2, 5, 4, 5), a = r.n(-9, 9), at = -a + 10;
  return a % 5 === 0 ? null : drawn(`${signed(a)} 的相反數在哪裡？在數線上點出來。`, on, at, signed(-a), `相反數和原來的數離 0 一樣遠，在 0 的另一邊。${signed(a)} 的相反數是 ${signed(-a)}。`, INT);
};
const minus: HandMake = (r) => {
  const d = r.n(2, 6), k = -r.n(1, 3 * d - 1), dec = (d === 2 || d === 5 || d === 4) && r.n(0, 1) === 1, text = dec ? signed(tidy(k / d)) : signed([k, d]);
  return k % d === 0 || gcd(-k, d) > 1 ? null : drawn(point(text), across(-3, 1, r.n(3, 4), d), k + 3 * d, text, `一大格是 1，平分成 ${d} 小格，一小格是 ${d === 2 || d === 5 || d === 4 ? `1/${d}，也就是 ${tidy(1 / d)}` : `1/${d}`}。從 0 往左數 ${-k} 小格就是 ${text}。`, INT);
};
const middle: HandMake = (r) => {
  const a = r.n(-10, 8), b = r.n(a + 4, 10), on = across(-2, 5, 4, 5), m = (a + b) / 2;
  return a >= 0 || !Number.isInteger(m) || m % 5 === 0 ? null : drawn(`A 點是 ${signed(a)}，B 點是 ${signed(b)}。A 和 B 的正中間在哪裡？`, on, m + 10, signed(m), `(${signed(a)} + ${par(b)}) ÷ 2 = ${signed(m)}。它離 A 和 B 都是 ${(b - a) / 2}。`, INT);
};
const reach: HandMake = (r) => {
  const a = r.n(-9, 9), d = r.n(2, 12), left = r.n(0, 1) === 1, x = left ? a - d : a + d;
  return Math.abs(x) > 9 || x % 5 === 0 || (a > 0 && x > 0) ? null : drawn(`和 ${signed(a)} 的距離是 ${d}，而且比 ${signed(a)} ${left ? '小' : '大'}的數在哪裡？`, across(-2, 5, 4, 5), x + 10, signed(x), `比較${left ? '小' : '大'}的數在${left ? '左' : '右'}邊，從 ${signed(a)} 往${left ? '左' : '右'}數 ${d} 格：${signed(a)} ${left ? '−' : '+'} ${d} = ${signed(x)}。`, INT);
};
/** 係數是負的，或兩邊都有 x */
const solved: HandMake = (r) => {
  const x = r.n(-9, 9), a = r.n(-6, 7), c = r.n(0, 1) ? r.n(-4, 5) : 0, b = r.n(-20, 20), right = (a - c) * x + b, times = (k: number): string => (k === 1 ? 'x' : k === -1 ? '−x' : `${signed(k)}x`), plus = (n: number): string => ` ${n < 0 ? '−' : '+'} ${Math.abs(n)}`;
  if (x % 5 === 0 || a === 0 || a === c || Math.abs(a) === 1 && c === 0 || b === 0 || Math.abs(right) > 60 || c !== 0 && right === 0) return null;
  return drawn(`解方程式 ${times(a)}${plus(b)} = ${c ? `${times(c)}${plus(right)}` : signed(right)}，x 在哪裡？在數線上點出來。`, across(-2, 5, 4, 5), x + 10, `x = ${signed(x)}`, `${c ? `把 x 都移到左邊，數字都移到右邊：${times(a - c)}` : `先把 ${signed(b)} 移到右邊：${times(a)}`} = ${signed(right - b)}${a - c === 1 ? '' : `，x = ${signed(x)}`}。`, LINEAR);
};
/** 分數的加減，答案是負的或跨過 0 */
const crossing: HandMake = (r) => {
  const b = r.n(2, 6), d = r.n(2, 6), a: Frac = [-r.n(1, b - 1), b], c: Frac = [r.n(1, d - 1), d], cut = lcm(b, d), add = r.n(0, 1) === 1, x = a[0] * (cut / b), y = c[0] * (cut / d), k = add ? x + y : x - y;
  if (b === d || cut > 12 || gcd(b, -a[0]) > 1 || gcd(...c) > 1 || k === 0 || k % cut === 0) return null;
  return drawn(where(`${signed(a)} ${add ? '+' : '−'} ${raw(c)}`), across(k < -cut ? -2 : -1, 1, 2, cut), k + (k < -cut ? 2 : 1) * cut, signed([k, cut]), `先通分：${signed(a)} = −${-x}/${cut}，${raw(c)} = ${y}/${cut}。答案是 ${k < 0 ? '−' : ''}${Math.abs(k)}/${cut}，從 0 往${k < 0 ? '左' : '右'}數 ${Math.abs(k)} 小格。`, INT);
};

export const MATH4: readonly HandSkill[] = [
  number(GRADE4, 4, 'math-4-muldiv'),
  { id: 'line', unitId: BIG, name: '在數線上點位置', make: { 1: [large, cent(PART)], 2: [larger, beyond(PART), finer(PART)], 3: [over, tenths] } },
];
export const MATH6: readonly HandSkill[] = [
  number(GRADE6, 6, DIVIDE),
  { id: 'line', unitId: RATIO, name: '在數線上點位置', make: { 1: [worth, percent], 2: [divided], 3: [share, blend] } },
];
export const MATH7: readonly HandSkill[] = [
  number(GRADE7, 7, INT),
  { id: 'line', unitId: INT, name: '在數線上點位置', make: { 1: [below, mirror], 2: [minus, middle], 3: [reach, solved, crossing] } },
];
