/** 四、六年級與國一數學的另一套解法：只看題幹（和附圖）重算，能用逐一嘗試的就逐一嘗試，不用出題程式的公式 */
import { chart, grid, read as see, table, type Figure } from './figure-reader.ts';

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** 上標還原成普通數字，前面加 ^ */
export const plain = (s: string): string => s.replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${[...m].map((c) => (c === '⁻' ? '−' : SUP.indexOf(c))).join('')}`);
export const NUM = String.raw`\d+又\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?`;
export const value = (s: string): number => {
  if (s.startsWith('−')) return -value(s.slice(1));
  const m = /^(\d+)又(\d+)\/(\d+)$/.exec(s), f = /^(\d+)\/(\d+)$/.exec(s);
  return m ? Number(m[1]) + Number(m[2]) / Number(m[3]) : f ? Number(f[1]) / Number(f[2]) : Number(s);
};
/** 四則、次方、括號、省略乘號的代數式；另寫的直譯器 */
export function calc(text: string, at: Record<string, number> = {}): number {
  const t = plain(text).match(/\d+又\d+\/\d+|\d+(?:\.\d+)?|[a-z]|[+−×÷()^/|]/g) ?? [];
  let i = 0;
  const atom = (): number => {
    const c = t[i++];
    if (c === '(') { const v = add(); if (t[i++] !== ')') throw new Error(`括號不對：${text}`); return v; }
    if (c === '|') { const v = add(); if (t[i++] !== '|') throw new Error(`絕對值不對：${text}`); return Math.abs(v); }
    if (c === undefined) throw new Error(`算式不完整：${text}`);
    if (/[a-z]/.test(c)) { if (!(c in at)) throw new Error(`不知道 ${c}：${text}`); return at[c]!; }
    return value(c);
  };
  const power = (): number => { const v = atom(); if (t[i] !== '^') return v; i++; const neg = t[i] === '−' ? (i++, -1) : 1; return v ** (neg * atom()); };
  // 分數線和省略的乘號比 × ÷ 先算
  const tight = (): number => { let v = power(); for (;;) { if (t[i] === '/') { i++; v /= power(); } else if (t[i] !== undefined && /[a-z(]/.test(t[i]!)) v *= power(); else return v; } };
  const sign = (): number => (t[i] === '−' ? (i++, -sign()) : tight());
  const mul = (): number => { let v = sign(); while (t[i] === '×' || t[i] === '÷') v = t[i++] === '×' ? v * sign() : v / sign(); return v; };
  const add = (): number => { let v = mul(); while (t[i] === '+' || t[i] === '−') v = t[i++] === '+' ? v + mul() : v - mul(); return v; };
  const v = add();
  if (i !== t.length) throw new Error(`算不完：${text}`);
  return v;
}
export const same = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

type Want = number | string | ((choice: string) => boolean);
/** n 是題幹裡的數（含負號），p 是題幹，f 是附圖 */
type Solve = (n: number[], p: string, f: Figure) => Want;
export type Judge = Record<string, readonly (readonly [RegExp, Solve])[]>;

const numbers = (s: string): number[] => [...s.matchAll(new RegExp(`(?:(?<=[(（ |「]|^|是|著|在|=)−)?(?:${NUM})`, 'g'))].map((m) => value(m[0]));
const total = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0);
const range = (lo: number, hi: number): number[] => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const only = (list: readonly number[], ok: (x: number) => boolean): number => { const hit = list.filter(ok); if (hit.length !== 1) throw new Error(`符合的有 ${hit.length} 個：${hit.slice(0, 5)}`); return hit[0]!; };
const first = (from: number, ok: (x: number) => boolean): number => { for (let x = from; x < from + 2_000_000; x++) if (ok(x)) return x; throw new Error('找不到'); };
const prime = (n: number): boolean => n > 1 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d);
const divisors = (n: number): number[] => range(1, n).filter((d) => n % d === 0);
const near = (x: number, step: number): number => { const low = x - (x % step); return x - low >= step / 2 ? low + step : low; };
const names = (p: string, re: RegExp): string[] => [...p.matchAll(re)].map((m) => m[1]!);
const say = (n: number): string => `${Math.round(n * 1e6) / 1e6}`;
const val = (c: string): number => value(new RegExp(`^−?(?:${NUM})`).exec(c)?.[0] ?? 'x');
/** 兩個數量誰多：答案同時要有名字和數 */
const versus = (a: string, b: string, x: number, y: number) => (c: string): boolean => { const d = Math.abs(x - y); if (d === 0) throw new Error('一樣多'); return c.startsWith(x > y ? a : b) && !c.includes(x > y ? b : a) && numbers(c).some((n) => same(n, d)); };
const pick = (list: readonly string[], v: readonly number[], most: boolean): string => { const best = most ? Math.max(...v) : Math.min(...v); if (v.filter((x) => x === best).length !== 1) throw new Error('並列'); return list[v.indexOf(best)]!; };
const metres = (s: string): number[] => [...s.matchAll(/(\d+) 公里(?: (\d+) 公尺)?|(\d+) 公尺/g)].map((m) => (m[1] ? Number(m[1]) * 1000 + Number(m[2] ?? 0) : Number(m[3])));
const far = (m: number) => (c: string): boolean => metres(c)[0] === m && metres(c).length === 1;
const clocks = (s: string): number[] => [...s.matchAll(/(隔天)?(上午|中午|下午|今晚|午夜)? ?(\d+) 時(?!間)(?: (\d+) 分(?!鐘))?/g)].map((m) => { const h = Number(m[3]), half = m[2] === '上午' ? h % 12 : m[2] === '下午' || m[2] === '中午' ? (h % 12) + 12 : h; return half * 60 + Number(m[4] ?? 0) + (m[1] ? 1440 : 0); });
const spans = (s: string): number[] => [...s.matchAll(/(\d+) 小時(?: (\d+) 分鐘)?|(\d+) 分鐘/g)].map((m) => (m[1] ? Number(m[1]) * 60 + Number(m[2] ?? 0) : Number(m[3])));
const moment = (t: number) => (c: string): boolean => clocks(c)[0] === t;
const lasting = (t: number) => (c: string): boolean => spans(c)[0] === t;
/** 所有的排法 */
const orders = (d: readonly string[]): string[] => (d.length < 2 ? [...d] : d.flatMap((c, i) => orders(d.filter((_, j) => j !== i)).map((t) => c + t)));
const HAN = '零一二三四五六七八九';
/** 中文數字讀成數 */
const han = (s: string): number => { const [hi, lo] = s.includes('萬') ? s.split('萬') as [string, string] : ['', s], part = (t: string): number => { let v = 0, d = 0; for (const c of t) { const k = '十百千'.indexOf(c); if (k >= 0) { v += (d || 1) * 10 ** (k + 1); d = 0; } else d = HAN.indexOf(c); } return v + d; }; return part(hi) * 10000 + part(lo); };
/** 直式：第二層沒有往左移 */
const stacked = (a: number, b: number): number => total([...`${b}`].map((d) => a * Number(d)));
const leftward = (s: string): number => { const t = s.split(' '); return t.slice(1).reduce((v, x, i, all) => (i % 2 ? (all[i - 1] === '+' ? v + Number(x) : all[i - 1] === '−' ? v - Number(x) : all[i - 1] === '×' ? v * Number(x) : v / Number(x)) : v), Number(t[0])); };
const sums = (p: string): string => /(\d[\d ×÷+−]*[×÷+−] \d+)/.exec(p)![1]!;
/** 鄰邊各多一格的石板路 */
const around = (a: number, b: number, w: number): number => { let c = 0; for (let x = -w; x < a + w; x++) for (let y = -w; y < b + w; y++) if (x < 0 || y < 0 || x >= a || y >= b) c++; return c; };

const FOUR: Judge = {
  big: [
    [/^「/, (_, p) => han(/「(.*?)」/.exec(p)![1]!)],
    [/裡面的數字/, (_, p) => { const [n, d] = [...p.matchAll(/\d+/g)].map((m) => m[0]) as [string, string]; return Number(d) * 10 ** (n.length - 1 - only(range(0, n.length - 1), (i) => n[i] === d)); }],
    [/個千萬/, ([a, b, c]) => a! * 1e7 + b! * 1e4 + c! * 100],
    [/個十萬公斤/, ([a, b]) => a! + b! * 100000],
    [/四個糧倉/, (n, p) => pick(names(p, /([東西南北]倉) \d/g), n, /最多/.test(p))],
    [/每箱 10000 枚/, ([a, b, c]) => a! * b! + c!],
    [/數字卡/, (n, p) => { const all = orders(n.slice(0, 6).map(String)).filter((t) => t[0] !== '0').map(Number); return p.includes('最小') ? Math.min(...all) : Math.max(...all); }],
    [/磨坊要運走/, ([a, b, c]) => a! / b! - c!],
    [/一個八位數/, ([top, twice, less]) => { const w = top! * twice!; return top! * 1e7 + w * 1e4 + (w - less!) * 100; }],
    [/石匠已經備好/, ([a, b, c]) => first(1, (d) => b! + c! * d >= a!)],
  ],
  round: [
    [/^用/, ([a], p) => { const u = { 百: 100, 千: 1000, 萬: 10000 }[/到(.)位/.exec(p)![1]!]!; return /捨去/.test(p) ? Math.floor(a! / u) * u : /進入法/.test(p) && !/四捨五入/.test(p) ? Math.ceil(a! / u) * u : near(a!, u); }],
    [/先用四捨五入法/, ([a, b]) => near(a!, 1000) + near(b!, 1000)],
    [/顆裝一箱/, ([a, b]) => first(1, (x) => x * b! >= a!)],
    [/可以換 1 枚金幣/, ([a, , b]) => Math.max(...range(0, 200).filter((x) => x * a! <= b!))],
    [/一個整數用/, ([a], p) => { const hit = range(a! - 200, a! + 200).filter((x) => near(x, 100) === a); return p.includes('最小') ? Math.min(...hit) : Math.max(...hit); }],
    [/元的銀票/, ([a, b, c, k]) => first(1, (x) => x * k! >= a! + b! + c!)],
    [/真正的差/, ([a, b]) => Math.abs(Math.abs(near(a!, 1000) - near(b!, 1000)) - Math.abs(a! - b!))],
  ],
  mul: [
    [/= ？/, (_, p) => calc(p.split(' = ')[0]!)],
    [/袋麵粉可以做|輛馬車|工錢/, ([a, b]) => a! * b!],
    [/乘數看成/, ([a, b, c]) => Math.abs(a! * b! - a! * c!)],
    [/東窯/, ([a, b, c, d]) => versus('東窯', '西窯', a! * b!, c! * d!)],
    [/修院要抄/, ([a, b, c]) => a! * b! - c!],
  ],
  div: [
    [/= ？/, ([a, b]) => only(range(1, a!), (x) => x * b! === a)],
    [/商和餘數/, ([a, b]) => { const q = Math.floor(a! / b!); return `商 ${q}，餘數 ${a! - q * b!}`; }],
    [/平均分給/, ([a, b]) => only(range(1, a!), (x) => x * b! === a)],
    [/位旅人/, ([a, b]) => first(1, (x) => x * b! >= a!)],
    [/根木釘/, ([a, b]) => first(1, (x) => (x + 1) * a! > b!)],
    [/把除數/, ([right, seen, q, r = 0]) => only(range(1, 9999), (x) => x * right! === seen! * q! + r)],
    [/再拿幾顆/, ([a, b]) => first(0, (x) => (a! + x) % b! === 0)],
    [/每盒賣/, ([a, b, c]) => a! / b! * c!],
  ],
  expr: [
    [/= ？/, (_, p) => calc(p.split(' = ')[0]!)],
    [/冬天發糧/, ([a, b, c], p) => (/哪一個算式/.test(p) ? (x) => calc(x) === a! * b! + a! * c! : NaN)],
    [/找回幾元/, ([a, b, c]) => (x) => calc(x) === c! - a! * b!],
    [/箱蠟燭/, ([a, b, c]) => a! * b! / c!],
    [/□ 是多少/, (_, p) => only(range(0, 999), (x) => { const [l, r] = p.split('，')[0]!.replace('□', `${x}`).split(' = '); return same(calc(l!), calc(r!)); })],
    [/又快又對/, ([a, b]) => (x) => calc(x) === a! * b!],
    [/合唱團/, ([a, b, c, d]) => a! * (b! - c!) * d!],
  ],
  frac: [
    [/寫成帶分數/, ([a]) => (c) => same(val(c), a!) && (/又/.test(c) || Number.isInteger(a))],
    [/寫成假分數/, ([a]) => (c) => same(val(c), a!) && !/又/.test(c)],
    [/= ？/, (_, p) => calc(p.split(' = ')[0]!)],
    [/晚鐘號/, ([a, b]) => a! + b!], [/剪掉/, ([a, b]) => a! - b!], [/每晚燒掉/, ([a, b]) => a! * b!],
    [/桶裡有/, ([a, b, c]) => a! - b! + c!],
    [/看成「加/, ([a, , c]) => c! - 2 * a!],
    [/完整的羊皮/, ([a, b]) => first(1, (x) => x + 1e-9 >= a! * b!)],
  ],
  equal: [
    [/= □/, (_, p) => { const m = /(\d+)\/(\d+) = □\/(\d+)/.exec(p)!; return only(range(1, 999), (x) => x * Number(m[2]) === Number(m[1]) * Number(m[3])); }],
    [/一樣大？/, ([a]) => a!], [/寫成小數/, ([a]) => a!],
    [/兩個一樣大的派/, ([a, b], p) => { const [x, y] = names(p, /，?([^，。？]+?)吃了/g) as [string, string]; return versus(x, y, a!, b!); }],
    [/這四個分數/, (n, p) => (p.includes('最大') ? Math.max : Math.min)(...n)],
    [/又比/, ([a, b]) => (c) => val(c) > a! + 1e-9 && val(c) < b! - 1e-9],
    [/這條路的幾分之幾/, ([a, b]) => a! + b!],
    [/平分成/, ([, b, c]) => b! * c!],
  ],
  decimal: [
    [/個 0.01/, ([a]) => a! / 100], [/= ？/, (_, p) => calc(p.split(' = ')[0]!)],
    [/第一袋/, ([a, b]) => a! + b!], [/的比較長/, ([a, b]) => Math.abs(a! - b!)], [/根接成/, ([a, b]) => a! * b!],
    [/又用掉/, ([a, b, c]) => a! + b! - c!], [/忘了對齊/, ([a, b, c]) => a! + b! - c!],
    [/夠不夠/, ([a, b, c]) => (x) => { const d = c! - a! * b!; return x.startsWith(d < 0 ? '不夠，還差' : '夠，還剩') && same(numbers(x)[0]!, Math.abs(d)); }],
  ],
  km: [
    [/一共是幾公尺/, (_, p) => metres(p)[0]!], [/幾公里幾公尺/, ([a]) => far(a!)],
    [/從旅店到/, (_, p) => far(metres(p)[0]! + metres(p)[1]!)], [/還要走多遠/, (_, p) => far(metres(p)[0]! - metres(p)[1]!)],
    [/騎馬繞了/, (n, p) => far(metres(p)[0]! * n.at(-1)!)], [/走回來/, (n, p) => far(metres(p)[0]! * 2 * n.at(-1)!)],
    [/石柱/, ([a, b]) => far(range(2, b!).reduce((s) => s + a!, 0))], [/面對面走/, (_, p) => { const [a, b, c] = metres(p); return far(a! - b! - c!); }],
  ],
  area: [
    [/^長方形的.*面積是幾平方公尺/, ([a, b]) => a! * b!], [/^長方形的.*周長/, ([a, b]) => a! + b! + a! + b!],
    [/平方公尺是幾平方公分/, ([a]) => a! * 100 * 100], [/平方公分是幾平方公尺/, ([a]) => a! / 100 / 100],
    [/長方形木板/, ([a, b]) => only(range(1, 999), (x) => x * b! === a)], [/籬笆/, ([a, b]) => only(range(1, 999), (x) => 2 * (x + b!) === a)],
    [/鐵線圍成一個最大的正方形/, ([a]) => only(range(1, 999), (x) => x * 4 === a) ** 2],
    [/剩下的面積/, ([a, b, c, d]) => a! * b! - c! * d!], [/剩下的圖形，周長/, ([a, b, c, d]) => a! + b! + (a! - c!) + d! + c! + (b! - d!)],
    [/石板路/, ([a, b, w]) => around(a!, b!, w!)], [/石磚/, ([a, b, c]) => (a! * 100 / c!) * (b! * 100 / c!)],
  ],
  cubes: [
    [/^用 1 立方公分/, ([, a, b, c]) => a! * b! * c!], [/從下往上數/, (n) => total(n.slice(0, -1))],
    [/從最上層拿走/, ([a, b, c, d]) => a! * b! * c! - d!], [/一共有幾層/, ([a, , b, c]) => only(range(1, 99), (x) => x * b! * c! === a)],
    [/甲方塊堆/, ([a, b, c, d, e, f]) => versus('甲', '乙', a! * b! * c!, d! * e! * f!)], [/才會滿/, ([a, b, c, d]) => a! * b! * c! - d!],
    [/最大的正方體/, ([a, b, c]) => a! * b! * c! - Math.min(a!, b!, c!) ** 3],
    [/方塊塔有/, ([a, b, c, d]) => total(range(0, a! - 1).map((i) => b! + c! * i)) * d!],
  ],
  angle: [
    [/拼在一起/, ([a, b]) => a! + b!], [/哪一種角/, ([a]) => (a! < 90 ? '銳角' : a === 90 ? '直角' : a! < 180 ? '鈍角' : a === 180 ? '平角' : '')],
    [/量角器/, (n) => Math.abs(n.at(-1)! - n.at(-2)!)], [/長針（分針）/, ([a]) => a! * 6], [/形成兩個角/, ([a]) => 180 - a!],
    [/長針和短針/, ([h]) => { const a = (h! % 12) * 30; return Math.min(a, 360 - a); }],
    [/燈塔的燈/, (n, p) => names(p, /(順|逆)時針轉 \d/g).reduce((s, d, i) => s + (d === '順' ? n[i]! : -n[i]!), 0)],
    [/左邊的角/, ([a, b]) => 180 - a! - b!], [/鐘面上/, ([a, b], p) => (((a! + (p.includes('逆時針') ? -1 : 1) * b! / 30) % 12) + 12) % 12 || 12],
    [/重疊的部分/, ([a, b, c]) => a! + b! - c!],
  ],
  figure: [
    [/^三根木條/, (n) => { const k = new Set(n).size; if (Math.max(...n) * 2 >= total(n)) throw new Error('圍不成三角形'); return (c) => (k === 1 ? c === '正三角形' : k === 2 ? c.startsWith('等腰三角形') : /不一樣長|三邊都不|不等邊|一般/.test(c)); }],
    [/三個角是/, (n) => { if (total(n) !== 180) throw new Error('不是 180 度'); const m = Math.max(...n); return m < 90 ? '銳角三角形' : m === 90 ? '直角三角形' : '鈍角三角形'; }],
    [/^一塊.*每邊長/, ([a], p) => a! * { 正三角形: 3, 正方形: 4, 正五邊形: 5, 正六邊形: 6, 菱形: 4 }[/一塊(.*?)的/.exec(p)![1]!]!],
    [/相鄰的邊，長/, ([a, b]) => 2 * a! + 2 * b!], [/^等腰三角形的周長/, ([a, b]) => a! - 2 * b!],
    [/一條圍成/, ([a], p) => { const [x, y] = names(p, /圍成(.*?)[，。]/g) as [string, string], k = (s: string) => ({ 正三角形: 3, 正方形: 4, 正五邊形: 5, 正六邊形: 6, 正八邊形: 8 })[s]!; return versus(x, y, a! / k(x), a! / k(y)); }],
    [/平平的地上/, (_, p) => { const two = names(p, /互相(平行|垂直)/g).filter((x) => x === '垂直').length; return two % 2 ? '互相垂直' : '互相平行'; }],
    [/這是什麼圖形/, (_, p) => (/只有一雙/.test(p) ? '梯形' : /四個角都是直角|有直角/.test(p) && !/沒有直角/.test(p) ? (/四條邊都?一樣長/.test(p) ? '正方形' : '長方形') : /四條邊都?一樣長/.test(p) ? '菱形' : '平行四邊形')],
    [/長邊比短邊多/, ([a, b]) => only(range(1, 999), (x) => 2 * (x + x + b!) === a)], [/排成一直排/, ([a, b]) => 2 * (a! * b! + b!)],
  ],
  clock: [
    [/用二十四時制/, (_, p) => (c) => { const [t] = clocks(p); return !/上午|下午|中午/.test(c) && clocks(c)[0] === t; }],
    [/換成十二時制/, (_, p) => { const t = clocks(p)[0]!; return (c) => /上午|下午|中午/.test(c) && clocks(c)[0] === t; }],
    [/是幾分鐘？/, (_, p) => spans(p)[0]!], [/路上一共用了多久/, (_, p) => { const [a, b] = clocks(p); return lasting(b! - a!); }],
    [/靠岸/, (_, p) => moment(clocks(p)[0]! + spans(p)[0]!)], [/最晚什麼時刻/, (_, p) => moment(clocks(p)[0]! - spans(p)[0]!)],
    [/燈語從/, (_, p) => { const [a, b] = clocks(p); return lasting(b! - a!); }], [/守夜人/, (_, p) => moment(clocks(p)[0]! + total(spans(p)))],
    [/學堂.*每節/, (n, p) => { const [a, b] = spans(p), k = n.at(-1)!; return moment(range(1, k).reduce((t, i) => t + a! + (i < k ? b! : 0), clocks(p)[0]!)); }],
  ],
  chart: [
    [/^這是.*月收到幾桶/, ([m], p, f) => { const k = Number(/(\d) 月收到幾桶/.exec(p)![1]); void m; return bar(f, k); }],
    [/哪一個月收到最/, (_, p, f) => { const c = chart(f); return `${pick(c.map((x) => x.name), c.map((x) => x.v), p.includes('最多'))} 月`; }],
    [/相差幾桶/, ([a, b], _, f) => Math.abs(bar(f, a!) - bar(f, b!))], [/一共收到幾桶/, ([a, b], _, f) => total(range(a!, b!).map((m) => bar(f, m)))],
    [/有什麼變化/, ([a, b], _, f) => { const d = bar(f, b!) - bar(f, a!); return d === 0 ? '沒有改變' : `${d > 0 ? '增加' : '減少'} ${Math.abs(d)} 桶`; }],
    [/哪一段時間/, (_, p, f) => { const c = chart(f), d = c.slice(1).map((x, i) => (x.v - c[i]!.v) * (p.includes('減少') ? -1 : 1)); return pick(d.map((_, i) => `${c[i]!.name} 月到 ${c[i + 1]!.name} 月`), d, true); }],
    [/有幾個月夠用/, ([a], _, f) => chart(f).filter((x) => x.v > a!).length], [/合起來，比/, ([a, b, c], _, f) => bar(f, a!) + bar(f, b!) - bar(f, c!)],
  ],
  pattern: [
    [/哪一個是[奇偶]數/, (n, p) => only(n, (x) => (x % 2 === 0) === p.includes('偶'))],
    [/個數是多少？/, (n, p) => (p.startsWith('石板') ? (n[2]! - 1) * n[0]! + n[3]! : range(1, n[3]! - 1).reduce((s) => s + n[2]!, n[0]!) + range(1, n[4]! - 1).reduce((s) => s + n[1]!, 0))],
    [/寫在哪裡/, ([k, , x]) => { let row = 1, col = 0; for (let i = 0; i < x!; i++) if (++col > k!) { col = 1; row++; } return `第 ${row} 列第 ${col} 個`; }],
    [/小木棒/, (n) => { const [one, two] = [n[1]!, n[3]!]; return one + (n[4]! - 1) * (two - one); }],
    [/最外面一圈/, ([a]) => { let c = 0; for (let x = 1; x <= a!; x++) for (let y = 1; y <= a!; y++) if (x === 1 || y === 1 || x === a || y === a) c++; return c; }],
    [/個奇數和/, ([a, b]) => (total([...range(1, a!).map(() => 7), ...range(1, b!).map(() => 4)]) % 2 ? '一定是奇數' : '一定是偶數')],
    [/種樹/, ([, a, d, k]) => { let v = a!; for (let i = 1; i < k!; i++) v += d!; return v; }],
  ],
  lost: [
    [/由左往右算.*會算成多少/, (_, p) => leftward(sums(p))], [/老闆算/, (_, p) => leftward(sums(p)) - calc(sums(p))],
    [/原來是多少元/, ([a, b]) => a! * 10000 + b!], [/帳本少記/, ([a, b, c]) => a! * 10000 + b! - c!],
    [/取到萬位，會變成/, ([a]) => a! - (a! % 10000)], [/對齊就相加。還沒回來以前，\d/, ([a, b]) => stacked(a!, b!)], [/這樣算/, ([a, b]) => a! * b! - stacked(a!, b!)],
    [/三座糧倉/, (n) => total(n.slice(0, 3).map((x) => near(x, 10000) - (x - (x % 10000))))],
  ],
};
const bar = (f: Figure, m: number): number => { const hit = chart(f).find((x) => x.name === `${m}`); if (!hit) throw new Error(`沒有 ${m} 月`); return hit.v; };

const PI = 3.14;
const share = (f: Figure): Record<string, number> => { const list = f.texts.flatMap((t) => { const m = /^(\S+) (\d+|■)%$/.exec(t.s); return m ? [[m[1]!, m[2] === '■' ? -1 : Number(m[2])] as const] : []; }), known = total(list.filter(([, v]) => v >= 0).map(([, v]) => v)); if (list.length !== 4) throw new Error('圖例不是四項'); return Object.fromEntries(list.map(([k, v]) => [k, v < 0 ? 100 - known : v])); };
const quoted = (p: string): string[] => names(p, /「(.*?)」/g);
const SIX: Judge = {
  prime: [
    [/哪一個是質數/, (n) => only(n, prime)], [/做質因數分解，哪一個正確/, ([a]) => (c) => numbers(c).every(prime) && calc(c) === a],
    [/所有質因數加起來/, ([a]) => total(divisors(a!).filter(prime))], [/想到兩個質數/, ([a]) => { const d = only(divisors(a!), (x) => prime(x) && prime(a! / x) && x <= a! / x); return d + a! / d; }],
    [/一共有幾個質數/, ([a, b]) => range(a!, b!).filter(prime).length], [/實心的正方形/, ([a]) => first(1, (k) => Number.isInteger(Math.sqrt(a! * k)))],
    [/一共有幾個因數/, (_, p) => divisors(calc(/是 ([\d× ]+)。/.exec(p)![1]!)).length], [/除以.*再除以/, ([a, b, c]) => a! / b! / c!],
  ],
  multi: [
    [/用短除法找/, ([a, b], p) => (p.includes('因數') ? Math.max(...divisors(a!).filter((d) => b! % d === 0)) : first(1, (x) => x % a! === 0 && x % b! === 0))],
    [/^甲 = /, (_, p) => { const [a, b] = names(p, /= ([\d× ]+)/g).map((x) => calc(x)) as [number, number]; return p.includes('因數') ? Math.max(...divisors(a).filter((d) => b % d === 0)) : first(1, (x) => x % a === 0 && x % b === 0); }],
    [/每袋盡量重/, ([a, b]) => Math.max(...divisors(a!).filter((d) => b! % d === 0))], [/星盤/, ([a, b]) => first(1, (x) => x % a! === 0 && x % b! === 0)],
    [/兩種旗都有/, ([a, b, c]) => range(1, a!).filter((x) => x % b! === 0 && x % c! === 0).length],
    [/三捆麻繩/, (n) => { const v = n.slice(0, 3), g = Math.max(...divisors(v[0]!).filter((d) => v.every((x) => x % d === 0))); return total(v) / g; }],
    [/一疊會少/, ([a, r, b, s]) => first(1, (x) => (x + r!) % a! === 0 && (x + s!) % b! === 0)],
    [/另一個數/, ([g, l, a]) => only(divisors(l!), (x) => Math.max(...divisors(x).filter((d) => a! % d === 0)) === g && first(1, (y) => y % x === 0 && y % a! === 0) === l)],
  ],
  fracdiv: [
    [/= ？/, (_, p) => { const [a, b] = numbers(p); return a! / b!; }], [/每 .* 公升裝一瓶/, ([a, b]) => a! / b!], [/1 小時可以做/, ([a, b]) => b! / a!],
    [/一斗麥子/, ([a, b]) => b! / a!], [/圍巾/, ([a, b]) => { const k = Math.floor(a! / b! + 1e-9); return (c) => c.startsWith(`${k} 條`) && same(numbers(c)[1]!, a! - k * b!); }],
    [/第一週/, ([a, b, c]) => only(range(1, 5000), (x) => same(x * (1 - a!) * (1 - b!), c!))], [/看成「乘以/, ([a, , c]) => c! / a! / a!],
  ],
  decdiv: [
    [/= ？/, (_, p) => { const [a, b] = numbers(p); return a! / b!; }], [/的面積是/, ([a, b]) => a! / b!], [/平均 1 公尺/, ([a, b]) => b! / a!],
    [/最多可以剪幾段/, ([a, b]) => first(0, (k) => (k + 1) * b! > a! + 1e-9)], [/最多剪幾段/, ([a, b]) => { const k = first(0, (x) => (x + 1) * b! > a! + 1e-9); return (c) => c.startsWith(`${k} 段`) && same(numbers(c)[1]!, Math.round((a! - k * b!) * 1e4) / 1e4); }],
    [/小數點拿掉/, ([a, b]) => a! / b!], [/東市/, ([a, b, c, d]) => versus('東市', '西市', b! / a!, d! / c!)],
  ],
  mixed: [
    [/= ？/, (_, p) => calc(p.split(' = ')[0]!)], [/一共拿走/, ([a, b, c]) => a! * b! + c!],
    [/每戶分到/, ([a, b, , c], p) => { const k = numbers(p).at(-1)!; void c; return (x) => same(calc(x), (a! - a! * b!) / k); }],
    [/帳本記著/, ([a, b, c, d]) => d! + (a! - b!) * c!], [/書塔/, ([a, b, c]) => a! * b! + (a! - a! * b!) * c!], [/答案一樣/, ([a, b]) => (x) => same(calc(x), a! / b!)],
  ],
  ratio: [
    [/最簡單的整數比/, ([a, b]) => (c) => { const [x, y] = numbers(c) as [number, number]; return x * b! === y * a! && Number.isInteger(x) && !range(2, 99).some((d) => x % d === 0 && y % d === 0); }],
    [/的比值/, ([a, b]) => a! / b!], [/□ 是多少/, (_, p) => { const s = p.split('，')[0]!; return only(range(1, 9999), (x) => { const [a, b, c, d] = numbers(s.replace('□', `${x}`)); return a! * d! === b! * c!; }); }],
    [/信號油/, ([a, b, c]) => c! / a! * b!], [/的比分/, ([a, b, c], p) => { const [x] = /^(.*?)和/.exec(p)!.slice(1), asked = /，(\S+?)分到/.exec(p)![1]; return c! * (asked === x ? a! : b!) / (a! + b!); }],
    [/旗子的寬和長/, ([a, b, d]) => only(range(1, 9999), (long) => same(long * a! / b!, long - d!))],
    [/甲和丙/, ([a, b, c, d]) => (x) => { const [s, t] = numbers(x) as [number, number]; return same(s / t, a! / b! * (c! / d!)) && !range(2, 99).some((k) => s % k === 0 && t % k === 0); }],
    [/羊圈裡/, ([a, b, c, d], p) => { const one = c! / (a! + b!), white = a! * one + (p.includes('白羊後') ? d! : 0), black = b! * one + (p.includes('黑羊後') ? d! : 0); return (x) => { const [s, t] = numbers(x) as [number, number]; return s * black === t * white && !range(2, 99).some((k) => s % k === 0 && t % k === 0); }; }],
    [/麵粉、牛奶和蜂蜜/, ([a, b, c, d]) => d! * b! / (a! + b! + c!)],
  ],
  speed: [
    [/平均時速是幾公里？/, (n, p) => (p.includes('上山') ? 2 * n[0]! / (n[0]! / n[1]! + n[0]! / n[2]!) : n[1]! / n[0]!)], [/每分鐘走 \d/, ([a, b]) => a! * b!], [/每分鐘走幾公尺/, ([a]) => a! * 1000 / 60],
    [/照這樣走/, ([a, h, m]) => a! * (h! + m! / 60)], [/跑得比較快/, ([a, b, c, d], p) => { const [x, y] = names(p, /(?:^|，)([^，。 ]+) \d+ 分鐘跑/g) as [string, string]; return versus(x, y, b! / a!, d! / c!); }],
    [/商隊每小時/, ([a, b]) => a! / b!], [/碰面/, ([a, b, c]) => only(range(1, 99), (t) => b! * t + c! * t === a)], [/追上/, ([a, b, c]) => only(range(1, 99), (t) => a! + b! * t === c! * t)],
  ],
  base: [
    [/西倉的袋數/, ([a, b]) => a! * b!], [/甲隊有/, ([a, b]) => a! / b!],
    [/石磨鎮/, ([a, b], p) => a! + (p.includes('多了') ? 1 : -1) * a! * b! / 100], [/燈塔今年/, ([a, b], p) => only(range(1, 9999), (x) => same(x + (p.includes('多了') ? 1 : -1) * x * b! / 100, a!))],
    [/兩個糧倉/, ([a, b]) => only(range(1, 9999), (x) => x + x * b! === a)], [/斗篷定價/, ([a, b, c]) => { const up = a! + a! * b! / 100; return up - up * c! / 100; }],
    [/的銀幣是/, ([a, b]) => { const low = only(range(1, 9999), (x) => x * a! - x === b); return low * a!; }], [/少百分之幾/, ([a, b]) => (c) => same(val(c), (b! * a! / 100) / (b! + b! * a! / 100) * 100)],
  ],
  scale: [
    [/公分代表實際/, ([, a, b]) => a! * b!], [/每邊都放大成.*寬是幾公分/, ([, b, k]) => b! * k!], [/實際長幾公尺/, ([, a, b]) => a! * b! / 100],
    [/畫在比例尺/, ([a, , b]) => a! * 100000 / b!], [/面積是原來的幾倍/, ([a, b, k]) => (a! * k!) * (b! * k!) / (a! * b!)],
    [/同一條/, ([, a, b, , c]) => a! * b! / c!], [/實際面積/, ([, k, a, b]) => (a! * k! / 100) * (b! * k! / 100)], [/走完要幾小時/, ([, a, b, v]) => a! * b! / v!],
  ],
  circle: [
    [/的直徑是.*圓周長/, ([a]) => a! * PI], [/^圓形.*的半徑是.*面積/, ([a]) => a! * a! * PI], [/樹幹繞一圈/, ([a]) => a! / PI / 2],
    [/轉了 \d+ 圈/, ([a, b]) => a! * PI * b! / 100], [/^扇形/, ([a, b]) => a! * a! * PI * b! / 360], [/石板路/, ([a, b]) => PI * ((a! + b!) ** 2 - a! ** 2)],
    [/半圓形/, ([a]) => a! * PI + 2 * a!], [/最大的圓/, ([a]) => a! * a! - PI * (a! / 2) ** 2],
  ],
  prism: [
    [/柱的底面積/, ([a, b]) => a! * b!], [/水桶/, ([a, b]) => PI * a! * a! * b!], [/帳篷/, ([a, b, c]) => a! * b! / 2 * c!], [/燭臺/, ([a, b]) => 2 * a! * PI * b!],
    [/一根石柱/, ([a, b]) => a! / b!], [/鐵桶/, ([a, b]) => 2 * PI * a! * a! + 2 * PI * a! * b!],
    [/方穀箱/, ([r, a, b, h]) => { const d = PI * r! * r! * h! - a! * b! * h!; return (c) => c.startsWith(d > 0 ? '裝不下，多出' : '裝得下，還空') && same(numbers(c)[0]!, Math.round(Math.abs(d) * 1e4) / 1e4); }],
    [/鑽一個/, ([a, b, c, r]) => a! * b! * c! - PI * r! * r! * c!],
  ],
  pie: [
    [/去年的糧食/, ([a], p, f) => a! * share(f)[quoted(p)[0]!]! / 100], [/墨水蓋住/, (_, p, f) => share(f)[quoted(p)[0]!]!],
    [/相差幾袋/, ([a], p, f) => { const [x, y] = quoted(p) as [string, string], s = share(f); return Math.abs(s[x]! - s[y]!) * a! / 100; }],
    [/剛好是/, ([a], p, f) => a! / share(f)[quoted(p)[0]!]! * 100], [/圓心角/, (_, p, f) => 360 * share(f)[quoted(p)[0]!]! / 100],
    [/如果把/, ([a, k], p, f) => { const [x, y] = quoted(p) as [string, string], s = share(f); return a! * (s[y]! + s[x]! * k!) / 100; }],
    [/不算「/, (_, p, f) => { const [x, y] = quoted(p) as [string, string], s = share(f); return s[y]! / (100 - s[x]!) * 100; }],
    [/其他兩項/, ([a], p, f) => { const s = share(f), two = total(quoted(p).map((x) => s[x]!)), d = two - (100 - two); if (p.includes('多幾袋') !== d > 0) throw new Error('多少寫反了'); return Math.abs(d) * a! / 100; }],
  ],
  chance: [
    [/會拿到.*嗎/, (n, p) => { const c: Record<string, number> = Object.fromEntries([...p.matchAll(/(\d+) 顆(.珠)/g)].map((m) => [m[2]!, Number(m[1])])), t = c[/會拿到(.珠)/.exec(p)![1]!] ?? 0; void n; return t === 0 ? '不可能' : t === total(Object.values(c)) ? '一定會' : '可能，但不一定'; }],
    [/拿到哪一種/, (n, p) => pick(names(p, /(.珠) \d+ 顆/g), n.slice(0, -1), p.includes('最大'))],
    [/一定有 2 顆同色/, (n) => { let k = 0; for (const c of n.slice(0, 3)) k += Math.min(1, c); return k + 1; }], [/一定有.珠/, (n, p) => { const c = [...p.matchAll(/(\d+) 顆(.珠)/g)].map((m) => [m[2]!, Number(m[1])] as const), t = /一定有(.珠)/.exec(p)![1]!; return total(c.filter(([s]) => s !== t).map(([, v]) => v)) + 1; }],
    [/天下雪/, ([a, b]) => Math.round(b! / a! * 10)], [/從哪一袋/, ([a, b, c, d]) => { const x = a! / (a! + b!), y = c! / (c! + d!); return (s) => (same(x, y) ? s.startsWith('一樣') || s.startsWith('兩袋') : s.startsWith(x > y ? '甲袋，因為紅珠佔的比率' : '乙袋，因為紅珠佔的比率')); }],
    [/每種都有/, ([a, b, k]) => { if (b! < k!) throw new Error('珠子不夠'); let n = 0; for (let c = 0; c < a!; c++) n += k! - 1; return n + 1; }], [/公平的銅幣/, () => '一樣大'],
  ],
  relation: [
    [/空推車/, ([a, b]) => by((n) => a! * n + b!)], [/n 歲時/, ([a]) => by((n) => n + a!)],
    [/小木棒/, (_, p) => { const k = { 正三角形: 3, 正方形: 4, 正五邊形: 5, 正六邊形: 6 }[/相連的(正.*?形)/.exec(p)![1]!]!; return by((n) => range(1, n).reduce((s, i) => s + (i === 1 ? k : k - 1), 0)); }],
    [/還剩幾元/, ([a, b]) => by((n) => a! - n * b!)], [/一列數/, (n) => { const k = n[4]!; if (n[1]! - n[0]! !== n[3]! - n[2]!) throw new Error('差不固定'); return n[0]! + (k - 1) * (n[1]! - n[0]!); }],
    [/圓點排成三角形/, (n) => total(range(1, n.at(-1)!))], [/最外面一圈是黑磚/, ([a], p) => { const white = (a! - 2) ** 2, black = a! ** 2 - white; return p.includes('少幾塊') ? white - black : black - white; }],
    [/^輸入/, ([a, b, c, d, e, f]) => (x) => ([[a, b], [c, d], [e, f]] as [number, number][]).every(([i, o]) => calc(x, { n: i }) === o)],
  ],
  solve: [
    [/一個數乘以/, ([a, b, c]) => only(range(0, 9999), (x) => x * a! + b! === c)], [/兩個箱子/, ([a, b]) => only(range(0, 9999), (x) => x + x + b! === a)],
    [/兔子共/, ([a, b]) => only(range(0, a!), (x) => 4 * x + 2 * (a! - x) === b)], [/師父/, ([a, b, k]) => only(range(1, 99), (t) => b! + t === k! * (a! + t))],
    [/順流走|逆流走/, ([a, b, t], p) => (a! + (p.includes('順流走') ? 1 : -1) * b!) * t!], [/上游的磨坊/, ([a, s, t]) => only(range(1, 99), (w) => same(a! / s! - w, a! / t! + w))],
    [/花瓶/, ([a, , b, , c, d]) => only(range(0, a!), (x) => (a! - x) * b! - x * c! === d)], [/發蘋果/, ([a, b, c, d]) => only(range(1, 9999), (x) => a! * x + b! === c! * x - d!)],
  ],
  lost: [
    [/會算成多少？$/, ([a, b]) => a! * b!], [/圓周長會算成/, ([a, d]) => a! * d!], [/短少幾公分/, ([, d]) => d! * PI - d! * 3],
    [/正確的商/, ([a, x]) => x! / a! / a!], [/麵粉會放幾公克/, ([, , c, d, t]) => t! * c! / (c! + d!)],
    [/真正的價錢/, (n) => { const [p, k] = [n[2]!, n[3]!], up = p + p * k / 100; return up - up * k / 100; }], [/少算幾平方公分/, ([, r]) => r! * r! * PI - r! * r! * 3],
    [/算錯的答案的幾倍/, (n) => { const [c, a, b] = n as [number, number, number]; return (c * a / b) / (c * a * b); }],
  ],
};
/** 用 n 寫的式子：代好幾個數都要相等 */
const by = (f: (n: number) => number) => (c: string): boolean => [1, 2, 3, 6, 10].every((n) => same(calc(c, { n }), f(n)));

const X = [-7, -2, 0, 1, 3, 10];
/** 兩個含 x 的式子是不是處處相等 */
const equal = (a: string) => (c: string): boolean => X.every((x) => same(calc(a, { x }), calc(c, { x })));
const sides = (s: string): [string, string] => s.split(/ [=<>≤≥] /) as [string, string];
const root = (eq: string): number => { const [l, r] = sides(eq), f = (x: number) => calc(l, { x }) - calc(r, { x }), a = f(0), b = f(1) - a; if (Math.abs(b) < 1e-12) throw new Error('沒有唯一解'); return -a / b; };
const meet = (eqs: readonly string[]): [number, number] => { const c = eqs.map((e) => { const [l, r] = sides(e), f = (x: number, y: number) => calc(l, { x, y }) - calc(r, { x, y }), k = f(0, 0); return [f(1, 0) - k, f(0, 1) - k, -k] as const; }), [[a, b, e], [d, g, h]] = c as [readonly [number, number, number], readonly [number, number, number]], det = a * g - b * d; if (!det) throw new Error('沒有唯一解'); return [(e * g - b * h) / det, (a * h - e * d) / det]; };
const compare = (a: number, op: string, b: number): boolean => (op === '<' ? a < b - 1e-9 : op === '>' ? a > b + 1e-9 : op === '≤' ? a <= b + 1e-9 : op === '=' ? same(a, b) : a >= b - 1e-9);
const holds = (s: string, x: number): boolean => { const m = s.split(/ ([<>≤≥=]) /); return m.length === 3 ? compare(calc(m[0]!, { x }), m[1]!, calc(m[2]!, { x })) : holds(m.slice(0, 3).join(' ').replace(/ ([<>≤≥=]) /g, ' $1 '), x) && holds(m.slice(2).join(' '), x); };
/** 兩個不等式的解一樣：密密地代數字進去比 */
const agrees = (s: string) => (c: string): boolean => range(-240, 240).every((i) => holds(s, i / 6) === holds(c, i / 6));
const points = (s: string): [number, number][] => [...s.matchAll(/\((−?\d+(?:\.\d+)?), (−?\d+(?:\.\d+)?)\)/g)].map((m) => [value(m[1]!), value(m[2]!)]);
const point = (x: number, y: number) => (c: string): boolean => { const [p] = points(c); return !!p && same(p[0], x) && same(p[1], y); };
const quadrant = (x: number, y: number): string => `第${x > 0 ? (y > 0 ? '一' : '四') : y > 0 ? '二' : '三'}象限`;
const middle = (v: readonly number[]): number => { const s = [...v]; while (s.length > 2) { s.splice(s.indexOf(Math.max(...s)), 1); s.splice(s.indexOf(Math.min(...s)), 1); } return total(s) / s.length; };
/** 科學記號：值相等，而且前面的數在 1 到 10 之間 */
const sci = (v: number) => (c: string): boolean => { const [a, b] = plain(c).split(' × 10^') as [string, string], m = Number(a), k = value(b); return m >= 1 && m < 10 && Math.abs(m * 10 ** k / v - 1) < 1e-9; };
/** 次方的寫法是否等於某個積；用對數比，數字太大也沒關係 */
const logs = (s: string): number => total(s.split(' × ').map((x) => { const [a, b = '1'] = plain(x).split('^') as [string, string?]; return Number(b) * Math.log(Number(a)); }));
const amount = (v: number) => (c: string): boolean => Math.abs(logs(c) - v) < 1e-9;
/** 標準分解式：底數是質數、由小到大、不重複 */
const standard = (s: string): boolean => { const b = s.split(' × ').map((x) => Number(plain(x).split('^')[0])); return b.every(prime) && b.every((x, i) => i === 0 || x > b[i - 1]!); };
const heap = (f: Figure): number[][] => { const g = grid(f); return g.rows.map((r) => g.row(r)); };
const groups = (f: Figure): { name: string; lo: number; n: number }[] => table(f).slice(1).map(([a, b]) => ({ name: a!, lo: Number(/^\d+/.exec(a!)![0]), n: Number(b) }));
const SEVEN: Judge = {
  integer: [
    [/^計算/, (_, p) => calc(/計算 (.*) 的值/.exec(p)![1]!)], [/刻度是多少/, (_, p) => { const m = /刻度是 (−?\d+)，中午下降 (\d+) 格，晚上又上升 (\d+)/.exec(p)!; return value(m[1]!) - Number(m[2]) + Number(m[3]); }],
    [/最高溫/, (_, p) => { const m = /是 (\d+) 度，最低溫是零下 (\d+) 度/.exec(p)!; return range(-Number(m[2]) + 1, Number(m[1])).length; }],
    [/增減/, (_, p) => total([...p.matchAll(/([+−])(\d+)/g)].map((m) => (m[1] === '+' ? 1 : -1) * Number(m[2])))],
    [/射箭/, ([p, m, n, ok]) => { let s = 0; for (let i = 0; i < n!; i++) s += i < ok! ? p! : -m!; return s; }],
  ],
  abs: [
    [/^\|/, (_, p) => calc(p.split(' 的值')[0]!)], [/兩點的距離/, ([a, b]) => Math.abs(a! - b!)],
    [/石柱標著/, ([a, d]) => (c) => { const v = c.split(' 或 ').map(value); return v.length === 2 && v[0] !== v[1] && v.every((x) => Math.abs(x - a!) === d); }],
    [/正中間的點/, ([a, b]) => only(range(-200, 200), (x) => x - a! === b! - x)], [/離 0 最/, (_, p) => { const v = p.split(' 這四個數')[0]!.split('、').map(value); return v[v.map(Math.abs).indexOf((p.includes('最遠') ? Math.max : Math.min)(...v.map(Math.abs)))]!; }],
    [/的整數，一共/, ([a], p) => range(-99, 99).filter((x) => (p.includes('不超過') ? Math.abs(x) <= a! : Math.abs(x) < a!)).length],
    [/所有 x 的和/, (_, p) => { const [l, r] = sides(/如果 (.*?)，/.exec(p)![1]!); return total(range(-99, 99).filter((x) => calc(l, { x }) === calc(r))); }],
    [/信使在數線/, ([a, k, n, b]) => a! + k! * n! - b!],
  ],
  law: [
    [/^計算/, (_, p) => calc(/計算 (.*) 的值/.exec(p)![1]!)], [/用分配律/, (_, p) => (c) => calc(c) === calc(/計算 (.*?)，/.exec(p)![1]!)],
    [/一定是負數/, (_, p) => { const m = /是 (−\d+) 到 (−\d+) .*是 (\d+) 到 (\d+) /.exec(p)!, v = m.slice(1).map(value) as [number, number, number, number]; return (c) => range(v[0], v[1]).every((a) => range(v[2], v[3]).every((b) => calc(c, { a, b }) < 0)); }],
    [/計算石板/, (_, p) => { const k = Number(/… \+ 1\/\((\d+)×/.exec(p)![1]); return total(range(1, k).map((i) => 1 / (i * (i + 1)))); }],
  ],
  factor: [
    [/的標準分解式/, ([a]) => (c) => standard(c) && calc(c) === a], [/哪一個是質數/, (n) => only(n, prime)],
    [/^甲 = .*乙 = /, (_, p) => { const [a, b] = names(p, /= ([^，。]+)/g).map((x) => calc(x)) as [number, number], g = (x: number, y: number): number => (y ? g(y, x % y) : x), want = p.includes('公因數') ? g(a, b) : a / g(a, b) * b; return (c) => calc(c) === want; }],
    [/正因數一共/, (_, p) => divisors(Number(/^\d+/.exec(p)![0])).length], [/整數的平方/, (_, p) => { const n = Number(/^\d+/.exec(p)![0]); return first(1, (k) => Number.isInteger(Math.sqrt(n * k))); }],
    [/哪一個是甲的因數/, (_, p) => { const a = calc(/甲 = (.*?)。/.exec(p)![1]!); return (c) => a % calc(c) === 0; }],
    [/火把/, ([b, a]) => { const g = Math.max(...divisors(a!).filter((d) => b! % d === 0)); return 2 * (a! + b!) / g; }],
  ],
  power: [
    [/^計算/, (_, p) => calc(/計算 (.*) 的值/.exec(p)![1]!)], [/^\d+[⁰-⁹²³¹]+ [×÷]/, (_, p) => { const m = p.split(' 可以')[0]!.split(' ÷ '); return m.length === 2 ? amount(logs(m[0]!) - logs(m[1]!)) : /□/.test(p) ? gap(p) : amount(logs(m[0]!)); }],
    [/^\(/, (_, p) => { const m = /^\((.*)\)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/.exec(p)!; return amount(logs(m[1]!) * Number(plain(m[2]!).slice(1))); }],
    [/每個收到的人/, (n, p) => { const k = Number(/再抄 (\d+) 份/.exec(p)![1]); return range(1, n.at(-1)!).reduce((v) => v * k, 1); }],
    [/ \+ .*等於哪一個/, (_, p) => { const t = p.split(' 等於')[0]!.split(' + '); if (new Set(t).size !== 1) throw new Error('底數不同'); return amount(Math.log(t.length) + logs(t[0]!)); }],
    [/個位數字/, (_, p) => { const [a, n] = plain(p.split(' 的')[0]!).split('^').map(Number) as [number, number]; return range(1, n).reduce((v) => (v * a) % 10, 1); }],
  ],
  sci: [
    [/^[\d.]+ 用科學記號/, ([a]) => sci(a!)], [/[×)].*用科學記號表示，是哪一個/, (_, p) => sci(calc(p.split(' 用')[0]!))],
    [/哪一個最大/, (_, p) => { const v = p.split('，')[0]!.split('、'); return pick(v, v.map((x) => calc(x)), true); }],
    [/一粒麥子/, (_, p) => { const m = /重 (.*?) 公斤，(.*?) 粒/.exec(p)!; return sci(calc(m[1]!) * calc(m[2]!)); }], [/幾位數/, (_, p) => BigInt(Math.round(calc(p.split(' 寫')[0]!))).toString().length],
  ],
  expr: [
    [/^化簡/, (_, p) => equal(/^化簡 (.*)。$/.exec(p)![1]!)], [/的值是多少/, (_, p) => { const m = /x = (−?\d+) 時，(.*) 的值/.exec(p)!; return calc(m[2]!, { x: value(m[1]!) }); }],
    [/枚銀幣/, ([k, c]) => (s) => X.every((x) => same(calc(s, { x }), x + (k! * x - c!)))], [/看錯題目/, (_, p) => { const m = /加上 (.*?)，得到 (.*?)。/.exec(p)!; return (c) => X.every((x) => same(calc(c, { x }), calc(m[2]!, { x }) - 2 * calc(m[1]!, { x }))); }],
    [/個連續整數/, ([n], p) => (c) => X.every((x) => { const from = p.includes('正中間') ? x - (n! - 1) / 2 : x; return same(calc(c, { x }), total(range(from, from + n! - 1))); })],
  ],
  linear: [
    [/^解方程式/, (_, p) => root(/^解方程式 (.*?)，/.exec(p)![1]!)], [/名冊/, ([a, b]) => (c) => { const [eq, ans] = c.split('，') as [string, string], x = value(ans.replace('x = ', '')); return x === a! - b! && holds(eq, x); }],
    [/油燈/, ([k, pay, back]) => only(range(1, 999), (x) => k! * x === pay! - back!)], [/追趕/, ([v, h, w]) => only(range(1, 99), (x) => v! * (h! + x) === w! * x)],
    [/兩座糧倉/, ([t, k, c]) => { const x = only(range(1, 999), (y) => y + k! * y + c! === t); return t! - x; }],
  ],
  system: [
    [/的解？$/, (_, p) => { const eq = /是 (.*) 的解/.exec(p)![1]!; return (c) => { const [x, y] = c.split('，').map((s) => value(s.split(' = ')[1]!)) as [number, number], [l, r] = sides(eq); return same(calc(l, { x, y }), calc(r)); }; }],
    [/^已知 y/, (_, p) => { const m = /已知 (.*?)，而且 (.*?)。/.exec(p)!; return meet([m[1]!, m[2]!])[0]; }], [/^聯立/, (_, p) => { const m = /聯立方程式 (.*?)，(.*?)。(x|y)/.exec(p)!; return meet([m[1]!, m[2]!])[m[3] === 'x' ? 0 : 1]; }],
    [/大船和小船/, ([n, t, a, b]) => only(range(0, n!), (x) => a! * x + b! * (n! - x) === t)], [/起司/, ([a, b, s, c, d, t]) => { const [x, y] = meet([`${a}x + ${b}y = ${s}`, `${c}x + ${d}y = ${t}`]); return x + y; }],
    [/a \+ b 是多少/, (_, p) => { const m = /^x = (−?\d+)，y = (−?\d+) 是聯立方程式 ax \+ 2y = (−?\d+)，3x \+ by = (−?\d+) /.exec(p)!, [x, y, c, d] = m.slice(1).map(value) as [number, number, number, number]; return only(range(-20, 20), (a) => a * x + 2 * y === c) + only(range(-20, 20), (b) => 3 * x + b * y === d); }],
    [/兩位數/, ([s, d]) => only(range(10, 99), (n) => { const [a, b] = [Math.floor(n / 10), n % 10]; return a + b === s && 10 * b + a - n === d; })],
    [/爺爺/, ([k, t]) => { const x = only(range(1, 99), (y) => y + k! * y === t); return t! - 2 * x; }],
  ],
  coord: [
    [/^坐標平面/, (_, p) => quadrant(...points(p)[0]!)], [/軸的距離/, (_, p) => Math.abs(points(p)[0]![p.includes('x 軸') ? 1 : 0])],
    [/倖存者從/, ([, , a, b], p) => { const [x, y] = points(p)[0]!; return point(x + (p.includes('往東') ? a! : -a!), y + (p.includes('往北') ? b! : -b!)); }],
    [/對稱點是/, (_, p) => { const [x, y] = points(p)[0]!; return p.includes('x 軸') ? point(x, -y) : point(-x, y); }], [/^A 是/, (_, p) => { const [a, b] = points(p); return Math.hypot(a![0] - b![0], a![1] - b![1]); }],
    [/三個頂點/, (_, p) => { const [a, b, c] = points(p) as [[number, number], [number, number], [number, number]]; return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }],
    [/^點 \(a, b\)/, (_, p) => { const q = '一二三四'.indexOf(/在第(.)象限/.exec(p)![1]!), a = q === 0 || q === 3 ? 5 : -5, b = q < 2 ? 7 : -7, m = /。點 \((.*?), (.*?)\)/.exec(p)!; return quadrant(calc(m[1]!, { a, b }), calc(m[2]!, { a, b })); }],
    [/古井/, (_, p) => { const [m, a] = points(p) as [[number, number], [number, number]]; return (c) => { const [d] = points(c); return same((a[0] + d![0]) / 2, m[0]) && same((a[1] + d![1]) / 2, m[1]); }; }],
  ],
  graph: [
    [/會通過哪一個點/, (_, p) => { const [l, r] = sides(/^直線 (.*?) 會/.exec(p)![1]!); return (c) => { const [[x, y]] = points(c) as [[number, number]]; return calc(l, { x, y }) === calc(r); }; }],
    [/平行的直線/, (_, p) => { const [x, y] = points(p)[0]!; return p.includes('x 軸平行') ? `y = ${`${y}`.replace('-', '−')}` : `x = ${`${x}`.replace('-', '−')}`; }],
    [/和 [xy] 軸相交/, (_, p) => point(...meet([/^直線 (.*?) 和/.exec(p)![1]!, p.includes('x 軸') ? 'y = 0' : 'x = 0']))],
    [/a 是多少/, (_, p) => { const m = /ax \+ (\d+)y = (−?\d+)/.exec(p)!, [x, y] = points(p)[0]!; return only(range(-50, 50), (a) => a * x + Number(m[1]) * y === value(m[2]!)); }],
    [/坐標軸圍成/, (_, p) => { const eq = /^直線 (.*?) 和/.exec(p)![1]!; return Math.abs(meet([eq, 'y = 0'])[0] * meet([eq, 'x = 0'])[1]) / 2; }],
    [/ 和 \S.* = .*相交在哪一點/, (_, p) => { const m = /^直線 (.*?) 和 (.*?) 相交/.exec(p)!; return point(...meet([m[1]!, m[2]!])); }],
    [/一條直線通過/, (_, p) => (c) => points(p).every(([x, y]) => same(calc(sides(c)[1], { x }), y))],
  ],
  prop: [
    [/^比例式/, (_, p) => { const s = p.replace('比例式 ', '').split('，')[0]!; return only(range(1, 9999), (x) => { const [a, b, c, d] = numbers(s.replace('x', `${x}`)); return a! * d! === b! * c!; }); }],
    [/^y 和 x 成/, ([a, b, c], p) => (p.includes('正比') ? b! / a! * c! : a! * b! / c!)], [/存糧/, ([a, d, b]) => a! * d! / b!], [/斧頭/, ([a, w, b]) => w! / a! * b!],
    [/^已知/, ([a, b]) => (c) => { const [x, y] = numbers(c) as [number, number]; return a! * x === b! * y; }], [/城牆/, ([w, d, done, more]) => { let left = w! * d! - w! * done!, t = 0; while (left > 0) { left -= w! + more!; t++; } return t; }],
    [/^x：y：z/, (n) => { const [a, b, c, t] = n as [number, number, number, number], k = t / (a + b + c); return k * a + 2 * k * b - k * c; }], [/齒輪/, ([a, b, n]) => a! * n! / b!],
  ],
  ineq: [
    [/門上刻著/, ([n], p) => (c) => range(0, 99).every((x) => holds(c, x) === (/最多|不能超過/.test(p) ? x <= n! : /至少/.test(p) ? x >= n! : x > n!))],
    [/^解不等式/, (_, p) => agrees(/^解不等式 (.*)。/.exec(p)![1]!)], [/渡船/, ([cap, load, w]) => first(0, (x) => load! + w! * (x + 1) > cap!)],
    [/^已知 a < b/, () => (c) => [[-9, -4], [-3, 5], [2, 8], [0, 1], [-1, 0]].every(([a, b]) => { const m = c.split(/ ([<>]) /); return compare(calc(m[0]!, { a: a!, b: b! }), m[1]!, calc(m[2]!, { a: a!, b: b! })); })],
    [/^滿足/, (_, p) => range(-300, 300).filter((x) => holds(/^滿足 (.*) 的整數/.exec(p)![1]!, x)).length], [/過橋費/, ([q, w, fix]) => first(1, (x) => w! * x + fix! < q! * x)],
    [/次考試/, (n) => { const k = n[0]!, v = n.slice(1, 1 + k), goal = n.at(-1)!; return first(0, (x) => (total(v) + x) / (k + 1) >= goal); }],
  ],
  stats: [
    [/^有一組資料/, (n) => middle(n)], [/眾數是多少/, (n) => { const c = n.map((x) => n.filter((y) => y === x).length); return only([...new Set(n)], (x) => n.filter((y) => y === x).length === Math.max(...c)); }],
    [/排隊等船/, (n) => middle(n)], [/平均每人/, ([a, p, b, q]) => (a! * p! + b! * q!) / (a! + b!)], [/加進一個箱子/, ([n, m, w]) => only(range(1, 9999), (x) => same((n! * m! + x) / (n! + 1), w!))],
    [/存糧是/, (n) => { const v = n.slice(0, 5), w = v.map((x) => (x === n[5] ? n[6]! : x)), t = (a: number, b: number) => (b > a ? '變大' : b < a ? '變小' : '不變'), [x, y] = [t(total(v), total(w)), t(middle(v), middle(w))]; return x === y ? `平均數和中位數都${x}` : `平均數${x}，中位數${y}`; }],
    [/大多數人/, (n) => { const [all, few, a, b] = n as [number, number, number, number]; if (few * 2 >= all || !same((few * a + (all - few) * b) / all, n[4]!)) throw new Error('平均寫錯'); return `眾數，第 ${b} 天`; }],
    [/再加進一個整數/, (n) => { const v = n.slice(0, 4), x = only(range(-50, 99), (y) => middle([...v, y]) === n[4]); return total([...v, x]) / 5; }],
  ],
  chart: [
    [/■/, (_, _p, f) => { const [head, ...rows] = table(f), r = rows.find((x) => x.includes('■'))!, c = r.indexOf('■'), v = Number(r.at(-1)) - total(r.slice(1, -1).filter((x) => x !== '■').map(Number)), down = Number(rows.at(-1)![c]) - total(rows.slice(0, -1).filter((x) => x !== r).map((x) => Number(x[c]))); if (v !== down || !head) throw new Error('列和欄對不起來'); return v; }],
    [/等船(不到|滿)/, ([cut], p, f) => total(groups(f).filter((g) => (p.includes('不到') ? g.lo < cut! : g.lo >= cut!)).map((g) => g.n))],
    [/看列聯表，.*當中/, (_, p, f) => { const g = grid(f), m = /，(.*?)當中，「(.*?)」/.exec(p)!; return g.num(m[1]!, m[2]!) / g.num(m[1]!, '合計') * 100; }],
    [/百分率最高/, (_, _p, f) => { const g = grid(f); return pick(g.rows, g.rows.map((r) => g.num(r, '獲救人數') / g.num(r, '全村人數')), true); }],
    [/佔全部的/, ([a], _p, f) => { const g = groups(f); return g.find((x) => x.lo === a)!.n / total(g.map((x) => x.n)) * 100; }],
    [/正中間的那個人/, (_, _p, f) => { const all = groups(f).flatMap((g) => Array.from({ length: g.n }, () => g.name)); if (all.length % 2 === 0) throw new Error('人數是偶數'); return `${all[(all.length - 1) / 2]} 天`; }],
    [/合起來，獲救/, (_, _p, f) => { const g = grid(f), all = g.rows.map((r) => g.num(r, '全村人數')); return total(g.rows.map((r, i) => all[i]! * g.num(r, '獲救的百分率') / 100)) / total(all) * 100; }],
    [/圓形圖/, (_, p, f) => { const g = grid(f); return g.num(quoted(p)[0]!, '車數') / total(g.col('車數')) * 360; }],
  ],
  symmetry: [
    [/線段 AB 長 \d/, ([a]) => a! / 2], [/線段 AB 長幾公分/, ([a]) => a! + a!], [/底邊長/, ([a, b]) => a! + b! + b!], [/箏形/, ([a, b]) => a! + b! + b! + a!],
    [/垂直平分線/, (_, p) => { const m = /PA = (.*?)，PB = (\d+)/.exec(p)!; return root(`${m[1]} = ${m[2]}`); }],
    [/會看到幾個正方形/, (_, p, f) => { const h = heap(f), lines = p.includes('前面') ? h[0]!.map((_, c) => h.map((r) => r[c]!)) : h; return total(range(1, 9).map((z) => lines.filter((l) => l.some((x) => x >= z)).length)); }],
    [/^等腰三角形 ABC/, ([a], p) => { const B = p.includes('∠B =') ? a! : only(range(1, 178).map((x) => x / 2), (x) => 2 * x + a! === 180); return p.includes('∠A 是') ? 180 - 2 * B : B; }],
    [/^四邊形/, ([a, b]) => 2 * (180 - a! - b!)], [/摺痕/, ([a]) => 180 - a! - a!], [/實心長方體/, (_, _p, f) => { const h = heap(f).flat(), top = Math.max(...h); return total(h.map((x) => top - x)); }],
  ],
  lost: [
    [/「負號」.*會算成多少/, (_, p) => calc(/以前，(.*?) 會/.exec(p)![1]!.replace(/−/g, ''))], [/「指數」/, (_, p) => { const [a, b] = plain(/以前，(\S+) 會/.exec(p)![1]!).split('^').map(Number); return a! * b!; }],
    [/「負負得正」/, (_, p) => { const s = /以前，(.*?) 會算成/.exec(p)![1]!, m = /\(−(\d+)\) × \(−(\d+)\)/.exec(s)!; return calc(s.replace(m[0], `(−${Number(m[1]) * Number(m[2])})`)); }],
    [/「負號」.*多多少/, (_, p) => { const s = /正數。(.*?) 會/.exec(p)![1]!; return calc(s.replace(/−/g, '')) - calc(s); }],
    [/括號直接擦掉/, (_, p) => calc(/擦掉。(.*?) 會/.exec(p)![1]!.replace(/[()]/g, ''))],
    [/只管括號裡的第一項/, (_, p) => { const m = /第一項。(\d+) − (\d+)\((\d+)x − (\d+)\) 在 x = (\d+)/.exec(p)!, [k, q, a, b, x] = m.slice(1).map(Number) as [number, number, number, number, number]; return k - q * (a * x - b) - (k - q * a * x - q * b); }],
    [/「不等號轉向」/, (_, p) => agrees(/帳本上 (.*?) 的解/.exec(p)![1]!)], [/「絕對值」/, (_, p) => { const s = /括號。(.*?) 會/.exec(p)![1]!; return calc(s) - calc(s.replace(/\|(.*?)\|/g, '($1)')); }],
  ],
};
/** 底數不同時，□ 該是多少：逐一嘗試 */
const gap = (p: string): number => { const [l, r] = p.split('，')[0]!.split(' = ') as [string, string], base = Number(/^\d+/.exec(r)![0]); return only(range(1, 99), (k) => Math.abs(logs(l) - k * Math.log(base)) < 1e-9); };

export const JUDGE: Record<number, Judge> = { 4: FOUR, 6: SIX, 7: SEVEN };

/** 動手題沒有選項：用這幾種技能的解法重算題幹，看 answer（寫給孩子看的答案）對不對得上。回傳找到幾種解法、有沒有全部相符 */
export function solved(grade: number, skills: readonly string[], prompt: string, answer: string): { hits: number; ok: boolean } {
  const hits = skills.flatMap((id) => (JUDGE[grade]![id] ?? []).filter(([re]) => re.test(prompt)));
  return { hits: hits.length, ok: hits.some(([, solve]) => { try { const want = solve(numbers(prompt), prompt, null as unknown as Figure); return typeof want === 'function' ? want(answer) : typeof want === 'number' ? same(val(answer), Math.round(want * 1e9) / 1e9) : answer === want; } catch { return false; } }) };
}

/** 找出和獨立解法不一致的地方 */
export function wrongs(grade: number, skill: string, q: { prompt: string; choices?: string[] | undefined; answer?: unknown; figure?: string | undefined }): string[] {
  const hits = (JUDGE[grade]![skill] ?? []).filter(([re]) => re.test(q.prompt));
  if (hits.length !== 1) return [`有 ${hits.length} 種解法：${q.prompt}`];
  try {
    const want = hits[0]![1](numbers(q.prompt), q.prompt, q.figure ? see(q.figure) : (null as unknown as Figure));
    const fits = typeof want === 'function' ? want : (c: string): boolean => (typeof want === 'number' ? same(val(c), Math.round(want * 1e9) / 1e9) : c === want);
    const right = q.choices!.flatMap((c, i) => (fits(c) ? [i] : []));
    return right.length === 1 && right[0] === q.answer ? [] : [`${q.prompt} ${q.choices!.join('|')} 標準答案 ${q.choices![q.answer as number]}，重算 ${typeof want === 'number' ? say(want) : typeof want === 'string' ? want : ''}，符合的是 ${right.map((i) => q.choices![i]).join('|') || '無'}`];
  } catch (e) { return [`${(e as Error).message}（${q.prompt}）`]; }
}

/** 解析裡寫錯的算式：文字與標點之間每一段「甲 = 乙 = 丙」都重算，可以有負數、次方和絕對值；含文字代號的由選項那邊檢查 */
export function badSums(text: string): string[] {
  const left = text.replace(/(\d+) ÷ (\d+) = (\d+) 餘 (\d+)/g, (all, a, b, q, r) => (Number(b) * Number(q) + Number(r) === Number(a) && Number(r) < Number(b) ? '，' : `，${all.replace('餘', '+')}`));
  return left.replace(/\d+(：\d+)+/g, 'x').split(/(?!又\d)[\u4e00-\u9fff，。：；？！、「」（）～…□■∠°]+/).filter((c) => c.includes('=') && !/[a-zA-Z<>≤≥%]|^ *[×÷+]/.test(c)).map((c) => c.trim()).filter((c) => {
    const parts = c.split('=').map((x) => x.trim()).filter(Boolean);
    try { return parts.slice(1).some((x) => !same(calc(parts[0]!), calc(x))); } catch { return true; }
  });
}
