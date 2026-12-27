/** Smoke：數學題產生器。答案由這裡另寫的解法從題幹重算，不使用出題程式的數字 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { questionSchema, type Question } from '../src/content/schema.ts';
import { mathBatch, mathById, mathQuestion, mathSkills } from '../src/engine/mathgen.ts';
import { faults, read as see } from './figure-reader.ts';
import { badSums as sumsOf, JUDGE, wrongs as judge } from './mathgen-judge.ts';

const SEEDS = 300;
const LIMIT: Record<number, number> = { 3: 60, 4: 95, 5: 100, 6: 105, 7: 120 };
const spread = (i: number): number => (i * 3331 + 17) % 1_000_000;

// ── 讀題 ─────────────────────────────────

const NUM = String.raw`\d+又\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?`;
const value = (s: string): number => {
  const mixed = /^(\d+)又(\d+)\/(\d+)$/.exec(s), f = /^(\d+)\/(\d+)$/.exec(s);
  return mixed ? Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]) : f ? Number(f[1]) / Number(f[2]) : Number(s);
};
const numbers = (s: string): number[] => [...s.matchAll(new RegExp(NUM, 'g'))].map((m) => value(m[0]));
/** 找出所有「大單位＋小單位」的量，換成小單位 */
const amounts = (s: string, big: string, small: string, rate: number): number[] =>
  [...s.matchAll(new RegExp(`(\\d+) ${big}(?: (\\d+) ${small})?|(\\d+) ${small}`, 'g'))].map((m) => (m[1] ? Number(m[1]) * rate + Number(m[2] ?? 0) : Number(m[3])));
const clocks = (s: string): number[] => [...s.matchAll(/(上午|中午|下午) (\d+) 時(?!間)(?: (\d+) 分(?!鐘))?/g)].map((m) => ((Number(m[2]) % 12) + (m[1] === '上午' ? 0 : 12)) * 60 + Number(m[3] ?? 0));
const spans = (s: string): number[] => amounts(s, '小時', '分鐘', 60);
const mm = (s: string) => amounts(s, '公分', '毫米', 10), ml = (s: string) => amounts(s, '公升', '毫升', 1000), gram = (s: string) => amounts(s, '公斤', '公克', 1000), secs = (s: string) => amounts(s, '分', '秒', 60);
const UNITS: Record<string, (s: string) => number[]> = { '3/length': mm, '3/liquid': ml, '3/weight': gram };
/** 選項代表的數 */
const read = (key: string, choice: string): number => {
  if (/ 時/.test(choice)) return clocks(choice)[0]!;
  if (key.endsWith('/time')) return (/秒|分$/.test(choice) ? secs(choice)[0]! : /小時|分鐘/.test(choice) ? spans(choice)[0]! : NaN);
  return UNITS[key]?.(choice)[0] ?? numbers(choice)[0] ?? NaN;
};

// ── 另一套解法：題幹的樣子 → 答案 ───────────────

type Solve = (n: number[], p: string) => number | string | (number | string)[];
const g = (a: number, b: number): number => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return x; };
const l = (a: number, b: number): number => { let x = a; while (x % b) x += a; return x; };
const count = (lo: number, hi: number, ok: (x: number) => boolean): number => { let c = 0; for (let x = lo; x <= hi; x++) if (ok(x)) c++; return c; };
const total = (list: number[]): number => list.reduce((a, b) => a + b, 0);
const near = (x: number, step: number): number => { let best = 0; for (let k = 0; k <= x + step; k += step) if (Math.abs(k - x) < Math.abs(best - x)) best = k; return best; };
const names = (p: string, re: RegExp): string[] => [...p.matchAll(re)].map((m) => m[1]!);
const least = (v: number[]) => v.indexOf(Math.min(...v)), most = (v: number[]) => v.indexOf(Math.max(...v));
const r4 = (x: number): number => Math.round(x * 10000) / 10000;
/** 「誰多、多多少」：答案要同時有名字和數量 */
const who = (a: string, b: string, x: number, y: number): (string | number)[] => [x > y ? a : b, Math.abs(x - y)];
const SEASON = '日一二三四五六';
const spot = (p: string, re: RegExp, v: number[], max: RegExp): string => names(p, re)[max.test(p) ? most(v) : least(v)]!;

/** 直式逐位算，不進位也不退位 */
const column = (a: number, b: number, f: (x: number, y: number) => number): number => {
  const [x, y] = [a, b].map((n) => [...String(n).padStart(4, '0')].map(Number)) as [number[], number[]];
  return Number(x.map((d, i) => f(d, y[i]!)).join(''));
};
const nought = (n: number): number => Number([...String(n)].filter((c) => c !== '0').join(''));
/** 同一個量用哪個單位寫才會是這個數 */
const relabel = (p: string, size: Record<string, number>): string => {
  const names = Object.keys(size).sort((a, b) => b.length - a.length).join('|'), m = new RegExp(`([\\d.]+) (${names})(?![升尺]).*寫 (\\d+)|([\\d.]+) (${names})，.*刻著 ([\\d.]+)`).exec(p)!;
  const [n, from, y] = m[1] ? [m[1], m[2]!, m[3]] : [m[4], m[5]!, m[6]], hit = Object.keys(size).filter((u) => same((Number(n) * size[from]!) / size[u]!, Number(y)));
  expect([p, hit.length]).toEqual([p, 1]);
  return hit[0]!;
};

