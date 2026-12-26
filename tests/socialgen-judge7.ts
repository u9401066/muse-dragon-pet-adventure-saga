/** 國一社會的另一套解法：只看題幹與附圖，不引用出題程式 */
import { best, grid, nums, one, table, total, truth, type Figure, type Rule } from './figure-reader.ts';
import { inside, loops, spot, width } from './figure-reader467.ts';

const FOUR = ['甲', '乙', '丙', '丁'];

// ── 經緯度：線旁邊寫幾度，紅點在哪兩條線上 ──

function net(f: Figure) {
  const text = (l: { x1: number; y1: number; x2: number; y2: number }) => one(f.texts, (t) => (l.x1 === l.x2 ? Math.abs(t.x - l.x1) < 1 && t.y < 25 : t.anchor === 'end' && Math.abs(t.y - 5 - l.y1) < 1)).s, lon = f.lines.filter((l) => l.x1 === l.x2).sort((a, b) => a.x1 - b.x1), lat = f.lines.filter((l) => l.y1 === l.y2).sort((a, b) => a.y1 - b.y1);
  const at = (n: string) => { const t = one(f.texts, (x) => x.s === n), c = one(f.circles, (x) => Math.abs(x.x - t.x + 15) < 1 && Math.abs(x.y - t.y - 6) < 1); return { lon: text(one(lon, (l) => Math.abs(l.x1 - c.x) < 1)), lat: text(one(lat, (l) => Math.abs(l.y1 - c.y) < 1)), x: c.x }; };
  const rises = (v: string[]): boolean => { const n = v.map((s) => nums(s)[0]!), up = n[1]! > n[0]!; if (n.some((x, i) => i > 0 && (x > n[i - 1]! !== up || Math.abs(x - n[i - 1]!) !== Math.abs(n[1]! - n[0]!)))) throw new Error('間隔不一樣'); return up; };
  // 度數往東變大是東經，往北變大是北緯
  return { at, ew: rises(lon.map(text)) ? '東經' : '西經', ns: rises(lat.map(text)) ? '南緯' : '北緯' };
}
const WORD: Record<string, string> = { E: '東經', W: '西經', N: '北緯', S: '南緯' };

// ── 雨溫圖 ──

function climate(f: Figure) {
  const left = f.texts.filter((t) => t.anchor === 'end' && /^\d+$/.test(t.s) && t.x < 60), right = f.texts.filter((t) => t.anchor === 'start' && /^\d+$/.test(t.s)), scale = (l: typeof left) => { const lo = one(l, (t) => t.s === '0'), hi = l.reduce((a, b) => (Number(a.s) > Number(b.s) ? a : b)); return (y: number) => ((lo.y - 5 - y) / (lo.y - hi.y)) * Number(hi.s); };
  const month = (x: number) => Number(one(f.texts, (t) => t.anchor === 'middle' && Math.abs(t.x - x) < 1 && t.y > 160 && t.y < 175).s), bars = f.rects.filter((r) => r.cls === 'rain').map((r) => ({ m: month(r.x + r.w / 2), v: scale(left)(r.y) })), dots = f.polylines[0]!.map(([x, y]) => ({ m: month(x), v: scale(right)(y) }));
  if (bars.length !== 12 || dots.length !== 12 || dots.some((d) => d.v < 0)) throw new Error('雨溫圖不完整');
  const mean = (l: typeof bars, ms: readonly number[]) => total(l.filter((x) => ms.includes(x.m)).map((x) => x.v)) / ms.length, hot = dots[best(dots.map((d) => d.v), true)]!, cold = dots[best(dots.map((d) => d.v), false)]!;
  return { bars, dots, hot, cold, summer: mean(bars, [6, 7, 8]), winter: mean(bars, [12, 1, 2]) };
}
/** 兩種紀年都換成西元 */
const year = (p: string, s: string): number => { const m = /西元 (\d+) 年是(..) 1 年，西元 (\d+) 年改稱(..) 1 年/.exec(p)!, n = nums(s)[0]!; return s.startsWith('西元') ? n : s.startsWith(m[2]!) ? Number(m[1]) + n - 1 : s.startsWith(m[4]!) ? Number(m[3]) + n - 1 : NaN; };
const people = (f: Figure) => { const t = grid(f); return new Map(t.cols.map((c) => [c, t.num('得票', c)])); };
/** 開頭是政府的人或機關，做的是要別人服從的事 */
const official = (c: string): boolean => /^(警長|稅務官|法官|衛生官|議會|關口官員|鎮長|消防隊長|考試官|林務官)/.test(c);
const flaw = (r: readonly string[]): string[] => [r[1] === '有' ? '' : '沒有法律根據', r[2] === '公眾安全' ? '' : '不是為了大家', r[3] === '剛好夠用' ? '' : '限制得太過頭'].filter(Boolean);

