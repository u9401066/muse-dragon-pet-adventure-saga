/** Smoke：社會題產生器。答案由這裡另寫的解法從題幹與附圖重算，不使用出題程式的數字 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { questionSchema } from '../src/content/schema.ts';
import { socialBatch, socialById, socialQuestion, socialSkills } from '../src/engine/socialgen.ts';
import { badSums, bearing, best, chart, faults, fillAt, grid, mismatch, nums, one, opposite, quarter, read, table, total, truth, type Figure, type Rule } from './figure-reader.ts';
import { SOCIAL4 } from './socialgen-judge4.ts';
import { SOCIAL6 } from './socialgen-judge6.ts';
import { SOCIAL7 } from './socialgen-judge7.ts';

const SEEDS = 300, LIMIT: Record<number, number> = { 3: 60, 4: 95, 5: 100, 6: 110, 7: 120 };
const spread = (i: number): number => (i * 3331 + 17) % 1_000_000;

// ── 讀圖 ─────────────────────────────────

interface Spot { name: string; x: number; y: number }
/** 地圖上的地名與位置（字的中心） */
const spots = (f: Figure): Spot[] => f.texts.filter((t) => t.s.length > 1).map((t) => ({ name: t.s, x: t.x, y: t.y - 6 }));
const spot = (f: Figure, name: string): Spot => one(spots(f), (s) => s.name === name);
/** 從 a 看 b 在哪一方；九宮格的格子寬 84、高 56，先換成一樣大再量角度 */
const from = (f: Figure, a: Spot, b: Spot): string => bearing(f, (b.x - a.x) / 84, (b.y - a.y) / 56);
/** a 的某一方緊鄰的地方；歪斜的方向不算 */
const beside = (f: Figure, a: string, dir: string): string => { const me = spot(f, a), near = spots(f).filter((s) => s.name !== a && Math.max(Math.abs(s.x - me.x) / 84, Math.abs(s.y - me.y) / 56) < 1.1 && from(f, me, s) === dir); return one(near, () => true).name; };
/** 方格圖：地名在哪一格，由軸上的字母與數字決定 */
const cells = (f: Figure): { name: string; c: number; r: number }[] => spots(f).map((s) => ({ name: s.name, c: 'ABCDEF'.indexOf(one(f.texts, (t) => /^[A-F]$/.test(t.s) && Math.abs(t.x - s.x) < 1).s), r: Number(one(f.texts, (t) => /^[1-5]$/.test(t.s) && Math.abs(t.y - 6 - s.y) < 1).s) }));
const cell = (f: Figure, name: string) => one(cells(f), (c) => c.name === name);
const ROUND = ['北', '東', '南', '西'], STEP: Record<string, [number, number]> = { 北: [0, 1], 東: [1, 0], 南: [0, -1], 西: [-1, 0] };
/** 街道圖：從某個路口照著走，最後那個路口寫的地名（圖的上方要是北） */
const walk = (f: Figure, start: string, legs: [string, number][]): string => {
  const me = spot(f, start), xs = [...new Set(f.circles.map((c) => c.x))].sort((a, b) => a - b), ys = [...new Set(f.circles.map((c) => c.y))].sort((a, b) => b - a);
  if (bearing(f, 0, -1) !== '北') throw new Error('街道圖的上方不是北');
  let c = xs.indexOf(me.x), r = ys.indexOf(me.y);
  if (c < 0 || r < 0) throw new Error('地名不在路口上');
  for (const [d, n] of legs) { c += STEP[d]![0] * n; r += STEP[d]![1] * n; if (xs[c] === undefined || ys[r] === undefined) throw new Error('走出地圖了'); }
  return one(spots(f), (s) => s.x === xs[c] && s.y === ys[r]).name;
};
const clock = (h: string, m?: string): number => Number(h) * 60 + Number(m ?? 0);
const ferries = (f: Figure) => { const t = grid(f); return t.rows.map((r) => { const at = (c: string) => { const [h, m] = t.at(r, c).split(':') as [string, string]; return clock(h, m); }; return { name: r, go: at('開船'), land: at('到對岸') }; }); };
/** 正字：每一列的筆畫數 */
const votes = (f: Figure): { name: string; n: number }[] => f.texts.map((t) => ({ name: t.s, n: f.lines.filter((l) => l.cls === 'vote' && Math.abs((l.y1 + l.y2) / 2 - (t.y - 6)) < 16).length }));
/** 年代線或年代表：每件事的年份 */
const deeds = (f: Figure): { name: string; year: number }[] => (f.circles.length ? f.texts.filter((t) => !/^\d/.test(t.s)).map((t) => ({ name: t.s, year: Number(one(f.texts, (y) => /^\d/.test(y.s) && y.x === t.x).s) })) : table(f).slice(1).map((r) => ({ name: r[0]!, year: nums(r[1]!)[0]! })));