const GRADE3: Record<string, [RegExp, Solve][]> = {
  lost: [
    [/「進位」.*會算成/, (n) => column(n.at(-2)!, n.at(-1)!, (x, y) => (x + y) % 10)],
    [/「進位」.*少多少/, (n) => { const [a, b] = n.slice(-2) as [number, number]; return a + b - column(a, b, (x, y) => (x + y) % 10); }],
    [/「退位」/, ([a, b]) => column(a!, b!, (x, y) => Math.abs(x - y))],
    [/會變成多少/, (n) => nought(n[1]!)],
    [/只剩/, ([, a, b, lo, hi]) => { const hit: number[] = []; for (let v = 1000; v < 10000; v++) if (nought(v) === a! * 10 + b! && v > lo! && v < hi!) hit.push(v); expect(hit).toHaveLength(1); return hit[0]!; }],
    [/「單位」/, (_, p) => (/重/.test(p) ? relabel(p, { 公斤: 1000, 公克: 1 }) : /羊奶/.test(p) ? relabel(p, { 公升: 1000, 毫升: 1 }) : /長/.test(p) ? relabel(p, { 公尺: 1000, 公分: 10, 毫米: 1 }) : relabel(p, { 天: 86400, 小時: 3600, 分鐘: 60, 秒: 1 }))],
    [/「餘數」/, ([a, k]) => a! % k!],
    [/價牌/, ([, p, , k]) => (p! - nought(p!)) * k!],
  ],
  add: [
    [/^\d+ \+ |合起來是多少|^比 .* 多 |送進|一共用了幾塊|一共走了幾步/, ([a, b]) => a! + b!],
    [/今年醃了/, ([a, b]) => a! + b!],
    [/磨坊原來有幾袋/, ([a, b, c]) => a! + b! + c!],
    [/兩個倉庫一共/, ([a, b]) => a! + a! + b!],
    [/最可能錯在哪裡/, ([a, b, x]) => ({ 10: '個位滿 10，忘了進到十位', 100: '十位滿 10，忘了進到百位', 1000: '百位滿 10，忘了進到千位' })[a! + b! - x!]!],
  ],
  sub: [
    [/看成/, ([a, , x]) => x! - a! - a!],
    [/又送進/, ([a, b, c]) => a! - b! + c!],
    [/^城牆/, ([t, a, b]) => t! - a! - b!],
    [/−|少|相差|還剩|還要走|多收|還差/, ([a, b]) => a! - b!],
  ],
  mul: [
    [/哪一艘/, ([a, k, b, m]) => who('藍船', '紅船', a! * k!, b! * m!)],
    [/看成/, ([k, , x]) => (x! - k!) * k!],
    [/鐵釘/, ([a, b, c]) => a! * b! * c!],
    [/×|合起來|倍|公斤|漁船|步|元/, ([a, b]) => a! * b!],
  ],
  div: [
    [/看成/, ([k, , x]) => x! / k! / k!],
    [/哪一攤/, ([k, a, m, b]) => who('甲攤', '乙攤', b! / m!, a! / k!)],
    [/先留下/, ([a, b, k]) => (a! - b!) / k!],
    [/磨坊|買/, ([k, a]) => a! / k!],
    [/÷|平分|有幾個|幾盒/, ([a, k]) => a! / k!],
  ],
  rem: [
    [/改成除以/, ([k, q, x, m]) => (k! * q! + x!) % m!],
    [/商和餘數/, ([a, k]) => `商 ${Math.floor(a! / k!)}，餘數 ${a! % k!}`],
    [/最多裝滿幾籃/, ([a, k]) => `${Math.floor(a! / k!)} 籃，剩 ${a! % k!} 顆`],
    [/過河/, ([a, k]) => Math.ceil(a! / k!)],
    [/最多能做成/, ([a, k]) => Math.floor(a! / k!)],
    [/最後剩下/, ([a, k]) => a! % k!],
    [/排隊進城/, ([a, k, t]) => Math.ceil(a! / k!) * t!],
    [/再補幾顆/, ([a, k]) => { let x = 0; while ((a! + x) % k!) x++; return x; }],
  ],
  two: [
    [/吃掉/, ([k, a, b]) => k! * a! - b!],
    [/李子/, ([a, b, k]) => (a! + b!) / k!],
    [/羊皮/, ([a, k, c]) => a! * k! + c!],
    [/木匠/, ([a, k, m]) => a! - k! * m!],
    [/木柴/, ([a, k, m]) => (a! * k!) / m!],
    [/倍/, ([a, k]) => a! + a! * k!],
    [/陶碗/, ([k, pay, back]) => (pay! - back!) / k!],
    [/斗篷/, ([a, b, k, need]) => { const d = a! + b! * k! - need!; return d > 0 ? `夠，還剩 ${d} 元` : `不夠，還差 ${-d} 元`; }],
  ],
  length: [
    [/等於幾毫米|是幾公分幾毫米/, (_, p) => mm(p)[0]!],
    [/剪掉/, (_, p) => mm(p)[0]! - mm(p)[1]!],
    [/接成一根/, (_, p) => mm(p)[0]! + mm(p)[1]!],
    [/疊起來/, ([a, k]) => a! * k!],
    [/斷了/, (_, p) => mm(p)[1]! - mm(p)[0]!],
    [/木片/, ([a, m]) => (a! * 10) / m!],
    [/哪個/, (_, p) => spot(p, /(.燭) /g, mm(p), /最長/)],
  ],
  liquid: [
    [/等於幾毫升|是幾公升幾毫升/, (_, p) => ml(p)[0]!],
    [/倒出/, (_, p) => ml(p)[0]! - ml(p)[1]!],
    [/傍晚/, (_, p) => ml(p)[0]! + ml(p)[1]!],
    [/盛滿/, ([a, k]) => a! * k!],
    [/蜂蜜/, (_, p) => ml(p)[0]! - ml(p)[1]! * Number(/用了 (\d+) 天/.exec(p)![1])],
    [/水袋/, ([k, x, v]) => k! * v! + x!],
    [/水量/, (_, p) => spot(p, /(木桶|陶壺|皮袋|銅鍋)/g, ml(p), /最多/)],
  ],
  weight: [
    [/等於幾公克|是幾公斤幾公克/, (_, p) => gram(p)[0]!],
    [/還剩多重/, (_, p) => gram(p)[0]! - gram(p)[1]!],
    [/洋蔥/, (_, p) => gram(p)[0]! + gram(p)[1]!],
    [/條一共有多重/, ([a, k]) => a! * k!],
    [/梨/, (n, p) => (gram(p)[0]! - gram(p)[1]!) / n[0]!],
    [/麵包師/, ([a, v, k]) => { const d = a! * 1000 - v! * k!; return d > 0 ? `夠，還剩 ${d} 公克` : `不夠，還差 ${-d} 公克`; }],
    [/秤重/, (_, p) => spot(p, /(乳酪|火腿|南瓜|鐵鎚)/g, gram(p), /最重/)],
  ],
  time: [
    [/是幾秒/, ([a, b]) => a! * 60 + b!],
    [/是幾分鐘/, ([a, b]) => a! * 60 + b!],
    [/是幾小時/, ([a, b]) => (a! * 24 + b!) * 60],
    [/從磨坊出發/, (_, p) => clocks(p)[0]! + spans(p)[0]!],
    [/放進窯裡|離開海港/, (_, p) => clocks(p)[1]! - clocks(p)[0]!],
    [/到達山頂/, (_, p) => clocks(p)[0]! - spans(p)[0]!],
    [/旅店的鐘/, (_, p) => clocks(p)[0]! - Number(/快了 (\d+)/.exec(p)![1]) + Number(/再過 (\d+)/.exec(p)![1])],
    [/繞湖跑一圈，/, ([a, b, c], p) => { const [x, y] = names(p, /，(..)用了/g); return who(x!, y!, c!, a! * 60 + b!); }],
  ],
  part: [
    [/平分成/, ([, n], p) => Number(/拿走 (\d+)/.exec(p)![1]) / Number(/平分成 (\d+)/.exec(p)![1]) + 0 * n!],
    [/合起來/, ([n, u]) => n! * u!],
    [/其中一種/, (n, p) => (/最大/.test(p) ? Math.max(...n) : Math.min(...n))],
    [/拿了/, ([a, f]) => a! * f!],
    [/一樣大的水桶/, ([a, b], p) => { const [x, y] = names(p, /，(..)裝了/g); return who(x!, y!, a!, b!); }],
    [/誰吃得/, (n, p) => spot(p, /，(..)吃/g, n, /最多/)],
    [/整籃/, ([f, k]) => k! / f!],
    [/一箱/, ([a, f]) => a! - a! * f!],
    [/誰剩下/, (n, p) => spot(p, /，(..)用掉/g, n.map((x) => 1 - x), /最長/)],
  ],
  fracadd: [
    [/^1 −|剛好是 1/, (n, p) => 1 - (p.startsWith('1 ') ? n[1]! : n[0]!)],
    [/還剩幾塊/, ([a, b]) => 1 - a! - b!],
    [/再用掉/, ([a, b, c]) => a! + b! - c!],
    [/灑掉/, ([a, b, c]) => a! + b! + c!],
    [/昨天鋪好/, ([a, b]) => b! - a!],
    [/\+|合起來|^比 \S+ 多|一共/, ([a, b]) => a! + b!],
    [/−|多多少|^比 \S+ 少|還剩/, ([a, b]) => a! - b!],
  ],
  decimal: [
    [/個 0\.1|每小段/, (n, p) => Number(/(\d+) 個(?: 0\.1|這樣)/.exec(p)![1]) * 0.1 + 0 * n[0]!],
    [/用公分表示/, ([a, b]) => a! + b! / 10],
    [/緞帶/, ([a, b]) => a! + (a! - b!)],
    [/上午賣出/, ([a, b, c]) => a! - b! - c!],
    [/看成/, ([b, , x]) => x! - 2 * b!],
    [/長高/, ([a, b]) => b! - a!],
    [/−|短了/, ([a, b]) => a! - b!],
    [/\+|一共/, ([a, b]) => a! + b!],
  ],
  pattern: [
    [/填填看：\S+、□、/, ([, b, d]) => (b! + d!) / 2],
    [/填填看/, ([a, b, c, d]) => { const x = b! - a!, y = c! - b!, z = d! - c!; expect(z - y).toBe(y - x); return d! + z + (z - y); }],
    [/旗子/, ([n], p) => `${[.../「(.+)」/.exec(p)![1]!][(n! - 1) % 4]}色`],
    [/守夜/, ([n], p) => p.split('五人')[0]!.split('、')[(n! - 1) % 5]!],
    [/星期/, ([n], p) => { let d = SEASON.indexOf(/星期(.)/.exec(p)![1]!); for (let i = 0; i < n!; i++) d = (d + 1) % 7; return `星期${SEASON[d]}`; }],
    [/珠子/, ([n], p) => { const s = [.../「(.+)」/.exec(p)![1]!], c = /。(.)色的珠子/.exec(p)![1]!; return count(0, n! - 1, (i) => s[i % 4] === c); }],
    [/第 1 排/, ([, a, d, n]) => { let x = a!; for (let i = 1; i < n!; i++) x += d!; return x; }],
  ],
  area: [
    [/半格，面積/, ([, a, b]) => a! + b! / 2],
    [/沒有空隙/, ([, a, b]) => a! * b!],
    [/再剪掉/, ([, a, b, k]) => a! * b! - k!],
    [/上面/, ([, a, b, c, d]) => a! * b! + c! * d!],
    [/誰的大/, ([, a, b, c, d], p) => { const [x, y] = names(p, /[。；](..)的/g); return who(x!, y!, a! + b! / 2, c! + d! / 2); }],
    [/重疊/, ([a, b, o]) => a! + b! - o!],
    [/半格有幾個/, ([, s, w]) => (s! - w!) * 2],
    [/瓷片/, ([k, c, n]) => (c! * n!) / k!],
  ],
  circle: [
    [/直徑是幾公分|繩子/, ([a]) => a! * 2],
    [/^一個圓形的.*半徑是幾公分/, ([a]) => a! / 2],
    [/木桶/, ([k, a]) => k! * a! * 2],
    [/正方形盒子/, ([a]) => a! / 2],
    [/排成一直排，剛好放進/, ([k, a]) => a! / k! / 2],
    [/圓心/, ([a, b]) => (a! + b!) / 2],
    [/大圓盤/, ([a]) => a! / 2],
  ],
  money: [
    [/^一(頂|雙|盞|把|條).*找回/, ([p, pay]) => pay! - p!],
    [/兩樣都買/, ([a, b]) => a! + b!],
    [/^一個.*找回/, ([p, k, pay]) => pay! - p! * k!],
    [/老闆找對/, ([p, k, pay, back]) => { const d = back! - (pay! - p! * k!); return `${d > 0 ? '多' : '少'}找了 ${Math.abs(d)} 元`; }],
    [/原來付了/, ([k, p, x]) => k! * p! + x!],
    [/買了/, ([a, b, pay]) => pay! - a! - b!],
    [/羽毛筆/, ([k, t]) => `${Math.floor(t! / k!)} 枝，剩 ${t! % k!} 元`],
    [/甜瓜/, ([p, k, b]) => who('單買', '買整籃', b!, p! * k!)],
  ],
  estimate: [
    [/哪一個整百/, ([a]) => near(a!, 100)],
    [/哪一個整千/, ([a]) => near(a!, 1000)],
    [/又送進/, ([a, b]) => near(a!, 100) + near(b!, 100)],
    [/魚乾/, ([a, b]) => near(a!, 100) - near(b!, 100)],
    [/整十，/, ([p, k]) => near(p!, 10) * k!],
    [/兩村/, ([a, b]) => { const d = near(a!, 100) + near(b!, 100) - a! - b!; return `${d > 0 ? '多' : '少'} ${Math.abs(d)} 塊`; }],
    [/草帽/, ([pay, k, p]) => { const t = near(p!, 10) * k!; return `${pay! > t ? '夠' : '不夠'}，大約要 ${t} 元`; }],
    [/三樣/, (n) => total(n.map((x) => near(x, 100)))],
  ],
};