export const SOCIAL7: Record<string, Rule[]> = {
  latlon: [
    [/E 是東經，W 是西經/, (_, f) => { const n = net(f), p = n.at('甲'), say = (s: string) => `${WORD[s.slice(-1)]} ${nums(s)[0]} 度`; if (WORD[p.lon.slice(-1)] !== n.ew || WORD[p.lat.slice(-1)] !== n.ns) throw new Error('度數的方向和字母不合'); return `${say(p.lat)}，${say(p.lon)}`; }],
    [/漏寫了東經或西經/, (_, f) => { const n = net(f), p = n.at('甲'); return `${n.ns} ${nums(p.lat)[0]} 度，${n.ew} ${nums(p.lon)[0]} 度`; }],
    [/甲地是 (\d+) 時，同一刻乙地是幾時/, (m, f) => { const n = net(f), [a, b] = [n.at('甲'), n.at('乙')], d = Math.abs(nums(a.lon)[0]! - nums(b.lon)[0]!) / 15; return Number(m[1]) + (b.x > a.x ? d : -d); }],
  ],
  contour: [
    [/甲地的高度在哪個範圍/, (_, f) => { const p = spot(f, '甲'), l = loops(f), i = l.findIndex((e) => inside(e, p) > 1); if (l.some((e) => Math.abs(inside(e, p) - 1) < 0.03)) throw new Error('太靠近線了'); return `${l[i - 1]!.h} 到 ${l[i]!.h} 公尺之間`; }],
    [/(越陡|越緩)越好，圖上哪一處/, (m, f) => `${FOUR[best(FOUR.map((n) => width(f, n)), m[1] === '越緩')]}處`],
    [/相距 (\d+) 公分，圖上 1 公分是實際 (\d+) 公尺/, (m, f) => { const h = (n: string) => one(loops(f), (e) => Math.abs(inside(e, spot(f, n)) - 1) < 0.01).h; return Math.round((Math.abs(h('甲') - h('乙')) / (Number(m[1]) * Number(m[2]))) * 1e6) / 1e4; }],
  ],
  climate: [
    [/哪一個月(雨量最多|氣溫最高|氣溫最低)/, (m, f) => { const c = climate(f); return m[1] === '雨量最多' ? c.bars[best(c.bars.map((b) => b.v), true)]!.m : m[1] === '氣溫最高' ? c.hot.m : c.cold.m; }],
    [/北半球某地.+下雨的情形是哪一種/, (_, f) => { const c = climate(f); if (![6, 7, 8].includes(c.hot.m)) throw new Error('不是北半球'); return c.summer > c.winter * 3 ? '夏天多雨，冬天乾燥' : c.winter > c.summer * 3 ? '冬天多雨，夏天乾燥' : Math.min(...c.bars.map((b) => b.v)) >= 150 ? '每個月都多雨' : Math.max(...c.bars.map((b) => b.v)) <= 50 ? '每個月都很乾燥' : '看不出來'; }],
    [/哪一個說法正確/, (_, f) => { const c = climate(f), south = [12, 1, 2].includes(c.hot.m), warm = south ? c.winter : c.summer, cool = south ? c.summer : c.winter, gap = c.hot.v - c.cold.v; return truth([[/^這裡在(南|北)半球，(\d+) 月是夏天$/, (x) => (x[1] === '南') === south && Number(x[2]) === c.hot.m], [/^雨集中在比較(冷|熱)的那幾個月$/, (x) => (x[1] === '熱' ? warm > cool * 2 : cool > warm * 2)], [/^最熱和最冷的月份相差(超過|不到) 15 度$/, (x) => { if (Math.abs(gap - 15) < 2.5) throw new Error('圖上看不清楚'); return gap > 15 === (x[1] === '超過'); }]]); }],
  ],
  people: [
    [/哪一個村的人口(增加|減少)最多/, (m, f) => { const t = grid(f); return t.rows[best(t.rows.map((n) => t.num(n, '出生') - t.num(n, '死亡')), m[1] === '增加')]!; }],
    [/年初有 (\d+) 人，這一年出生 (\d+) 人、死亡 (\d+) 人，搬進來 (\d+) 人、搬出去 (\d+) 人/, (m) => { const [n, a, b, c, d] = m.slice(1).map(Number) as [number, number, number, number, number]; return n + a - b + c - d; }],
    [/14 歲以下有 (\d+) 人，15 到 64 歲有 (\d+) 人，65 歲以上有 (\d+) 人/, (m) => ((Number(m[1]) + Number(m[3])) / Number(m[2])) * 100],
  ],
  century: [
    [/西元 (\d+) 年是哪一個世紀/, (m) => Math.floor((Number(m[1]) - 1) / 100) + 1], [/下面哪一年在 (\d+) 世紀/, (m) => (c) => Math.floor((nums(c)[0]! - 1) / 100) + 1 === Number(m[1])],
    // 把每一年排成一列數過去：西元前 1 年的下一年是西元 1 年
    [/西元前 (\d+) 年建好，西元 (\d+) 年被水淹沒/, (m) => { let y = -Number(m[1]), n = 0; while (y !== Number(m[2])) { y = y === -1 ? 1 : y + 1; n++; } return n; }], [/西元前 (\d+) 年建好，西元前 (\d+) 年被水淹沒/, (m) => Number(m[1]) - Number(m[2])],
    [/四件事的年代如表，哪一件最(早|晚)/, (m, f, p) => { const r = table(f).slice(1), y = r.map((x) => year(p, x[1]!)); return r[best(y, m[1] === '晚')]![0]!; }],
  ],
  sources: [
    [/要研究 (\d+) 年的港口大火.+哪一份是(一手|二手)史料/, (m, f) => { const r = table(f).slice(1), first = (x: string[]) => { const near = nums(x[1]!)[0]! - Number(m[1]) < 10; if (near !== (x[2] === '人在現場')) throw new Error('年份和寫的人不合'); return near; }; return one(r, (x) => first(x) === (m[2] === '一手'))[0]!; }],
    [/哪兩份最能互相證明/, (_, f) => (c) => { const t = grid(f), [a, b] = c.split('和') as [string, string], root = (n: string): string => /^抄(.)的$/.exec(t.at(n, '數目的來源'))?.[1] ?? n; return t.at(a, '沉船') === t.at(b, '沉船') && [a, b].every((n) => root(n) === n); }],
    [/鎮上確定的年代是：(.+)建好。/, (m, f) => { const made = Object.fromEntries(m[1]!.split('、').map((s) => { const [n, y] = s.split(' ') as [string, string]; return [n, Number(y)]; })); return one(table(f).slice(1), (r) => nums(r[1]!)[0]! < made[r[2]!]!)[0]!; }],
  ],
  ballot: [
    [/張廢票。.+，(..)的得票率是多少/, (m, f) => { const p = people(f); return (p.get(m[1]!)! / total([...p.values()])) * 100; }],
    [/投(..)的有 (\d+) 人改投(..)，(\d+) 人改投(..)。/, (m, f) => { const p = people(f), v = [...p.entries()].sort((a, b) => b[1] - a[1]); if (v[0]![1] * 2 > total([...p.values()])) return `${v[0]![0]}，第一輪就當選`; if (v[2]![0] !== m[1] || p.get(m[1]!)! !== Number(m[2]) + Number(m[4])) throw new Error('改投的人數不對'); const a = p.get(m[3]!)! + Number(m[2]), b = p.get(m[5]!)! + Number(m[4]); return `${a > b ? m[3] : m[5]}，第二輪才當選`; }],
    [/能投票的有 (\d+) 人.+哪一個說法正確/, (m, f) => { const p = people(f), all = total([...p.values()]); return truth([[/^(..)得到(超過|不到)一半的有效票$/, (x) => (x[2] === '超過' ? p.get(x[1]!)! * 2 > all : p.get(x[1]!)! * 2 < all)], [/^投票的人(超過|不到)全部的 (\d+)%$/, (x) => (x[1] === '超過' ? all / Number(m[1]) > Number(x[2]) / 100 : all / Number(m[1]) < Number(x[2]) / 100)], [/^(..)和(..)的票加起來比(..)(多|少)$/, (x) => { const d = p.get(x[1]!)! + p.get(x[2]!)! - p.get(x[3]!)!; return x[4] === '多' ? d > 0 : d < 0; }]]); }],
  ],
  chores: [
    [/誰每天做家事的時間最(長|短)/, (m, f) => { const t = grid(f); return t.rows[best(t.rows.map((n) => total(t.row(n))), m[1] === '長')]!; }],
    [/每天做 (\d+) 分鐘的家事.+應該改哪一項/, (m, f) => { const t = grid(f), v = t.row('分鐘'); return one(t.cols, (_c, i) => total(v) - v[i]! === Number(m[1]) + v[i]!); }],
    [/家事沒有薪水.+哪一個說法正確/, (_, f) => { const t = grid(f), all = (n: string) => total(t.row(n)); return truth([[/^(..)工作加家事，比(..)長$/, (x) => all(x[1]!) > all(x[2]!)], [/^(..)做家事的時間比(..)長$/, (x) => t.num(x[1]!, '家事') > t.num(x[2]!, '家事')], [/^領薪水最久的(..)，整天最忙$/, (x) => t.rows[best(t.rows.map(all), true)] === x[1]]]); }],
  ],
  rights: [
    [/下面哪一個是在(使用「權力」|行使「權利」)/, (m) => (c) => official(c) === m[1]!.includes('權力')],
    [/誰(沒有超出|超出了)自己的權力/, (m, f) => one(table(f).slice(1), (r) => (r[1] === r[2]) === (m[1] === '沒有超出'))[0]!],
    [/哪一項是合理的限制/, (_, f) => one(table(f).slice(1), (r) => flaw(r).length === 0)[0]!],
    [/「(.+)」這一項合不合理/, (m, f) => { const l = flaw(one(table(f).slice(1), (r) => r[0] === m[1])); if (l.length > 1) throw new Error('不只一個原因'); return l[0] ?? '三個條件都符合'; }],
  ],
};