/** 紅線的長度是比例尺的幾倍 */
const inBars = (f: Figure): { road: number; line: number; each: number; unit: string } => {
  const p = f.polylines[0]!, bar = one(f.lines, (l) => l.w === 4), one1 = bar.x2 - bar.x1, [, n, unit] = /^＝ (\d+) (公里|公尺)$/.exec(one(f.texts, (t) => t.s.startsWith('＝')).s)!, last = p[p.length - 1]!, thin = f.lines.filter((l) => l.w === 0.6 && l.x1 === l.x2).map((l) => l.x1).sort((a, b) => a - b);
  if (thin[1]! - thin[0]! !== one1) throw new Error('格子和比例尺不一樣長');
  return { road: total(p.slice(1).map((q, i) => Math.hypot(q[0] - p[i]![0], q[1] - p[i]![1]))) / one1, line: Math.hypot(last[0] - p[0]![0], last[1] - p[0]![1]) / one1, each: Number(n), unit: unit! };
};
/** 圖例由低到高排好的花樣 */
const legend = (f: Figure): { fill: string; text: string }[] => f.rects.filter((r) => r.w === 26).map((r) => ({ fill: r.fill, text: one(f.texts, (t) => t.x === 260 && t.y > r.y && t.y < r.y + r.h).s })).sort((a, b) => (nums(a.text)[0]! + (a.text.includes('以上') ? 0.5 : a.text.includes('以下') ? -0.5 : 0)) - (nums(b.text)[0]! + (b.text.includes('以上') ? 0.5 : b.text.includes('以下') ? -0.5 : 0)));
const rank = (f: Figure, x: number, y: number): number => { const at = fillAt(f, x, y), i = legend(f).findIndex((l) => l.fill === at); if (i < 0) throw new Error('圖例沒有這個花樣'); return i; };
/** 村子在第幾級；字的底框四角都要在同一區，才不會看錯 */
const towns = (f: Figure): { name: string; level: number; x: number; y: number }[] => f.texts.filter((t) => /^[甲乙丙丁]$/.test(t.s)).map((t) => {
  const level = rank(f, t.x, t.y - 6);
  for (const [dx, dy] of [[-8, -14], [8, -14], [-8, 2], [8, 2]] as const) if (rank(f, t.x + dx, t.y + dy) !== level) throw new Error(`${t.s}村壓在兩區的交界`);
  return { name: `${t.s}村`, level, x: t.x, y: t.y - 6 };
});
const shape = (f: Figure): string => {
  const [x1, y1, x2, y2] = one(f.paths, (p) => p.dash).d.match(/-?[\d.]+/g)!.map(Number) as [number, number, number, number], [a, b] = ['甲村', '乙村'].map((n) => one(towns(f), (t) => t.name === n));
  if (Math.hypot(a!.x - x1, a!.y - y1) > 1 || Math.hypot(b!.x - x2, b!.y - y2) > 1) throw new Error('紅線沒有連到村子');
  const v = Array.from({ length: 401 }, (_, i) => rank(f, x1 + ((x2 - x1) * i) / 400, y1 + ((y2 - y1) * i) / 400)), ways = v.slice(1).map((x, i) => Math.sign(x - v[i]!)).filter(Boolean).filter((d, i, l) => d !== l[i - 1]).join();
  return { '1': '一路上坡', '-1': '一路下坡', '1,-1': '先上坡，再下坡', '-1,1': '先下坡，再上坡' }[ways] ?? '說不清楚';
};
/** 路線圖：每一段的時間由線中間的字讀出，打叉的不能走 */
const network = (f: Figure): { a: string; b: string; t: number }[] => {
  const nodes = f.circles.map((c) => ({ ...c, name: one(f.texts, (t) => t.x === c.x && Math.abs(t.y - 6 - c.y) < 1).s })), node = (x: number, y: number) => one(nodes, (n) => Math.hypot(n.x - x, n.y - y) < 1).name, cuts = f.paths.map((p) => nums(p.d)).map(([x, y]) => [x! + 9, y! + 9] as const);
  return f.lines.map((l) => { const mx = (l.x1 + l.x2) / 2, my = (l.y1 + l.y2) / 2, cut = cuts.some(([x, y]) => Math.hypot(x - mx, y - my) < 1), text = f.texts.filter((t) => Math.hypot(t.x - mx, t.y - 6 - my) < 1); if (cut === (text.length === 1)) throw new Error('路段的時間不清楚'); return { a: node(l.x1, l.y1), b: node(l.x2, l.y2), t: cut ? Infinity : nums(text[0]!.s)[0]! }; });
};
const along = (f: Figure, way: string): number => { const net = network(f), stops = way.split('→'); return total(stops.slice(1).map((b, i) => one(net, (e) => (e.a === stops[i] && e.b === b) || (e.b === stops[i] && e.a === b)).t)); };
/** 從甲到戊所有不重複經過村子的走法 */
const ways = (f: Figure): string[] => { const net = network(f), out: string[] = [], go = (path: string[]): void => { const at = path[path.length - 1]!; if (at === '戊') { out.push(path.join('→')); return; } for (const e of net) { const to = e.a === at ? e.b : e.b === at ? e.a : ''; if (to && !path.includes(to)) go([...path, to]); } }; go(['甲']); return out; };