const between2 = (p: string, re: RegExp): [string, string] => { const [x, y] = names(p, re); return [x!, y!]; };
const DAY = ['第一天', '第二天', '第三天', '第四天', '第五天'];
const factorCount = (n: number, ok: (x: number) => boolean = () => true): number => count(1, n, (x) => n % x === 0 && ok(x));

const GRADE5: Record<string, [RegExp, Solve][]> = {
  lost: [
    [/變成 .*會算成多少/, (_, p) => calc(/變成 (.*?)，/.exec(p)![1]!)],
    [/幾倍/, ([a, b, x, y]) => (x! * y!) / (a! * b!)],
    [/原來的積/, (n) => n.at(-2)! * n.at(-1)!],
    [/多多少/, (_, p) => { const [, a, b] = /。(.*?) 變成 (.*?)，/.exec(p)!; return calc(b!) - calc(a!); }],
    [/「單位」/, (_, p) => (/石材/.test(p) ? relabel(p, { 公噸: 1000, 公斤: 1, 公克: 0.001 }) : relabel(p, { 平方公里: 1_000_000, 公頃: 10_000, 公畝: 100, 平方公尺: 1 }))],
    [/「通分」/, (_, p) => { const [a, b, c, d] = [...p.matchAll(/(\d+)\/(\d+)/g)].flatMap((m) => [Number(m[1]), Number(m[2])]) as [number, number, number, number]; return a / b + c / d - (a + c) / (b + d); }],
    [/麥子/, ([v, a, k]) => a! * k! - v! * k!],
    [/括號原來在哪裡/, (n) => `算式:${n.at(-1)}`],
  ],
  factor: [
    [/哪一個數是/, ([n]) => `因數:${n}`],
    [/因數一共/, ([n]) => factorCount(n!)],
    [/的倍數一共有/, ([a, m, k]) => count(a!, m!, (x) => x % k! === 0)],
    [/排法/, ([n]) => factorCount(n!, (x) => x * x <= n!)],
    [/再做幾根/, ([k, n]) => { let x = 0; while ((n! + x) % k!) x++; return x; }],
    [/進港/, ([k, n, f]) => count(1, n!, (d) => d >= f! && (d - f!) % k! === 0)],
    [/藏寶箱/, ([lo, hi, k, five]) => { const hit: number[] = []; for (let x = lo! + 1; x < hi!; x++) if (x % k! === 0 && x % five! === 0) hit.push(x); expect(hit).toHaveLength(1); return hit[0]!; }],
    [/裝袋/, ([n, lo, bags]) => factorCount(n!, (x) => x > lo! && n! / x >= bags!)],
    [/最接近/, ([k, t]) => near(t!, k!)],
  ],
  gcd: [
    [/最大公因數/, ([a, b]) => g(a!, b!)],
    [/公因數一共/, ([a, b]) => factorCount(a!, (x) => b! % x === 0)],
    [/每段長幾公分|禮籃|石板的邊長/, ([a, b]) => g(a!, b!)],
    [/鋸成幾段/, ([a, b]) => (a! + b!) / g(a!, b!)],
    [/孩子最多/, ([a, b, x, y]) => { let best = 0; for (let k = Math.max(x!, y!) + 1; k <= a!; k++) if (a! % k === x && b! % k === y) best = k; return best; }],
    [/裁成幾張/, ([a, b]) => (a! * b!) / g(a!, b!) ** 2],
  ],
  lcm: [
    [/最小公倍數/, ([a, b]) => l(a!, b!)],
    [/同時是/, ([a, m, x, y]) => count(a!, m!, (v) => v % x! === 0 && v % y! === 0)],
    [/燈塔|正方形|市集/, ([a, b]) => l(a!, b!)],
    [/敲響/, ([a, b], p) => clocks(p)[0]! + l(a!, b!)],
    [/雞蛋/, ([a, x, b]) => { let v = x! + 1; while (v % a! !== x || v % b! !== x) v++; return v; }],
    [/士兵/, ([lo, hi, a, b]) => { const hit: number[] = []; for (let v = lo!; v <= hi!; v++) if (v % a! === 0 && v % b! === 0) hit.push(v); expect(hit).toHaveLength(1); return hit[0]!; }],
  ],
  fracadd: [
    [/還沒犁/, ([a, b]) => 1 - a! - b!],
    [/看成/, ([a, , x]) => x! - 2 * a!],
    [/綁船/, ([a, b, c]) => a! - b! - c!],
    [/\+|的和|一共走/, ([a, b]) => a! + b!],
    [/−|多多少|還剩|多運/, ([a, b]) => a! - b!],
  ],
  fracint: [
    [/一本手抄書/, ([f, a]) => a! / f!],
    [/平分給/, ([a, f, k]) => (a! - a! * f!) / k!],
    [/兩棵樹/, ([a, x, y], p) => who(...between2(p, /，(..)摘了/g), a! * x!, a! * y!)],
    [/×|倍|合起來|是多少|公升|公尺|幾條/, ([a, b]) => a! * b!],
  ],
  fracmul: [
    [/蜂蜜/, ([a, b]) => (1 - a!) * b!],
    [/還沒修/, ([a, b]) => (1 - a!) * (1 - b!)],
    [/母羊/, ([a, b, c]) => a! * b! * c!],
    [/×|的|分別/, ([a, b]) => a! * b!],
  ],
  decmul: [
    [/羊毛布/, ([p, a, b]) => p! * a! * b!],
    [/看成/, ([k, , x]) => (x! - k!) * k!],
    [/再多/, ([a, k, b]) => a! * k! + b!],
    [/×|倍|公斤|面積/, ([a, b]) => a! * b!],
  ],
  decdiv: [
    [/南瓜/, ([k, a, m]) => (a! / k!) * m!],
    [/空籃/, ([k, a, b]) => (a! - b!) / k!],
    [/棵樹/, ([a, k]) => a! / (k! - 1)],
    [/塊一樣的/, ([k, a]) => a! / k!],
    [/÷|平分|剪成/, ([a, k]) => a! / k!],
  ],
  percent: [
    [/剩下的/, ([a, p, q]) => (a! * (1 - p! / 100) * q!) / 100],
    [/射箭/, ([a, x, b, y], p) => { const [m, n] = between2(p, /，(..)射/g); return x! / a! > y! / b! ? `${m}，${r4((x! / a!) * 100)}%` : `${n}，${r4((y! / b!) * 100)}%`; }],
    [/驛道/, ([p, x]) => (x! * 100) / p!],
    [/黑羊/, ([a, x]) => (x! / a!) * 100],
    [/沒抄/, ([a, p]) => a! - (a! * p!) / 100],
    [/的 \d+% 是多少|麵粉/, ([a, p]) => (a! * p!) / 100],
    [/百分/, ([a]) => a! * 100],
  ],
  discount: [
    [/付了/, ([z, x]) => (x! * 10) / z!],
    [/東市/, ([a, z, off]) => who('東市', '西市', a! - off!, (a! * z!) / 10)],
    [/又照/, ([a, y, z]) => (a! * y! * z!) / 100],
    [/買 \d+ 個/, ([a, z, k]) => (a! * z! * k!) / 10],
    [/便宜幾元/, ([a, z]) => a! - a! * (z! < 10 ? z! / 10 : z! / 100)],
    [/成本/, ([a, c]) => a! + (a! * c!) / 10],
    [/要賣幾元/, ([a, z]) => a! * (z! < 10 ? z! / 10 : z! / 100)],
  ],
  average: [
    [/四個數/, (n) => total(n) / 4],
    [/總和/, ([k, a]) => a! / k!],
    [/三天捕到/, (n) => total(n) / 3],
    [/休息/, ([k, a]) => a! / k!],
    [/挑夫/, ([k, a]) => a! * k!],
    [/第四天/, ([m, a, b, c]) => m! * 4 - a! - b! - c!],
    [/甲隊/, ([a, p, b, q]) => (a! * p! + b! * q!) / (a! + b!)],
    [/再加上一籃/, ([k, m, x]) => x! * (k! + 1) - k! * m!],
  ],
  area: [
    [/^平行四邊形/, ([a, b]) => a! * b!],
    [/^三角形的底/, ([a, b]) => (a! * b!) / 2],
    [/^梯形的上底/, ([a, b, h]) => ((a! + b!) / 2) * h!],
    [/另外一邊/, ([a, , h]) => (a! / 2) * h!],
    [/蕪菁/, ([a, b, h, k]) => ((a! + b!) / 2) * h! * k!],
    [/小旗/, ([n, a, h]) => (a! / 2) * h! * n!],
    [/三角形的旗子/, ([s, b]) => s! / (b! / 2)],
    [/剪掉一個/, ([a, b, c, d]) => a! * b! - (c! / 2) * d!],
    [/梯形木板/, ([s, a, b]) => s! / ((a! + b!) / 2)],
    [/一樣大/, ([, h]) => h! * 2],
  ],
  volume: [
    [/^長方體的長|地窖/, ([a, b, c]) => a! * b! * c!],
    [/一個正方體/, ([a]) => a! ** 3],
    [/一塊磚/, ([a, b, c, n]) => a! * b! * c! * n!],
    [/塗/, ([a, b, c]) => 2 * a! * b! + 2 * b! * c! + 2 * a! * c!],
    [/石材/, ([v, a, b]) => v! / a! / b!],
    [/切掉/, ([a, b, c, e]) => a! * b! * c! - e! * e! * e!],
    [/蠟塊/, ([a, b, c, e]) => (a! / e!) * (b! / e!) * (c! / e!)],
  ],
  capacity: [
    [/裝滿水是幾公升/, ([a, b, c]) => (a! * b! * c!) / 1000],
    [/^[\d.]+ 公升/, ([a]) => a! * 1000],
    [/^\d+ 立方公分/, ([a]) => a! / 1000],
    [/^木槽/, ([a, b, , d]) => a! * b! * d!],
    [/石頭的體積/, ([a, b, x, y]) => a! * b! * (y! - x!)],
    [/水桶倒水/, ([a, b, c, k]) => (a! * b! * c!) / 1000 / k!],
    [/無蓋/, ([a, b, c, t]) => (a! - 2 * t!) * (b! - 2 * t!) * (c! - t!)],
    [/空水槽/, ([a, b, v]) => (v! * 1000) / (a! * b!)],
    [/水會怎麼樣/, ([a, b, c, d, x]) => { const over = a! * b! * d! + x! - a! * b! * c!; return over > 0 ? `溢出 ${over} 立方公分` : `不會溢出，還差 ${-over} 立方公分才滿`; }],
  ],
  time: [
    [/×/, (n, p) => spans(p)[0]! * n.at(-1)!],
    [/÷/, (n, p) => spans(p)[0]! / n.at(-1)!],
    [/鐵匠/, ([a, k]) => a! * k!],
    [/羊皮書/, ([k], p) => spans(p)[0]! / k!],
    [/繞湖/, ([a, b, k]) => (a! * 60 + b!) * k!],
    [/麵包師/, (_, p) => clocks(p)[0]! + spans(p)[0]! * Number(/烤完 (\d+)/.exec(p)![1])],
    [/石匠/, (_, p) => (spans(p)[0]! / Number(/鑿好 (\d+)/.exec(p)![1])) * Number(/這樣鑿 (\d+)/.exec(p)![1])],
    [/漁網/, (_, p) => { const [a, b] = spans(p), [k, m] = [...p.matchAll(/補好 (\d+)/g)].map((x) => Number(x[1])); return who(...between2(p, /(?:^|，)(..)用 /g), b! / m!, a! / k!); }],
  ],
  units: [
    [/等於幾/, ([a], p) => { const size: Record<string, number> = { 平方公里: 1_000_000, 公頃: 10_000, 公畝: 100, 平方公尺: 1, 公噸: 1000, 公斤: 1 }, [, from, to] = /[\d.]+ (平方公里|公頃|公畝|平方公尺|公噸|公斤).*幾(.+)？/.exec(p)!; return (a! * size[from!]!) / size[to!]!; }],
    [/面積是幾公頃/, ([a, b]) => ((a! / 100) * b!) / 100],
    [/商船裝了/, ([a, k]) => (a! * k!) / 1000],
    [/兩塊田/, ([a, b]) => a! * 100 + b!],
    [/牛車/, ([t, c]) => { let left = Math.round(t! * 1000), trips = 0; while (left > 0) { left -= c!; trips++; } return trips; }],
    [/每公畝/, ([a, b, k]) => (a! / 10) * (b! / 10) * k!],
    [/四個村子/, (_, p) => { const v = [...p.matchAll(/(.村) ([\d.]+) (公頃|公畝|平方公尺)/g)].map((m) => Number(m[2]) * { 公頃: 100, 公畝: 1, 平方公尺: 0.01 }[m[3] as '公頃']); return spot(p, /(.村) /g, v, /最大/); }],
  ],
  expr: [
    [/^\d+ [+−×÷]/, (n, p) => (p.includes('下面') ? `算式:${n[0]! * n[1]!}` : calc(p.split('=')[0]!))],
    [/哪一個算式可以/, ([pay, k, a, c]) => `算式:${pay! - k! * a! - c!}`],
    [/磨坊/, ([a, b, k, m]) => ((a! + b!) * k!) / m!],
    [/糧倉/, ([a, b, k, c]) => a! - b! * k! + c!],
    [/牛車/, ([k, a, b, c]) => k! * a! + c! - k! * b!],
    [/得到/, ([a, b, c, x]) => x! - (a! - b! * c!)],
  ],
  chart: [
    [/最少的一天/, (n) => Math.max(...n) - Math.min(...n)],
    [/怎麼變化/, (n, p) => { const i = DAY.indexOf(/到(第.天)/.exec(p)![1]!), d = n[i]! - n[i - 1]!; return [d > 0 ? '上升' : '下降', Math.abs(d)]; }],
    [/最陡/, (n, p) => { const d = [1, 2, 3, 4].map((i) => n[i]! - n[i - 1]!), i = /上升/.test(p) ? most(d) : least(d); return `${DAY[i]}到${DAY[i + 1]}`; }],
    [/平均一天/, (n) => total(n) / 5],
    [/超過/, (n) => n.slice(0, 5).filter((x) => x > n[5]!).length],
    [/弄髒/, (n) => n[4]! * 5 - total(n.slice(0, 4))],
    [/相差最多/, (n) => DAY[most([0, 1, 2, 3].map((i) => Math.abs(n[i]! - n[i + 4]!)))]!],
    [/每一段加起來/, (n) => total([1, 2, 3, 4].map((i) => Math.max(0, n[i]! - n[i - 1]!)))],
  ],
  ratio: [
    [/準備了|佔全村/, ([a, b]) => b! / a!],
    [/紅旗/, ([a, b]) => a! / (a! + b!)],
    [/豆子/, ([a, p]) => a! * (1 - p!)],
    [/請假/, ([a, b]) => (a! - b!) / a!],
    [/甲袋/, ([a, x, b, y]) => who('甲袋', '乙袋', x! / a!, y! / b!)],
    [/陶碗/, ([p, x]) => x! / (1 - p!)],
    [/兩次合起來/, ([a, p, b, q]) => (a! * p! + b! * q!) / (a! + b!)],
  ],
};