// ── 另一套解法：三年級 ────────────────────

const prices = (f: Figure): { name: string; v: number }[] => table(f).slice(1).map((r) => ({ name: r[0]!, v: nums(r[1]!)[0]! }));
const cost = (f: Figure, name: string): number => one(prices(f), (p) => p.name === name).v;
const say = (t: number): string => `上午 ${Math.floor(t / 60)} 時${t % 60 ? ` ${t % 60} 分` : ''}`;
const TURN: Record<string, number> = { 右: 1, 左: -1 };
const then = (d: string, turn: string): string => ROUND[(ROUND.indexOf(d) + TURN[turn]! + 4) % 4]!;

const GRADE3: Record<string, Rule[]> = {
  compass: [
    [/^(.+)在(.+)的哪一(?:邊|個方向)？/, (m, f) => { const d = from(f, spot(f, m[2]!), spot(f, m[1]!)); return (c) => c.replace(/[邊方]$/, '') === d; }],
    [/^(.+)的(.)邊是什麼地方？/, (m, f) => beside(f, m[1]!, m[2]!)],
    [/站在(.+)，面向(.)方。..的(左手邊|右手邊|背後|前方|前面|正前方)是/, (m, f) => beside(f, m[1]!, quarter(m[2]!, m[3] === '左手邊' ? -1 : m[3] === '右手邊' ? 1 : m[3] === '背後' ? 2 : 0))],
  ],
  grid: [
    [/。([A-F])(\d) 這一格是什麼地方/, (m, f) => one(cells(f), (c) => 'ABCDEF'[c.c] === m[1] && c.r === Number(m[2])).name],
    [/。(..)在哪一格/, (m, f) => { const c = cell(f, m[1]!); return `${'ABCDEF'[c.c]}${c.r}`; }],
    [/^從(..)走到(..)，要怎麼走/, (m, f) => { const a = cell(f, m[1]!), b = cell(f, m[2]!); return (c) => { let [x, y] = [a.c, a.r]; for (const s of c.matchAll(/往(.) (\d) 格/g)) { x += STEP[s[1]!]![0] * Number(s[2]); y += STEP[s[1]!]![1] * Number(s[2]); } return x === b.c && y === b.r; }; }],
    [/從(..)出發，往(.) (\d) 格、往(.) (\d) 格，會走到哪一格/, (m, f) => { const a = cell(f, m[1]!), [p, q] = [STEP[m[2]!]!, STEP[m[4]!]!]; return `${'ABCDEF'[a.c + p[0] * Number(m[3]) + q[0] * Number(m[5])]}${a.r + p[1] * Number(m[3]) + q[1] * Number(m[5])}`; }],
    [/^(..)在(..)的(.)邊 (\d) 格、(.)邊 (\d) 格。那麼，(..)在(..)的什麼位置/, (m) => { if (m[1] !== m[8] || m[2] !== m[7]) throw new Error('問的不是同一對'); return `${opposite(m[3]!)}邊 ${m[4]} 格、${opposite(m[5]!)}邊 ${m[6]} 格`; }],
    [/離(..)最近的是哪裡/, (m, f) => { const a = cell(f, m[1]!), rest = cells(f).filter((c) => c.name !== m[1]); return rest[best(rest.map((c) => Math.abs(c.c - a.c) + Math.abs(c.r - a.r)), false)]!.name; }],
  ],
  route: [
    [/^從(..)往(.)走 (\d) 個路口，再往(.)走 (\d) 個路口，會到哪裡/, (m, f) => walk(f, m[1]!, [[m[2]!, Number(m[3])], [m[4]!, Number(m[5])]])],
    [/^從(..)往(.)走 (\d) 個路口，(左|右)轉走 (\d) 個路口，會到哪裡/, (m, f) => walk(f, m[1]!, [[m[2]!, Number(m[3])], [then(m[2]!, m[4]!), Number(m[5])]])],
    [/^從(..)往(.)走 (\d) 個路口，(左|右)轉走 (\d) 個路口，再(左|右)轉走 (\d) 個路口/, (m, f) => { const d = then(m[2]!, m[4]!); return walk(f, m[1]!, [[m[2]!, Number(m[3])], [d, Number(m[5])], [then(d, m[6]!), Number(m[7])]]); }],
    [/往(.)走 (\d) 個路口，再往(.)走 (\d) 個路口，到了.*照原路走回/, (m) => `先往${opposite(m[3]!)} ${m[4]} 個路口，再往${opposite(m[1]!)} ${m[2]} 個`],
  ],
  ferry: [
    [/上午 (\d+) 時(?: (\d+) 分)?到渡口，最早可以搭哪一班船/, (m, f) => ferries(f).find((x) => x.go >= clock(m[1]!, m[2]))!.name],
    [/上午 (\d+) 時(?: (\d+) 分)?到渡口，搭最早的一班船。要等幾分鐘/, (m, f) => { const at = clock(m[1]!, m[2]); return Math.min(...ferries(f).filter((x) => x.go >= at).map((x) => x.go)) - at; }],
    [/要在上午 (\d+) 時(?: (\d+) 分)?以前到對岸/, (m, f) => { const ok = ferries(f).filter((x) => x.land <= clock(m[1]!, m[2])); return ok[ok.length - 1]!.name; }],
    [/上午 (\d+) 時(?: (\d+) 分)?出門，走 (\d+) 分鐘到渡口/, (m, f) => say(ferries(f).find((x) => x.go >= clock(m[1]!, m[2]) + Number(m[3]))!.land)],
  ],
  budget: [
    [/帶了 (\d+) 元，先買了(.+)。剩下的錢還買得起哪一樣/, (m, f) => one(prices(f), (p) => p.name !== m[2] && p.v <= Number(m[1]) - cost(f, m[2]!)).name],
    [/不超過 (\d+) 元、要能防水、比 (\d+) 公克輕/, (m, f) => { const t = grid(f); return one(t.rows, (r) => t.num(r, '價錢（元）') <= Number(m[1]) && t.at(r, '防水') === '可以' && t.num(r, '重量（公克）') < Number(m[2])); }],
    [/有 (\d+) 元，一定要先買(一.+)和(一.+)。剩下的錢還能買什麼/, (m, f) => { const left = Number(m[1]) - cost(f, m[2]!) - cost(f, m[3]!), can = prices(f).filter((p) => p.name !== m[2] && p.name !== m[3] && p.v <= left); return can.length ? `只能買${one(can, () => true).name}` : '什麼都不能買'; }],
    [/^..每星期有 (\d+) 元，花掉 (\d+) 元.*現在存了 (\d+) 元，想買 (\d+) 元/, (m) => { let n = 0, have = Number(m[3]); while (have < Number(m[4])) { have += Number(m[1]) - Number(m[2]); n++; } return n; }],
  ],
  vote: [
    [/一筆是一票。(.+)得到幾票/, (m, f) => one(votes(f), (v) => v.name === m[1]).n],
    [/最多票的活動，比最少票的活動多幾票/, (_, f) => { const v = votes(f).map((x) => x.n); return Math.max(...v) - Math.min(...v); }],
    [/票最多的兩個要再投一次/, (_, f) => { const v = votes(f), all = total(v.map((x) => x.n)); if (v.some((x) => x.n * 2 > all)) throw new Error('已經有超過一半的'); return (c) => { const two = c.split('和'), low = Math.min(...two.map((n) => one(v, (x) => x.name === n).n)); return v.filter((x) => !two.includes(x.name)).every((x) => x.n < low); }; }],
    [/全班 (\d+) 人，每人最多投一票。有幾個人沒有投票/, (m, f) => Number(m[1]) - total(votes(f).map((x) => x.n))],
    [/全班 (\d+) 人，贊成的人要超過全班的一半/, (m, f) => { const t = grid(f); if (t.rows.some((r) => t.num(r, '贊成') + t.num(r, '反對') > Number(m[1]))) throw new Error('票數比人數多'); return one(t.rows, (r) => t.num(r, '贊成') * 2 > Number(m[1])); }],
  ],
  timeline: [
    [/哪一件事(最早|最晚|第二早|第二晚)發生/, (m, f) => { const d = deeds(f).sort((a, b) => a.year - b.year); return d[{ 最早: 0, 第二早: 1, 第二晚: d.length - 2, 最晚: d.length - 1 }[m[1]!]!]!.name; }],
    [/哪一件事在(.+)以後、(.+)以前發生/, (m, f) => { const d = deeds(f), y = (n: string) => one(d, (x) => x.name === n).year, xs = f.texts.filter((t) => /^\d/.test(t.s)).sort((a, b) => a.x - b.x).map((t) => Number(t.s)); if (xs.some((v, i) => i > 0 && v <= xs[i - 1]!)) throw new Error('年代線沒有照順序'); return one(d, (x) => x.year > y(m[1]!) && x.year < y(m[2]!)).name; }],
    [/^(.+)以後，過了幾年才(.+)？/, (m, f) => one(deeds(f), (x) => x.name === m[2]).year - one(deeds(f), (x) => x.name === m[1]).year],
    [/^「(.+?)」比「(.+?)」(早|晚) (\d+) 年，「(.+?)」比「(.+?)」(早|晚) (\d+) 年。三件事由早到晚/, (m) => { const y: Record<string, number> = { [m[2]!]: 0 }; y[m[1]!] = (m[3] === '晚' ? 1 : -1) * Number(m[4]); y[m[5]!] = y[m[6]!]! + (m[7] === '晚' ? 1 : -1) * Number(m[8]); return Object.keys(y).sort((a, b) => y[a]! - y[b]!).join('、'); }],
    [/在 (\d+) 年(.+?)。(.+?)比(.+?)(早|晚) (\d+) 年，(.+?)又比(.+?)(早|晚) (\d+) 年。(.+?)是哪一年/, (m) => { const y: Record<string, number> = { [m[2]!]: Number(m[1]) }; y[m[3]!] = y[m[4]!]! + (m[5] === '晚' ? 1 : -1) * Number(m[6]); y[m[7]!] = y[m[8]!]! + (m[9] === '晚' ? 1 : -1) * Number(m[10]); return y[m[11]!]!; }],
  ],
};

// ── 另一套解法：五年級 ────────────────────

/** 一列一列數出來的年份對照：民國元年是西元 1912 年，前一年是民國前 1 年 */
const YEARS = new Map(Array.from({ length: 220 }, (_, i) => { const y = 1840 + i; return [y < 1912 ? `民國前 ${1912 - y} 年` : `民國 ${y - 1912 + 1} 年`, y] as const; }));
const year = (s: string): number => (s.startsWith('西元') ? nums(s)[0]! : YEARS.get(s)!);
const VIEW = /漂亮|好喝|舒服|親切|可愛|好吃|應該|有趣/, ELSEWHERE = /越來越多|山上來的|找不到工作|去年賣得|外地人|每天吃/;
/** 一句話和表比對：true 對、false 不對、看法或表裡查不到的回傳字串 */
const check = (f: Figure) => (c: string): boolean | '看法' | '查不到' => {
  if (VIEW.test(c)) return '看法';
  if (ELSEWHERE.test(c)) return '查不到';
  const t = grid(f), row = (n: string) => t.rows.find((r) => r.startsWith(`${n}（`))!, a = /^(.村)的(.+)比(.村)(多|少) (\d+) (.)$/.exec(c), b = /^四個村子裡，(.村)的(.+)最多$/.exec(c);
  if (a) { if (row(a[2]!) !== `${a[2]}（${a[6]}）`) throw new Error('單位不同'); return t.num(row(a[2]!), a[1]!) - t.num(row(a[2]!), a[3]!) === (a[4] === '多' ? 1 : -1) * Number(a[5]); }
  if (b) { const v = t.row(row(b[2]!)); return t.cols[best(v, true)] === b[1]; }
  throw new Error(`看不懂的說法：${c}`);
};
const grow = (f: Figure) => { const t = grid(f), n = t.num; return { t, born: (r: string) => n(r, '出生') - n(r, '死亡'), move: (r: string) => n(r, '搬進來') - n(r, '搬出去') }; };
const over = (part: number, all: number): boolean => part > all - part;
const SEASON: Record<string, number[]> = { 春季: [3, 4, 5], 夏季: [6, 7, 8], 秋季: [9, 10, 11], 冬季: [12, 1, 2] };
const rains = (f: Figure) => { const v = chart(f); if (v.map((x) => x.name).join() !== '1,2,3,4,5,6,7,8,9,10,11,12') throw new Error('月份不對'); const at = (m: number) => v[m - 1]!.v; return { v: v.map((x) => x.v), at, some: (from: number, to: number) => total(Array.from({ length: to - from + 1 }, (_, i) => at(from + i))) }; };