/** 四則運算（先乘除後加減，有括號），另寫一份來驗算解析裡的每個算式 */
function calc(text: string): number {
  const t = text.match(new RegExp(`${NUM}|[+−×÷()]`, 'g')) ?? [];
  let i = 0;
  const atom = (): number => { if (t[i] === '(') { i++; const v = sum(); i++; return v; } return value(t[i++] ?? 'x'); };
  const term = (): number => { let v = atom(); while (t[i] === '×' || t[i] === '÷') v = t[i++] === '×' ? v * atom() : v / atom(); return v; };
  const sum = (): number => { let v = term(); while (t[i] === '+' || t[i] === '−') v = t[i++] === '+' ? v + term() : v - term(); return v; };
  return sum();
}
const same = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;

/** 解析裡寫錯的算式 */
function badSums(text: string): string[] {
  const flat = text.replace(/（[^（）]*[\u4e00-\u9fff][^（）]*）/g, ''), chain = new RegExp(`(?<![×÷+−] |\\d|\\.)(?:[(]*(?:${NUM})[)]*)(?: [+−×÷] [(]*(?:${NUM})[)]*)*(?: = [(]*(?:${NUM})[)]*(?: [+−×÷] [(]*(?:${NUM})[)]*)*(?: 餘 \\d+)?)+`, 'g');
  return [...flat.matchAll(chain)].map((m) => m[0]).filter((c) => {
    const [first, ...rest] = c.split(' = ');
    return rest.some((r) => { const [q, x] = r.split(' 餘 '); if (x === undefined) return !same(calc(first!), calc(r)); const [a, b] = numbers(first!); return Number(q) * b! + Number(x) !== a || Number(x) >= b!; });
  });
}