const GRADE5: Record<string, Rule[]> = {
  scale: [
    [/沿著路走，實際上有幾(公里|公尺)/, (m, f) => { const s = inBars(f); if (s.unit !== m[1]) throw new Error('單位不同'); return s.road * s.each; }],
    [/^地圖上 1 公分代表實際 (\d+) 公尺。.*圖上相距 (\d+) 公分，實際相距幾公里/, (m) => (Number(m[1]) * Number(m[2])) / 1000],
    [/^地圖上 1 公分代表實際 (\d+) 公尺。.*實際相距 ([\d.]+) 公里，在圖上相距幾公分/, (m) => Math.round(Number(m[2]) * 1000) / Number(m[1])],
    [/沿著路走比直線多走幾(公里|公尺)/, (m, f) => { const s = inBars(f); if (s.unit !== m[1]) throw new Error('單位不同'); return (s.road - s.line) * s.each; }],
    [/^甲圖 1 公分代表 (\d+) 公里，圖上的甲路長 (\d+) 公分；乙圖 1 公分代表 (\d+) 公里，圖上的乙路長 (\d+) 公分/, (m) => { const [a, b] = [Number(m[1]) * Number(m[2]), Number(m[3]) * Number(m[4])]; return `${a > b ? '甲' : '乙'}路比較長，長 ${Math.abs(a - b)} 公里`; }],
  ],
  terrain: [
    [/(.村)的高度在哪個範圍/, (m, f) => legend(f)[one(towns(f), (t) => t.name === m[1]).level]!.text],
    [/哪一個的位置最(高|低)/, (m, f) => { const t = towns(f); return t[best(t.map((x) => x.level), m[1] === '高')]!.name; }],
    [/沿著紅線從甲村走到乙村/, (_, f) => shape(f)],
  ],
  era: [
    [/「(民國 \d+ 年)，.*這是西元幾年/, (m) => `${year(m[1]!)} 年`],
    [/「西元 (\d+) 年，.*這是民國幾年/, (m) => (c) => YEARS.get(c) === Number(m[1])],
    [/哪一件事最(早|晚)發生/, (m, f) => { const t = grid(f); return t.rows[best(t.rows.map((r) => year(t.at(r, '年份'))), m[1] === '晚')]!; }],
    [/在((?:西元|民國前?) \d+ 年).+，((?:西元|民國) \d+ 年).+。兩件事相隔幾年/, (m) => year(m[2]!) - year(m[1]!)],
  ],
  people: [
    [/哪一段時間人口(增加|減少)最多/, (m, f) => { const v = chart(f), i = best(v.slice(1).map((x, k) => x.v - v[k]!.v), m[1] === '增加'); return `${v[i]!.name} 到 ${v[i + 1]!.name} 年`; }],
    [/這一年，村裡的人口怎麼變化/, (_, f) => { const g = grow(f), n = g.born('人數') + g.move('人數'); return `${n > 0 ? '增加' : '減少'} ${Math.abs(n)} 人`; }],
    [/出生的人比死亡的(多|少)，全村人口卻還是(減少|增加)/, (m, f) => { const g = grow(f); return one(g.t.rows, (r) => g.born(r) > 0 === (m[1] === '多') && g.born(r) + g.move(r) > 0 === (m[2] === '增加')); }],
    [/四個村子的人數紀錄，哪一個說法/, (_, f) => { const g = grow(f), all = g.t.rows.map((r) => g.born(r) + g.move(r)), at = (r: string) => all[g.t.rows.indexOf(r)]!; return truth([
      [/^(.村)的人口增加最多$/, (m) => at(m[1]!) > 0 && all.every((x, i) => g.t.rows[i] === m[1] || x < at(m[1]!))], [/^(.村)搬進來的人比搬出去的(多|少)$/, (m) => (m[2] === '多' ? g.move(m[1]!) > 0 : g.move(m[1]!) < 0)], [/^(.村)這一年的人口變(多|少)了$/, (m) => (m[2] === '多' ? at(m[1]!) > 0 : at(m[1]!) < 0)]]); }],
  ],
  rain: [
    [/哪一個月的雨量最(多|少)/, (m, f) => `${best(rains(f).v, m[1] === '多') + 1} 月`],
    [/一年有幾個月的雨量超過 (\d+) 毫米/, (m, f) => rains(f).v.filter((x) => x > Number(m[1])).length],
    [/哪一季的雨量最(多|少)/, (m, f) => { const r = rains(f), names = Object.keys(SEASON), k = names[best(names.map((n) => total(SEASON[n]!.map(r.at))), m[1] === '多')]!; return `${k}（${SEASON[k]![0]} 到 ${SEASON[k]![2]} 月）`; }],
    [/哪三個月最需要用池裡的水/, (_, f) => { const r = rains(f), s = [1, 4, 7, 10], k = s[best(s.map((a) => r.some(a, a + 2)), false)]!; return `${k} 到 ${k + 2} 月`; }],
    [/^看雨量圖，哪一個說法正確/, (_, f) => { const r = rains(f); return truth([
      [/^(\d+) 月的雨量比 (\d+) 月多$/, (m) => r.at(Number(m[1])) > r.at(Number(m[2]))], [/^(\d+) 到 (\d+) 月的雨量超過全年的一半$/, (m) => over(r.some(Number(m[1]), Number(m[2])), total(r.v))], [/^雨量最多的是 (\d+) 月$/, (m) => best(r.v, true) + 1 === Number(m[1])],
      [/^每個月的雨量都差不多$/, () => Math.max(...r.v) < Math.min(...r.v) * 1.5], [/^有 (\d+) 個月的雨量不到 100 毫米$/, (m) => r.v.filter((x) => x < 100).length === Number(m[1])]]); }],
  ],
  meeting: [
    [/出席的人過半數贊成，提案才通過。今天有 (\d+) 人出席/, (m) => { let n = 0; while (!over(n, Number(m[1]))) n++; return n; }],
    [/^公會有 (\d+) 人，規定要過半數的人出席才能開會。至少要有幾人出席/, (m) => { let n = 0; while (!over(n, Number(m[1]))) n++; return n; }],
    [/^公會有 (\d+) 人。.*哪一案通過了/, (m, f) => { const t = grid(f); return one(t.rows, (r) => { const [come, yes] = [t.num(r, '出席（人）'), t.num(r, '贊成（人）')]; if (come > Number(m[1]) || yes > come) throw new Error('人數不合理'); return over(come, Number(m[1])) && over(yes, come); }); }],
    [/出席 (\d+) 人，修正案 (\d+) 人贊成，整個提案 (\d+) 人贊成。結果怎樣/, (m) => { const [come, one1, all] = [1, 2, 3].map((i) => Number(m[i])) as [number, number, number], new1 = over(one1, come); return over(all, come) ? `照${new1 ? '修正' : '原來'}的內容去做` : `${new1 ? '修正後' : '原來'}的提案沒通過，不做`; }],
    [/^公會有 (\d+) 人，規定：.*今天出席 (\d+) 人，贊成 (\d+) 人，反對 (\d+) 人/, (m) => { const [all, come, yes, no] = [1, 2, 3, 4].map((i) => Number(m[i])) as [number, number, number, number]; if (yes + no > come || yes <= no) throw new Error('人數不合理'); const [p, q] = [over(come, all), over(yes, come)]; return p && q ? '通過，出席和贊成都過半數' : p ? '沒有通過，只有贊成的人不夠' : q ? '沒有通過，只有出席的人不夠' : '沒有通過，出席和贊成都不夠'; }],
  ],
  fact: [
    [/哪一句是個人的看法/, (_, f) => (c) => { const v = check(f)(c); if (v === false || v === '查不到') throw new Error(`說錯的話：${c}`); return v === '看法'; }],
    [/可以用這張表查出它對不對/, (_, f) => (c) => typeof check(f)(c) === 'boolean'],
    [/有這張表的資料支持/, (_, f) => (c) => check(f)(c) === true],
  ],
  ledger: [
    [/月初有 (\d+) 元.*月底一共有多少元/, (m, f) => { const rows = table(f).slice(1), sum = (c: number) => total(rows.map((r) => Number(r[c] || 0))); if (rows.some((r) => (r[1] === '') === (r[2] === ''))) throw new Error('帳本寫錯欄'); return Number(m[1]) + sum(1) - sum(2); }],
    [/^擺攤要付 (\d+) 元的攤位費。每.+成本 (\d+) 元，賣 (\d+) 元/, (m) => { let n = 0; while (n * Number(m[3]) < Number(m[1]) + n * Number(m[2])) n++; return n; }],
    [/哪裡賺得比較多？多賺幾元/, (_, f) => { const t = grid(f), v = t.rows.map((r) => t.num(r, '一個賺') * t.num(r, '估計賣出') - t.num(r, '攤位費')); return `${t.rows[best(v, true)]}賺得比較多，多賺 ${Math.abs(v[0]! - v[1]!)} 元`; }],
    [/^便宜的.+? (\d+) 元，可以用 (\d+) 個月；貴的.+? (\d+) 元，可以用 (\d+) 個月/, (m) => { const a = Number(m[1]) / Number(m[2]), b = Number(m[3]) / Number(m[4]); if (Number(m[1]) >= Number(m[3])) throw new Error('便宜的不便宜'); return `${a < b ? '便宜的' : '貴的'}比較划算，每個月省 ${Math.abs(a - b)} 元`; }],
  ],
  roads: [
    [/照(甲.+戊)走，一共要幾分鐘/, (m, f) => along(f, m[1]!.trim())],
    [/從甲村到戊村，(?:現在)?走哪一條路最快/, (_, f) => { const all = ways(f), t = all.map((w) => along(f, w)); return all[best(t, false)]!; }],
  ],
};