/** 找出和獨立解法不一致的地方 */
function wrongs(grade: number, skill: string, q: Question): string[] {
  const rules = (grade === 3 ? GRADE3 : GRADE5)[skill] ?? [], rule = rules.find(([re]) => re.test(q.prompt));
  if (!rule) return [`沒有解法：${q.prompt}`];
  const want = rule[1](numbers(q.prompt), q.prompt), key = `${grade}/${skill}`;
  const fits = (c: string): boolean => {
    if (Array.isArray(want)) return want.every((w) => (typeof w === 'string' ? c.startsWith(w) : same(numbers(c)[0] ?? NaN, w)));
    if (typeof want === 'number') return same(read(key, c), want);
    if (want.startsWith('因數:')) return Number(want.slice(3)) % Number(c) === 0;
    return want.startsWith('算式:') ? same(calc(c), Number(want.slice(3))) : c === want;
  };
  const right = q.choices!.map((c, i) => (fits(c) ? i : -1)).filter((i) => i >= 0);
  return right.length === 1 && right[0] === q.answer ? [] : [`${q.prompt} ${q.choices!.join('|')} 標準答案 ${q.choices![q.answer as number]}，重算 ${want}`];
}

// ── 測試 ─────────────────────────────────

const units = (JSON.parse(readFileSync('data/curriculum.json', 'utf-8')) as { subjects: { id: string; units: { id: string; grades: number[] }[] }[] }).subjects.find((s) => s.id === 'math')!.units;
const codes = (JSON.parse(readFileSync('data/curriculum-map.json', 'utf-8')) as { subject: string; grade: number; code: string }[]).filter((e) => e.subject === '數學');
const idPattern = new RegExp((JSON.parse(readFileSync('data/question-schema.json', 'utf-8')) as { $defs: { question: { properties: { id: { pattern: string } } } } }).$defs.question.properties.id.pattern);