// ── 測試 ─────────────────────────────────

const units = (JSON.parse(readFileSync('data/curriculum.json', 'utf-8')) as { subjects: { id: string; units: { id: string; grades: number[] }[] }[] }).subjects.find((s) => s.id === 'social')!.units;
const codes = (JSON.parse(readFileSync('data/curriculum-map.json', 'utf-8')) as { subject: string; grade: number; code: string }[]).filter((e) => e.subject === '社會');
const idPattern = new RegExp((JSON.parse(readFileSync('data/question-schema.json', 'utf-8')) as { $defs: { question: { properties: { id: { pattern: string } } } } }).$defs.question.properties.id.pattern);

const RULES: Record<number, Record<string, Rule[]>> = { 3: GRADE3, 4: SOCIAL4, 5: GRADE5, 6: SOCIAL6, 7: SOCIAL7 }, GRADES = [3, 4, 5, 6, 7];
/** 後來加的題：可變的數字少一些，正解也不可以老是最長 */
const later = (grade: number): boolean => ![3, 5].includes(grade);

for (const grade of GRADES) {
  describe(`smoke：${grade} 年級社會出題`, () => {
    test('單元與代碼都在課綱裡', () => {
      const skills = socialSkills(grade);
      expect(skills.length).toBeGreaterThanOrEqual(7);
      expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length);
      for (const s of skills) {
        expect([s.id, s.difficulties]).toEqual([s.id, [1, 2, 3]]);
        expect([s.id, units.some((u) => u.id === s.unitId && u.grades.includes(grade))]).toEqual([s.id, true]);
        for (const c of s.codes) expect([s.id, c, codes.some((e) => e.code === c && e.grade === grade)]).toEqual([s.id, c, true]);
      }
    });

    for (const s of socialSkills(grade)) for (const d of s.difficulties) {
      test(`${s.name} 難度 ${d}：由題幹與圖重算相符，選項與圖合理`, () => {
        const bad: string[] = [], seen = new Set<string>(), where = [0, 0, 0, 0]; let longest = 0;
        for (let i = 0; i < SEEDS; i++) {
          const q = socialQuestion(grade, s.id, d, spread(i)), lines = [q.prompt, ...q.choices!, q.explanation], all = lines.join('\n');
          // 人名、選項順序不同不算不同的題目
          seen.add(q.prompt.replace(/^(?:[\u4e00-\u9fff]{2}(?=上午|帶了|要買|有 |每星期|從|站在|看完|月初|要選|要在))|[\u4e00-\u9fff]{2}村/g, '') + [...q.choices!].sort().join('|') + (q.figure ?? '')); where[q.answer as number]!++; if (q.choices!.every((c, k) => k === q.answer || c.length < q.choices![q.answer as number]!.length)) longest++;
          bad.push(...mismatch(RULES[grade]![s.id] ?? [], q), ...badSums(q.explanation).map((c) => `解析算錯：${c}（${q.prompt}）`), ...(q.figure ? faults(read(q.figure)).map((c) => `圖：${c}（${q.prompt}）`) : []));
          if (new Set(q.choices).size !== 4) bad.push(`選項重複：${q.choices!.join('|')}`);
          if (/NaN|undefined|null|Infinity|[-−]\d|\.\d{3}/.test(all) || q.choices!.some((c) => nums(c)[0] === 0 && !/ [分時]|^掛 0 顆/.test(c))) bad.push(`數字不合理：${all}`);
          if (/[濕污濶台]|單元|年級|學科/.test(all)) bad.push(`用字：${all}`);
          if (q.prompt.length > LIMIT[grade]!) bad.push(`太長：${q.prompt}`);
          for (const t of lines) if (/ {2}|[\u4e00-\u9fff][\dA-Z]|[\dA-Z][\u4e00-\u9fff]|(?<!=) [，。？、]/.test(t)) bad.push(`空格不對：${t}`);
          if (!questionSchema.safeParse(q).success || !idPattern.test(q.id)) bad.push(`格式不合：${q.id}`);
        }
        expect(bad.slice(0, 5)).toEqual([]);
        expect(seen.size).toBeGreaterThan(later(grade) ? 30 : 120); // 每種難度遠多於 12 種考點組合
        expect(Math.min(...where)).toBeGreaterThan(SEEDS * 0.15); // 正解位置分散
        if (later(grade)) expect(longest).toBeLessThan(SEEDS * 0.45);
      });
    }
  });
}