for (const grade of [3, 4, 5, 6, 7]) {
  const own = grade === 3 ? GRADE3 : grade === 5 ? GRADE5 : JUDGE[grade]!, check = grade in JUDGE ? judge : wrongs, sums = grade in JUDGE ? sumsOf : badSums;
  describe(`smoke：${grade} 年級數學出題`, () => {
    test('技能夠多，單元與代碼都在課綱裡', () => {
      const skills = mathSkills(grade);
      expect(skills.length).toBeGreaterThanOrEqual(grade === 3 ? 14 : 16);
      expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length);
      for (const s of skills) {
        expect([s.id, s.difficulties]).toEqual([s.id, [1, 2, 3]]);
        expect([s.id, units.some((u) => u.id === s.unitId && u.grades.includes(grade))]).toEqual([s.id, true]);
        for (const c of s.codes) expect([s.id, c, codes.some((e) => e.code === c && e.grade === grade)]).toEqual([s.id, c, true]);
      }
    });

    for (const s of mathSkills(grade)) for (const d of s.difficulties) {
      test(`${s.name} 難度 ${d}：答案重算相符，選項合理`, () => {
        const bad: string[] = [], prompts = new Set<string>(), where = [0, 0, 0, 0];
        for (let i = 0; i < SEEDS; i++) {
          const q = mathQuestion(grade, s.id, d, spread(i)), all = [q.prompt, ...q.choices!, q.explanation].join('\n');
          prompts.add(q.prompt + (q.figure ?? '')); where[q.answer as number]!++;
          bad.push(...check(grade, s.id, q), ...(q.figure ? faults(see(q.figure)) : []), ...sums(q.explanation).map((c) => `解析算錯：${c}（${q.prompt}）`));
          if (new Set(q.choices).size !== 4) bad.push(`選項重複：${q.choices!.join('|')}`);
          if (/NaN|undefined|null|Infinity|[-]\d|e[+-]\d|\.(?!0+[1-9]\d(?!\d))\d{5}/.test(all) || (grade < 7 && /−\d/.test(all))) bad.push(`數字不合理：${all}`);
          if (grade < 7 && q.choices!.some((c) => /(^|\s)0 (?!公|時)/.test(c) || (/\d\.\d+ (人|個|顆|條|塊|隻|艘|根|張|籃|盒|頁|枝|面|次|天|桶|袋|趟|輛|步)/.test(c)))) bad.push(`不能是零或小數：${q.choices!.join('|')}`);
          if (q.prompt.length > LIMIT[grade]!) bad.push(`太長：${q.prompt}`);
          if (/ {2}|[\u4e00-\u9fff]\d|\d[\u4e00-\u9fff]|(?<!=) [，。？、]/.test(q.prompt.replace(/又\d/g, ''))) bad.push(`空格不對：${q.prompt}`);
          if (!questionSchema.safeParse(q).success || !idPattern.test(q.id)) bad.push(`格式不合：${q.id}`);
        }
        expect(bad.slice(0, 5)).toEqual([]);
        expect(prompts.size).toBeGreaterThan(SEEDS * 0.7);
        expect(Math.min(...where)).toBeGreaterThan(SEEDS * 0.15); // 正解位置分散
      });
    }

    test('每種技能至少有三種情境句型', () => {
      for (const s of mathSkills(grade)) {
        const shapes = new Set([2, 3].flatMap((d) => Array.from({ length: 100 }, (_, i) => { const q = mathQuestion(grade, s.id, d as 2 | 3, i); return (own[s.id] ?? []).findIndex(([re]) => re.test(q.prompt)); })));
        expect([s.id, shapes.size >= 3]).toEqual([s.id, true]);
      }
    });
  });
}

describe('edge：題號還原與不存在的題目', () => {
  test('同一個種子永遠同一題，由題號可以還原整題', () => {
    for (const grade of [3, 4, 5, 6, 7]) for (const s of mathSkills(grade)) for (const d of s.difficulties) for (const seed of [0, 7, 999, 1000, 999_999]) {
      const q = mathQuestion(grade, s.id, d, seed);
      expect(mathQuestion(grade, s.id, d, seed)).toEqual(q);
      expect(mathById(q.id)).toEqual(q);
    }
  });

  test('題庫裡的題號、寫法不同的題號、不存在的技能，都還原不出來', () => {
    for (const id of ['math-g3-hub-001', 'math-g3-gen-add-1-0007', 'math-g3-gen-add-1-7', 'math-g3-gen-add-4-007', 'math-g3-gen-none-1-007', 'math-g8-gen-add-1-007', 'math-g3-gen-add-1-007 ', '']) expect(mathById(id)).toBeUndefined();
    expect(mathSkills(8)).toEqual([]);
    expect(() => mathQuestion(3, 'add', 1, -1)).toThrow();
    expect(() => mathQuestion(3, 'add', 1, 1.5)).toThrow();
    expect(() => mathQuestion(4, 'add', 1, 1)).toThrow();
  });

  test('一次備好一疊，題號不重複，難度可以指定', () => {
    let n = 0;
    const rnd = () => (n = (n + 0.618034) % 1), pool = mathBatch(3, 2, rnd), hard = mathBatch(5, 1, rnd, [3]);
    expect(pool.length).toBe(mathSkills(3).length * 6);
    expect(new Set(pool.map((q) => q.id)).size).toBe(pool.length);
    expect(hard.length).toBe(mathSkills(5).length);
    expect(hard.every((q) => q.difficulty === 3)).toBe(true);
  });
});