describe('edge：題號還原與不存在的題目', () => {
  test('同一個種子永遠同一題，由題號可以還原整題', () => {
    for (const grade of GRADES) for (const s of socialSkills(grade)) for (const d of s.difficulties) for (const seed of [0, 7, 1000, 999_999]) {
      const q = socialQuestion(grade, s.id, d, seed);
      expect(socialQuestion(grade, s.id, d, seed)).toEqual(q);
      expect(socialById(q.id)).toEqual(q);
    }
  });

  test('別科、寫法不同、不存在的題號都還原不出來', () => {
    for (const id of ['social-g3-hub-001', 'science-g3-gen-grid-1-007', 'social-g3-gen-grid-1-0007', 'social-g3-gen-grid-4-007', 'social-g3-gen-none-1-007', 'social-g4-gen-grid-1-007', '']) expect(socialById(id)).toBeUndefined();
    expect(socialSkills(2)).toEqual([]);
    expect(() => socialQuestion(3, 'grid', 1, -1)).toThrow();
    expect(() => socialQuestion(4, 'grid', 1, 1)).toThrow();
  });

  test('一次備好一疊，題號不重複，難度可以指定', () => {
    let n = 0;
    const rnd = () => (n = (n + 0.618034) % 1), pool = socialBatch(3, 2, rnd), hard = socialBatch(5, 1, rnd, [3]);
    expect(new Set(pool.map((q) => q.id)).size).toBe(socialSkills(3).length * 6);
    expect([hard.length, hard.every((q) => q.difficulty === 3)]).toEqual([socialSkills(5).length, true]);
  });
});