describe('規則消失以後會算成多少', () => {
  const asked = [3, 4, 5, 6, 7].flatMap((g) => ([1, 2, 3] as const).flatMap((d) => Array.from({ length: 60 }, (_, i) => mathQuestion(g, 'lost', d, spread(i)))));
  const away = asked.filter((q) => q.real !== undefined);
  test('題目先說還沒回來；解析一開頭就把兩個數字分開，只有回來以後那個叫正確答案', () => {
    expect(away.length).toBeGreaterThan(200);
    for (const q of away) {
      const now = q.choices![q.answer as number]!;
      expect(now, q.id).not.toBe(q.real);
      expect(q.prompt, q.id).toContain('還沒回來以前，');
      expect(q.explanation.startsWith(`還沒回來以前，會算成 ${now}；回來以後，正確答案是 ${q.real}。`), `${q.id} ${q.explanation}`).toBe(true);
    }
    // 選項裡多半也有回來以後的那個數字，答完會一起標出來；差太多的當不了選項
    expect(away.filter((q) => q.choices!.includes(q.real!)).length / away.length).toBeGreaterThan(0.9);
  });
  test('問「會算成」「會變成多少」的，全都說得出回來以後是多少', () => {
    for (const q of asked) if (/會算成|會變成多少|會放幾/.test(q.prompt)) expect(q.real, `${q.id} ${q.prompt}`).toBeDefined();
  });
  test('先乘除後加減：真的照規則算，才是正確答案', () => {
    const q = away.find((x) => /先乘除.* \+ /.test(x.prompt))!, [a, b, c] = numbers(q.prompt.split('以前，')[1]!);
    expect(Number(q.choices![q.answer as number])).toBe((a! + b!) * c!);
    expect(Number(q.real)).toBe(a! + b! * c!);
  });
});
