/** 五年級社會的出題句型：比例尺、分層設色圖、年代換算、人口、雨量圖、會議規則、事實與看法、收支、交通路線。地名與資料都是編的 */
import { chart, heights, network, scaled, table, wide, type Hill, type Pattern } from './gen-figures.ts';
import { claims, FOUR, levels, only, others, single, sum, VILLAGES, type Claim } from './gen-kit.ts';
import { versus, type Make, type Rng, type Skill } from './mathgen-core.ts';

// ── 比例尺 ───────────────────────────────

type Grid = readonly [number, number];
const along = (p: readonly Grid[]): number => sum(p.slice(1).map(([c, r], i) => Math.abs(c - p[i]![0]) + Math.abs(r - p[i]![1])));
const SCALES = [[2, '公里'], [3, '公里'], [4, '公里'], [5, '公里'], [20, '公里'], [200, '公尺'], [300, '公尺'], [500, '公尺']] as const;
/** 起點與終點離左右邊至少兩格，旁邊才放得下村名 */
const bend = (r: Rng): Grid[] => { const a = r.n(2, 3), b = r.n(6, 8), y = r.n(0, 4), z = r.of([0, 1, 2, 3, 4].filter((x) => x !== y)); return r.n(0, 1) ? [[a, y], [b, y], [b, z]] : [[a, y], [a, z], [b, z]]; };
const roadLong: Make = (r) => {
  const p = bend(r), n = along(p), [k, u] = r.of(SCALES), [x, y] = r.mix(VILLAGES) as [string, string], a = n * k;
  return { q: `紅線是${x}到${y}的路，格線的一格和比例尺一樣長。沿著路走，實際上有幾${u}？`, a, w: [n, a - k, a + k, Math.abs(p[2]![0] - p[0]![0]) * k, a * 10], u, figure: scaled(x, y, p, `${k} ${u}`), s: `路一共經過 ${n} 格，一格代表 ${k} ${u}，${k} × ${n} = ${a}（${u}）。圖上的格數要乘以比例尺，才是實際的距離。` };
};
const oneCm: Make = (r) => {
  const k = r.of([200, 250, 500, 2000, 2500, 5000]), n = r.n(3, 18), m = k * n, a = m / 1000;
  if (n * 10 === 100 || m % 100) return null;
  return r.n(0, 1) ? { q: `地圖上 1 公分代表實際 ${k} 公尺。兩個村子在圖上相距 ${n} 公分，實際相距幾公里？`, a, w: [a * 10, a / 10, m, n, a * 2], u: '公里', s: `${k} × ${n} = ${m}（公尺），1 公里是 1000 公尺，所以是 ${a} 公里。最後要記得把公尺換成公里。` }
    : { q: `地圖上 1 公分代表實際 ${k} 公尺。兩個村子實際相距 ${a} 公里，在圖上相距幾公分？`, a: n, w: [n * 10, n / 10, a, n + 1, n - 1, n * 2], u: '公分', s: `${a} 公里是 ${m} 公尺，${m} ÷ ${k} = ${n}（公分）。要先換成同一種單位再除。` };
};
const detour: Make = (r) => {
  const a = r.n(2, 4), b = r.n(a + 2, 8), y = r.of([0, 4]), d = r.n(1, 4), z = y === 0 ? d : 4 - d, p: Grid[] = [[a, y], [a, z], [b, z], [b, y]], [k, u] = r.of(SCALES), n = along(p), line = b - a, [v, w] = r.mix(VILLAGES) as [string, string];
  return { q: `紅線是繞過山的路，格線的一格和比例尺一樣長。從${v}到${w}，沿著路走比直線多走幾${u}？`, a: (n - line) * k, w: [n * k, line * k, n - line, d * k, (n - line) * k + k], u, figure: scaled(v, w, p, `${k} ${u}`), s: `沿著路是 ${n} 格，直線是 ${line} 格，多走 ${n} − ${line} = ${n - line}（格），${k} × ${n - line} = ${(n - line) * k}（${u}）。地圖上兩點最短的是直線，實際的路常常比較長。` };
};
const twoMaps: Make = (r) => {
  const [k, m] = r.mix([2, 3, 4, 5, 6, 8, 10]) as [number, number], x = r.n(3, 12), y = r.n(3, 12), v = versus('甲路', '乙路', k * x, m * y, x - y, '比較長，長', '公里');
  return !v || Math.sign(x - y) !== -Math.sign(k * x - m * y) ? null : { q: `甲圖 1 公分代表 ${k} 公里，圖上的甲路長 ${x} 公分；乙圖 1 公分代表 ${m} 公里，圖上的乙路長 ${y} 公分。實際上哪一條比較長？長多少？`, a: v.a, w: v.w, s: `甲路是 ${k} × ${x} = ${k * x}（公里），乙路是 ${m} × ${y} = ${m * y}（公里），${v.hi}長 ${v.d} 公里。兩張圖的比例尺不同，圖上比較長的不一定真的比較長。` };
};

// ── 分層設色圖 ───────────────────────────

const RANKS: readonly Pattern[] = ['plain', 'dots', 'slant', 'brick'];
interface Land { spots: [number, number][]; level: (x: number, y: number) => number; draw: (marks: { name: string; x: number; y: number }[], path?: string) => string; text: string[] }
/** 一座有兩個山頭的島：左右、上下翻轉與高度間隔不同 */
const land = (r: Rng): Land => {
  const fx = r.n(0, 1) === 1, fy = r.n(0, 1) === 1, step = r.of([50, 100, 200, 300, 500]), X = (x: number) => (fx ? 228 - x : x), Y = (y: number) => (fy ? 186 - y : y), h = (cx: number, cy: number, rx: number, ry: number, n: number): Hill => ({ cx: X(cx), cy: Y(cy), rx, ry, fill: RANKS[n]! });
  const hills = [h(114, 93, 104, 82, 1), h(66, 90, 44, 58, 2), h(66, 72, 27, 25, 3), h(172, 100, 32, 36, 2)], text = [`${step} 以下`, `${step}–${step * 2}`, `${step * 2}–${step * 3}`, `${step * 3} 以上`];
  const level = (x: number, y: number) => Math.max(0, ...hills.filter((e) => ((x - e.cx) / e.rx) ** 2 + ((y - e.cy) / e.ry) ** 2 < 1).map((e) => RANKS.indexOf(e.fill)));
  const spots = ([[24, 24], [204, 24], [24, 164], [204, 164], [124, 30], [124, 90], [124, 156], [66, 123], [66, 72], [172, 100]] as const).map(([x, y]) => [X(x), Y(y)] as [number, number]);
  return { spots, level, text, draw: (marks, path = '') => heights('plain', hills, [3, 2, 1, 0].map((i) => ({ fill: RANKS[i]!, text: text[i]! })), marks, path) };
};
const markFour = (r: Rng, l: Land) => { const at = r.mix(l.spots).slice(0, 4), marks = at.map(([x, y], i) => ({ name: FOUR[i]!, x, y })); return { marks, high: at.map(([x, y]) => l.level(x, y)) }; };
const heightOf: Make = (r) => {
  const l = land(r), { marks, high } = markFour(r, l), i = r.n(0, 3), a = high[i]!;
  return { q: `圖上用花樣表示高度。${FOUR[i]}村的高度在哪個範圍（單位：公尺）？`, a: l.text[a]!, w: others(r, l.text, l.text[a]!), figure: l.draw(marks), s: `${FOUR[i]}村四周的花樣，和圖例裡「${l.text[a]}」的花樣相同，就是 ${l.text[a]}（公尺）。要看村子旁邊的花樣，不是看它在圖的上面或下面。` };
};
const highest: Make = (r) => {
  const l = land(r), { marks, high } = markFour(r, l), top = r.n(0, 1) === 1, at = only(high, top), north = marks.map((m) => m.y).indexOf((top ? Math.min : Math.max)(...marks.map((m) => m.y)));
  return at === null || north === at ? null : { q: `圖上用花樣表示高度。四個村子裡，哪一個的位置最${top ? '高' : '低'}？`, a: `${FOUR[at]}村`, w: others(r, FOUR.map((n) => `${n}村`), `${FOUR[at]}村`, [`${FOUR[north]}村`]), figure: l.draw(marks), s: `對照圖例，${FOUR.map((n, i) => `${n}村 ${l.text[high[i]!]}`).join('、')}（公尺），最${top ? '高' : '低'}的是${FOUR[at]}村。畫在圖的${top ? '上方' : '下方'}，不代表地勢比較${top ? '高' : '低'}。` };
};
const SHAPES = ['一路上坡', '一路下坡', '先上坡，再下坡', '先下坡，再上坡'];
const profile: Make = (r) => {
  const l = land(r), [p, q] = r.mix(l.spots) as [[number, number], [number, number]], n = 60, seen = Array.from({ length: n + 1 }, (_, i) => l.level(p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n)), steps = seen.slice(1).map((v, i) => Math.sign(v - seen[i]!)).filter((d) => d !== 0), shape = steps.filter((d, i) => d !== steps[i - 1]);
  const at = [[1], [-1], [1, -1], [-1, 1]].findIndex((s) => s.length === shape.length && s.every((d, i) => d === shape[i])), run = seen.filter((v, i) => i === 0 || v !== seen[i - 1]);
  if (at < 0 || Math.hypot(p[0] - q[0], p[1] - q[1]) < 60) return null;
  // 只擦過某一區的路看不清楚，不出
  if (run.some((v, i) => i > 0 && i < run.length - 1 && longest(seen, v) < 6)) return null;
  return { q: '圖上用花樣表示高度。沿著紅線從甲村走到乙村，整條路大致是怎樣？', a: SHAPES[at]!, w: others(r, SHAPES, SHAPES[at]!), figure: l.draw([{ name: '甲', x: p[0], y: p[1] }, { name: '乙', x: q[0], y: q[1] }], `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`), s: `沿路經過的高度依序是 ${run.map((v) => l.text[v]).join('、')}（公尺），所以是${SHAPES[at]}。要一區一區對照圖例，不能只看起點和終點。` };
};
const longest = (seen: readonly number[], v: number): number => { let best = 0, now = 0; for (const x of seen) { now = x === v ? now + 1 : 0; best = Math.max(best, now); } return best; };

// ── 年代換算 ─────────────────────────────

const DEEDS = ['石橋完工', '開始有渡船', '第一間學舍開學', '鐘樓落成', '市集開張', '大水沖走舊橋', '公路通車', '老磨坊重修'];
interface When { year: number; text: string }
/** 民國元年是西元 1912 年；民國前幾年用 1912 減 */
const era = (year: number): string => (year >= 1912 ? `民國 ${year - 1911} 年` : `民國前 ${1912 - year} 年`);
const west = (year: number): string => `西元 ${year} 年`;
const convert: Make = (r) => {
  const y = r.n(1925, 2015), m = y - 1911, deed = r.of(DEEDS), v = r.of(VILLAGES);
  return r.n(0, 1) ? { q: `${v}的石碑寫著「民國 ${m} 年，${deed}」。這是西元幾年？`, a: `${y} 年`, w: [y + 1, y - 1, y - 11, y + 10, 1900 + m].filter((x) => x !== y).map((x) => `${x} 年`), s: `民國元年是西元 1912 年，所以民國的年數加 1911 就是西元：${m} + 1911 = ${y}（年）。加 1912 會多算一年。` }
    : { q: `${v}的紀錄寫著「西元 ${y} 年，${deed}」。這是民國幾年？`, a: `民國 ${m} 年`, w: [m - 1, m + 1, m + 11, m - 10, y - 1900].filter((x) => x > 0).map((x) => `民國 ${x} 年`), s: `民國元年是西元 1912 年，西元減 1911 就是民國：${y} − 1911 = ${m}（年）。減 1912 會少算一年。` };
};
const mixedOrder: Make = (r) => {
  const years = r.mix(Array.from({ length: 100 }, (_, i) => 1913 + i)).slice(0, 4), names = r.mix(DEEDS.filter((d) => wide(d) <= 96)).slice(0, 4), modern = r.mix([true, true, false, false]), first = r.n(0, 1) === 1, at = only(years, !first)!, back = only(years, first)!, west4 = years.filter((_, i) => !modern[i]), trap = years.indexOf((first ? Math.min : Math.max)(...west4));
  if (trap === at && !modern[at]) return null;
  return { q: `${r.of(VILLAGES)}的大事，有的用民國、有的用西元記年。哪一件事最${first ? '早' : '晚'}發生？`, a: names[at]!, w: others(r, names, names[at]!, [names[trap]!, names[back]!]), figure: table([['大事', '年份'], ...names.map((n, i) => [n, modern[i] ? era(years[i]!) : west(years[i]!)])]), s: `先換成同一種紀年再比。民國加 1911 換成西元，依序是 ${years.join('、')} 年，最${first ? '早' : '晚'}的是${names[at]}。不能直接拿民國和西元的數字比大小。` };
};
const gapYears: Make = (r) => {
  const old = r.n(0, 1) === 1, x = old ? r.n(1885, 1909) : r.n(1915, 1965), y = r.n(Math.max(x + 8, 1920), 2012), [a, b] = r.mix(DEEDS) as [string, string], d = y - x, late = r.n(0, 1) === 1 && !old, m = x - 1911, n = y - 1911;
  return old ? { q: `${r.of(VILLAGES)}在${era(x)}${a}，${era(y)}${b}。兩件事相隔幾年？`, a: d, w: [d + 1, Math.abs(n - (1912 - x)), d - 1, n, d + 10], u: '年', s: `民國前 ${1912 - x} 年是西元 1912 − ${1912 - x} = ${x}（年），民國 ${n} 年是西元 ${n} + 1911 = ${y}（年），${y} − ${x} = ${d}（年）。沒有民國 0 年，直接把兩個數字相加會多 1 年。` }
    : { q: `${r.of(VILLAGES)}在${late ? west(x) : era(x)}${a}，${late ? era(y) : west(y)}${b}。兩件事相隔幾年？`, a: d, w: [d + 1, d - 1, d + 11, d - 10, d + 10], u: '年', s: late ? `民國 ${n} 年是西元 ${n} + 1911 = ${y}（年），${y} − ${x} = ${d}（年）。兩件事要先換成同一種紀年再相減。` : `民國 ${m} 年是西元 ${m} + 1911 = ${x}（年），${y} − ${x} = ${d}（年）。兩件事要先換成同一種紀年再相減。` };
};

// ── 人口 ─────────────────────────────────

const DECADES = [1980, 1990, 2000, 2010, 2020];
const curve: Make = (r) => {
  const d = Array.from({ length: 4 }, () => r.of([-3, -2, -1, 1, 2, 3])), v = d.reduce((s, x) => [...s, s[s.length - 1]! + x], [r.n(2, 6)]).map((x) => x * 100), fall = r.n(0, 1) === 1, at = only(d, !fall), seg = (i: number) => `${DECADES[i]} 到 ${DECADES[i + 1]} 年`;
  if (at === null || v.some((x) => x < 100 || x > 700) || !d.some((x) => x < 0) || !d.some((x) => x > 0)) return null;
  const back = d.indexOf(fall ? Math.max(...d) : Math.min(...d));
  return { q: `看${r.of(VILLAGES)}的人口折線圖。哪一段時間人口${fall ? '減少' : '增加'}最多？`, a: seg(at), w: others(r, [0, 1, 2, 3].map(seg), seg(at), [seg(back)]), figure: chart('line', DECADES, v, 100, '人口（人）', '西元年'), s: `每一段的變化依序是${d.map((x) => `${x > 0 ? '多' : '少'} ${Math.abs(x) * 100} 人`).join('、')}，${seg(at)}${fall ? '減少' : '增加'}最多。要看線${fall ? '往下' : '往上'}最陡的一段，不是人口最${fall ? '少' : '多'}的一年。` };
};
const change = (n: number): string => `${n > 0 ? '增加' : '減少'} ${Math.abs(n)} 人`;
const HEAD = ['', '出生', '死亡', '搬進來', '搬出去'];
const net: Make = (r) => {
  const b = r.n(8, 70), d = r.n(8, 70), i = r.n(8, 90), o = r.n(8, 90), n = b - d + i - o, born = b - d, move = i - o;
  if (n === 0 || born === 0 || move === 0 || Math.abs(n) === Math.abs(born) || Math.abs(n) === Math.abs(move)) return null;
  return { q: `${r.of(VILLAGES)}去年的人口紀錄如表。這一年，村裡的人口怎麼變化？`, a: change(n), w: [change(born), change(-n), change(move), change(b + i)], figure: table([HEAD, ['人數', b, d, i, o]]), s: `出生和搬進來使人口增加：${b} + ${i} = ${b + i}；死亡和搬出去使人口減少：${d} + ${o} = ${d + o}。相差 ${Math.abs(n)} 人，所以${change(n)}。只算出生和死亡，會漏掉搬家的人。` };
};
const towns = (r: Rng) => { const rows = FOUR.map(() => [r.n(10, 70), r.n(10, 70), r.n(10, 90), r.n(10, 90)] as const); return { rows, born: rows.map(([b, d]) => b - d), move: rows.map(([, , i, o]) => i - o), all: rows.map(([b, d, i, o]) => b - d + i - o), names: FOUR.map((n) => `${n}村`), figure: table([HEAD, ...rows.map((x, i) => [`${FOUR[i]}村`, ...x])], '四個村子一年的人數') }; };
const hidden: Make = (r) => {
  const t = towns(r), down = r.n(0, 1) === 1, sign = down ? 1 : -1, at = single(t.born, (b, i) => b * sign > 0 && t.all[i]! * sign < 0);
  if (at === null || t.born.includes(0) || t.all.includes(0)) return null;
  const like = t.born.findIndex((b, i) => i !== at && b * sign > 0);
  return like < 0 ? null : { q: `哪一個村子出生的人比死亡的${down ? '多' : '少'}，全村人口卻還是${down ? '減少' : '增加'}？`, a: t.names[at]!, w: others(r, t.names, t.names[at]!, [t.names[like]!]), figure: t.figure, s: `${t.names[at]}出生比死亡${down ? '多' : '少'} ${Math.abs(t.born[at]!)} 人，但搬${down ? '出去' : '進來'}的比搬${down ? '進來' : '出去'}的多 ${Math.abs(t.move[at]!)} 人，所以全村${change(t.all[at]!)}。人口變化要同時看出生、死亡和搬家。` };
};
const townClaims: Make = (r) => {
  const t = towns(r), top = only(t.all, true), low = only(t.all, false), [i, j] = r.mix([0, 1, 2, 3]) as [number, number], list: Claim[] = [];
  if (top === null || low === null || t.all.includes(0) || t.move.includes(0) || t.move[i] === t.move[j] || t.all[top]! <= 0 || t.all[low]! >= 0) return null;
  for (const k of [top, only(t.born, true) ?? low]) list.push({ t: `${t.names[k]}的人口增加最多`, ok: k === top, why: `四村的變化是${t.all.map((n, x) => `${t.names[x]}${change(n)}`).join('、')}` });
  for (const yes of [true, false]) list.push({ t: `${t.names[i]}搬進來的人比搬出去的${yes ? '多' : '少'}`, ok: yes === t.move[i]! > 0, why: `${t.names[i]}搬進來 ${t.rows[i]![2]} 人，搬出去 ${t.rows[i]![3]} 人` });
  for (const yes of [true, false]) list.push({ t: `${t.names[j]}這一年的人口變${yes ? '多' : '少'}了`, ok: yes === t.all[j]! > 0, why: `${t.names[j]}全部合起來是${change(t.all[j]!)}` });
  return claims(r, '看四個村子的人數紀錄，哪一個說法正確？', list, { figure: t.figure });
};

// ── 雨量圖 ───────────────────────────────

const SEASONS = [['春季（3 到 5 月）', [2, 3, 4]], ['夏季（6 到 8 月）', [5, 6, 7]], ['秋季（9 到 11 月）', [8, 9, 10]], ['冬季（12 到 2 月）', [11, 0, 1]]] as const;
/** 雨量以 50 毫米為單位，都落在格線或兩條格線正中間 */
const rain = (r: Rng): { v: number[]; figure: string } => {
  const peak = r.n(0, 11), high = r.n(9, 14), v = Array.from({ length: 12 }, (_, m) => { const away = Math.min(Math.abs(m - peak), 12 - Math.abs(m - peak)); return Math.max(1, Math.min(14, high - away * 2 + r.n(-2, 2))) * 50; });
  return { v, figure: chart('bar', Array.from({ length: 12 }, (_, i) => i + 1), v, 100, '雨量（毫米）', '月份') };
};
const wettest: Make = (r) => {
  const { v, figure } = rain(r), most = r.n(0, 1) === 1, at = only(v, most), name = (i: number) => `${(i + 12) % 12 + 1} 月`;
  return at === null ? null : { q: `看${r.of(VILLAGES)}一年的雨量圖。哪一個月的雨量最${most ? '多' : '少'}？`, a: name(at), w: [name(at + 1), name(at - 1), name(v.indexOf((most ? Math.min : Math.max)(...v))), ...others(r, v.map((_, i) => name(i)), name(at))], figure, s: `最${most ? '高' : '矮'}的長條在 ${name(at)}，大約 ${v[at]} 毫米。先找長條，再往下對到月份。` };
};
const monthsOver: Make = (r) => {
  const { v, figure } = rain(r), line = r.n(2, 5) * 100, a = v.filter((x) => x > line).length, over = v.flatMap((x, i) => (x > line ? [i + 1] : []));
  return a < 2 || a > 10 ? null : { q: `看${r.of(VILLAGES)}的雨量圖。一年有幾個月的雨量超過 ${line} 毫米？`, a, w: [v.filter((x) => x >= line).length, 12 - a, a + 1, a - 1, a + 2], u: '個月', figure, s: `長條高過 ${line} 那條線的是 ${over.join('、')} 月，一共 ${a} 個月。剛好碰到線的不算超過。` };
};
const seasonOf: Make = (r) => {
  const { v, figure } = rain(r), most = r.n(0, 1) === 1, total = SEASONS.map(([, m]) => sum(m.map((i) => v[i]!))), at = only(total, most);
  if (at === null || [...total].sort((a, b) => a - b).some((x, i, l) => i > 0 && x - l[i - 1]! < 150)) return null;
  return { q: `看雨量圖。這個地方哪一季的雨量最${most ? '多' : '少'}？`, a: SEASONS[at]![0], w: r.mix(SEASONS.filter((_, i) => i !== at).map((s) => s[0])), figure, s: `把每一季三個月的雨量合起來，春、夏、秋、冬大約是 ${total.join('、')} 毫米，最${most ? '多' : '少'}的是${SEASONS[at]![0].slice(0, 2)}。冬季要把 12 月和隔年的 1、2 月合起來看。` };
};
const rainClaims: Make = (r) => {
  const { v, figure } = rain(r), at = only(v, true), low = only(v, false), list: Claim[] = [], [i, j] = r.mix(v.map((_, k) => k)) as [number, number], half = [sum(v.slice(0, 6)), sum(v.slice(6))] as const, dry = v.filter((x) => x < 100).length;
  if (at === null || Math.abs(v[i]! - v[j]!) < 100 || Math.abs(half[0] - half[1]) < 300) return null;
  for (const [p, q] of [[i, j], [j, i]] as const) list.push({ t: `${p + 1} 月的雨量比 ${q + 1} 月多`, ok: v[p]! > v[q]!, why: `${p + 1} 月大約 ${v[p]} 毫米，${q + 1} 月大約 ${v[q]} 毫米` });
  for (const first of [true, false]) list.push({ t: `${first ? '1 到 6 月' : '7 到 12 月'}的雨量超過全年的一半`, ok: first === half[0] > half[1], why: `1 到 6 月合計 ${half[0]} 毫米，7 到 12 月合計 ${half[1]} 毫米` });
  if (low !== null) for (const k of [at, low]) list.push({ t: `雨量最多的是 ${k + 1} 月`, ok: k === at, why: `雨量最多的是 ${at + 1} 月，大約 ${v[at]} 毫米` });
  list.push({ t: '每個月的雨量都差不多', ok: false, why: `最多的月份有 ${v[at]} 毫米，最少只有 ${Math.min(...v)} 毫米` });
  if (dry) for (const n of [dry, dry + 2]) list.push({ t: `有 ${n} 個月的雨量不到 100 毫米`, ok: n === dry, why: `長條比 100 那條線低的有 ${dry} 個月` });
  return claims(r, '看雨量圖，哪一個說法正確？', list, { figure });
};
const drySpell: Make = (r) => {
  const { v, figure } = rain(r), starts = [0, 3, 6, 9], name = (s: number) => `${s + 1} 到 ${s + 3} 月`, total = starts.map((s) => sum(v.slice(s, s + 3))), at = only(total, false), wet = only(total, true);
  if (at === null || wet === null || [...total].sort((a, b) => a - b).some((x, i, l) => i === 1 && x - l[0]! < 150)) return null;
  return { q: `${r.of(VILLAGES)}要在雨季把水存進水池，留到最缺雨的時候用。看雨量圖，哪三個月最需要用池裡的水？`, a: name(starts[at]!), w: others(r, starts.map(name), name(starts[at]!), [name(starts[wet]!)]), figure, s: `四段時間的雨量合計，大約是 ${total.join('、')} 毫米，${name(starts[at]!)}最少，最需要存水。${name(starts[wet]!)}雨最多，是存水的時候。` };
};

// ── 會議與表決 ───────────────────────────

const quorum: Make = (r) => {
  const all = r.n(21, 60), come = r.n(Math.floor(all / 2) + 1, all - 2), a = Math.floor(come / 2) + 1, need = Math.floor(all / 2) + 1;
  return r.n(0, 2) ? { q: `公會有 ${all} 人，規定出席的人過半數贊成，提案才通過。今天有 ${come} 人出席，至少要幾人贊成？`, a, w: [need, ...(come % 2 ? [Math.floor(come / 2)] : [come / 2]), a + 1, a - 2], u: '人', s: `看的是出席的 ${come} 人，一半是 ${come / 2}，過半數要比一半多，至少 ${a} 人。剛好一半不算過半，也不能用全部的 ${all} 人來算。` }
    : { q: `公會有 ${all} 人，規定要過半數的人出席才能開會。至少要有幾人出席？`, a: need, w: [...(all % 2 ? [Math.floor(all / 2)] : [all / 2]), need + 1, need - 2, need + 2], u: '人', s: `${all} 人的一半是 ${all / 2}，過半數要比一半多，至少 ${need} 人。剛好一半不算過半。` };
};
const RULE = '過半數的人出席才能開會，出席的人過半數贊成才通過';
/** 出席與贊成各自夠不夠，四種情形都可能是答案 */
const verdict = (come: boolean, yes: boolean): string => (come ? (yes ? '通過，出席和贊成都過半數' : '沒有通過，只有贊成的人不夠') : yes ? '沒有通過，只有出席的人不夠' : '沒有通過，出席和贊成都不夠');
const passes: Make = (r) => {
  const all = r.n(11, 25) * 2, half = all / 2, make = (k: number) => { const come = k === 1 ? r.n(half - 6, half) : r.n(half + 1, all), mid = Math.floor(come / 2); return [come, k === 1 ? r.n(mid + 1, come) : k === 0 ? mid + r.n(1, Math.min(5, come - mid)) : k === 2 ? (come % 2 ? mid : come / 2) : r.n(2, mid - 1)] as const; };
  const kinds = r.mix([0, 1, 2, 3]), rows = kinds.map(make), at = kinds.indexOf(0), few = kinds.indexOf(1), tie = kinds.indexOf(2), names = FOUR.map((n) => `${n}案`);
  return { q: `公會有 ${all} 人。規定：${RULE}。四次會議各表決一個提案，哪一案通過了？`, a: names[at]!, w: r.mix(names.filter((_, i) => i !== at)), figure: table([['', '出席（人）', '贊成（人）'], ...rows.map((x, i) => [names[i]!, ...x])]), s: `出席要有 ${half + 1} 人以上，贊成要超過出席的一半，只有${names[at]}兩樣都合。${names[few]}只有 ${rows[few]![0]} 人出席，不能開會；${names[tie]}贊成 ${rows[tie]![1]} 人，沒有超過出席 ${rows[tie]![0]} 人的一半。` };
};
const THINGS = [['把市集改到河邊', '改成一個月試辦一次'], ['每星期掃街一次', '改成兩星期掃一次'], ['把鐘樓漆成白色', '改成漆成灰色'], ['在井邊蓋涼亭', '改成蓋在廣場'], ['晚上十點關城門', '改成晚上十一點關']] as const;
/** 先表決修正案；修正案通過，就用改過的內容再表決 */
const amended: Make = (r) => {
  const come = r.n(9, 20) * 2 + 1, half = Math.floor(come / 2), [main, change] = r.of(THINGS), one = half + r.of([-3, -2, -1, 0, 1, 2, 3, 4]), two = half + r.of([-3, -2, 1, 2, 3, 4, 5]), pass = one * 2 > come, done = two * 2 > come, text = (p: boolean, d: boolean) => (d ? (p ? '照修正的內容去做' : '照原來的內容去做') : p ? '修正後的提案沒通過，不做' : '原來的提案沒通過，不做');
  return { q: `會議規定先表決修正案，再表決整個提案，都要出席的過半數贊成。提案是「${main}」，修正案是「${change}」。出席 ${come} 人，修正案 ${one} 人贊成，整個提案 ${two} 人贊成。結果怎樣？`, a: text(pass, done), w: [text(!pass, done), text(pass, !done), text(!pass, !done)],
    s: `過半數是 ${half + 1} 人以上。修正案有 ${one} 人贊成，${pass ? '通過，所以內容改了' : '沒有通過，所以內容不改'}；整個提案有 ${two} 人贊成，${done ? '通過' : '沒有通過'}。兩次表決要分開看。` };
};
const whyResult: Make = (r) => {
  const all = r.n(24, 60), enough = r.n(0, 1) === 1, most = r.n(0, 1) === 1, half = Math.floor(all / 2), come = enough ? r.n(half + 1, all - 1) : r.n(half - 5, half), mid = Math.floor(come / 2), yes = most ? mid + r.n(1, 5) : mid - r.n(0, 2), no = Math.min(come - yes, yes - r.n(1, 4));
  if (no < 1 || yes > come) return null;
  return { q: `公會有 ${all} 人，規定：${RULE}。今天出席 ${come} 人，贊成 ${yes} 人，反對 ${no} 人。提案的結果是什麼？`, a: verdict(enough, most), w: r.mix([verdict(!enough, most), verdict(enough, !most), verdict(!enough, !most)]), s: `出席要有 ${half + 1} 人以上，今天 ${come} 人，${enough ? '夠了' : '不夠'}；贊成要有 ${mid + 1} 人以上，今天 ${yes} 人，${most ? '夠了' : '不夠'}。贊成比反對多，不一定就過半數。` };
};

// ── 事實與看法 ───────────────────────────

const PLACES = FOUR.map((n) => `${n}村`);
const BOARD = [['人口', '人', 80, 600], ['水井', '口', 3, 19], ['羊', '隻', 20, 180], ['麵包店', '間', 2, 12]] as const;
const board = (r: Rng) => { const rows = r.mix(BOARD).slice(0, 3).map((b) => ({ name: b[0], unit: b[1], v: r.mix(Array.from({ length: b[3] - b[2] + 1 }, (_, i) => b[2] + i)).slice(0, 4) })); return { rows, figure: table([['', ...PLACES], ...rows.map((x) => [`${x.name}（${x.unit}）`, ...x.v])]) }; };
type Board = ReturnType<typeof board>;
const facts = (r: Rng, b: Board): Claim[] => b.rows.flatMap((x) => {
  const [i, j] = r.mix([0, 1, 2, 3]) as [number, number], d = x.v[i]! - x.v[j]!, top = x.v.indexOf(Math.max(...x.v)), low = x.v.indexOf(Math.min(...x.v)), noun = x.name === '人口' ? '人口' : x.name;
  return [{ t: `${PLACES[i]}的${noun}比${PLACES[j]}${d > 0 ? '多' : '少'} ${Math.abs(d)} ${x.unit}`, ok: true, why: `${noun}是 ${x.v[i]} 和 ${x.v[j]} ${x.unit}` }, { t: `四個村子裡，${PLACES[top]}的${noun}最多`, ok: true, why: `${noun}依序是 ${x.v.join('、')} ${x.unit}` }, { t: `四個村子裡，${PLACES[low]}的${noun}最多`, ok: false, why: `${PLACES[low]}的${noun}只有 ${x.v[low]} ${x.unit}，其實最少` }, { t: `${PLACES[i]}的${noun}比${PLACES[j]}${d > 0 ? '少' : '多'} ${Math.abs(d)} ${x.unit}`, ok: false, why: `${noun}是 ${x.v[i]} 和 ${x.v[j]} ${x.unit}，說反了` }];
});
const views = (r: Rng): string[] => { const [a, b, c] = r.mix(PLACES) as [string, string, string]; return r.mix([`${a}的風景比${b}漂亮`, `${b}的井水最好喝`, `住在${c}比住在${a}舒服`, `${c}的人最親切`, `${a}的羊最可愛`, `${b}的麵包比較好吃`, `大家都應該去${c}玩`, `${a}的市集比${c}有趣`]); };
const causes = (r: Rng): string[] => { const [a, b, c] = r.mix(PLACES) as [string, string, string]; return r.mix([`${a}的人越來越多`, `${b}的井水是從山上來的`, `${c}的人搬走是因為找不到工作`, `${a}的羊去年賣得比較貴`, `${b}的麵包店是外地人開的`, `${c}的人每天吃兩次麵包`]); };
const opinion: Make = (r) => {
  const b = board(r), f = r.mix(facts(r, b).filter((x) => x.ok)).slice(0, 3), a = views(r)[0]!;
  return { q: `${r.who()}看完資料說了四句話。哪一句是個人的看法，不是事實？`, a, w: f.map((x) => x.t), figure: b.figure, s: `「${a}」每個人的感覺可能不同，沒有辦法用資料查出對錯，是看法。其他三句都能用表裡的數字查證，是事實。` };
};
const checkable: Make = (r) => {
  const b = board(r), a = r.of(facts(r, b).filter((x) => x.ok)), v = views(r), c = causes(r)[0]!;
  return { q: '下面哪一句話，可以用這張表查出它對不對？', a: a.t, w: [v[0]!, c, v[1]!], figure: b.figure, s: `「${a.t}」查得到：${a.why}。「${v[0]}」是看法，每個人想的不一樣；「${c}」要另外找資料，這張表裡沒有。` };
};
const backed: Make = (r) => {
  const b = board(r), all = facts(r, b), a = r.of(all.filter((x) => x.ok)), wrong = r.mix(all.filter((x) => !x.ok)), v = views(r)[0]!, c = causes(r)[0]!, no = wrong[0]!;
  return { q: '哪一個說法有這張表的資料支持？', a: a.t, w: [no.t, c, v], figure: b.figure, s: `${a.why}，所以「${a.t}」有根據。「${no.t}」和資料不合：${no.why}；「${c}」表裡查不到；「${v}」只是看法。` };
};

// ── 收支與選擇 ───────────────────────────

const book: Make = (r) => {
  const have = r.n(5, 30) * 10, gain = [r.n(20, 60) * 10, r.n(5, 25) * 10], cost = [r.n(5, 30) * 10, r.n(5, 25) * 10, r.n(3, 15) * 10], all = have + sum(gain) - sum(cost), [x, y] = r.mix(['賣雞蛋', '賣蜂蜜', '賣蠟燭', '幫忙搬貨']), [p, q, s] = r.mix(['買飼料', '修推車', '買布', '付攤位費', '買木柴']);
  if (all <= 0) return null;
  return { q: `${r.who()}月初有 ${have} 元，這個月的收入和支出如表。月底一共有多少元？`, a: all, w: [sum(gain) - sum(cost), have + sum(gain), have - sum(gain) + sum(cost), all + cost[2]!, all - gain[1]!], u: '元', figure: table([['項目', '收入', '支出'], [x!, gain[0]!, ''], [p!, '', cost[0]!], [q!, '', cost[1]!], [y!, gain[1]!, ''], [s!, '', cost[2]!]], '這個月的帳本（元）'), s: `收入 ${gain.join(' + ')} = ${sum(gain)}，支出 ${cost.join(' + ')} = ${sum(cost)}。${have} + ${sum(gain)} − ${sum(cost)} = ${all}（元）。月初原來有的錢也要算進去。` };
};
const breakEven: Make = (r) => {
  const c = r.n(3, 16), p = c + r.n(4, 15), fee = r.n(8, 40) * 10, a = Math.ceil(fee / (p - c)), item = r.of([['個', '麵包'], ['杯', '果汁'], ['枝', '蠟燭'], ['條', '手帕']] as const);
  if (fee % (p - c) === 0 || a > 60) return null;
  return { q: `擺攤要付 ${fee} 元的攤位費。每${item[0]}${item[1]}成本 ${c} 元，賣 ${p} 元。至少要賣出幾${item[0]}，才不會賠錢？`, a, w: [Math.ceil(fee / p), a - 1, Math.ceil(fee / c), a + 1], u: item[0], s: `賣 1 ${item[0]}賺 ${p} − ${c} = ${p - c}（元）。賣 ${a - 1} ${item[0]}只賺 ${(p - c) * (a - 1)} 元，還不夠付攤位費，所以至少要賣 ${a} ${item[0]}。要先扣掉成本，不能直接用賣價去算。` };
};
const twoStalls: Make = (r) => {
  const make = () => ({ fee: r.n(2, 20) * 10, each: r.n(5, 20), n: r.n(15, 60) }), a = make(), b = make(), x = a.each * a.n - a.fee, y = b.each * b.n - b.fee, sold = a.each * a.n - b.each * b.n, v = versus('河邊', '廣場', x, y, sold, '賺得比較多，多賺', '元');
  if (!v || x <= 0 || y <= 0 || Math.sign(sold) === Math.sign(x - y)) return null;
  return { q: `${r.who()}要選一個地方擺攤賣一天，兩處的情形如表。扣掉攤位費，哪裡賺得比較多？多賺幾元？`, a: v.a, w: v.w, figure: table([['', '攤位費', '一個賺', '估計賣出'], ['河邊', `${a.fee} 元`, `${a.each} 元`, `${a.n} 個`], ['廣場', `${b.fee} 元`, `${b.each} 元`, `${b.n} 個`]]), s: `河邊 ${a.each} × ${a.n} − ${a.fee} = ${x}（元），廣場 ${b.each} × ${b.n} − ${b.fee} = ${y}（元），${v.hi}多賺 ${v.d} 元。${v.lo}賣的錢比較多，但是攤位費也比較貴。` };
};
const payBack: Make = (r) => {
  const cheap = r.n(4, 12) * 10, dear = cheap * r.n(2, 3) + r.n(1, 9) * 10, m = r.n(3, 9), n = r.n(12, 40), [x, y] = [cheap / m, dear / n], thing = r.of(['手套', '草鞋', '掃帚', '水桶']);
  if (!Number.isInteger(x) || !Number.isInteger(y) || x === y) return null;
  const v = versus('便宜的', '貴的', y, x, dear - cheap, '比較划算，每個月省', '元');
  return v && { q: `便宜的${thing} ${cheap} 元，可以用 ${m} 個月；貴的${thing} ${dear} 元，可以用 ${n} 個月。平均每個月的花費，哪一種比較划算？每個月省幾元？`, a: v.a, w: v.w, s: `便宜的每個月 ${cheap} ÷ ${m} = ${x}（元），貴的每個月 ${dear} ÷ ${n} = ${y}（元），${v.hi}每個月省 ${v.d} 元。只看價錢，會忘了能用多久。` };
};

// ── 交通路線 ─────────────────────────────

const NODES: Record<string, readonly [number, number]> = { 甲: [26, 93], 乙: [170, 24], 丙: [170, 93], 丁: [170, 162], 戊: [314, 93] };
const EDGES = [['甲', '乙'], ['甲', '丙'], ['甲', '丁'], ['乙', '戊'], ['丙', '戊'], ['丁', '戊'], ['乙', '丙'], ['丙', '丁']] as const;
interface Road { way: string; time: number; uses: number[] }
const roadsOf = (time: readonly number[]): Road[] => {
  const out: Road[] = [], step = (at: string, seen: string, sumTime: number, uses: number[]): void => {
    if (at === '戊') { out.push({ way: [...seen].join('→'), time: sumTime, uses }); return; }
    EDGES.forEach(([a, b], i) => { const to = a === at ? b : b === at ? a : ''; if (to && !seen.includes(to)) step(to, seen + to, sumTime + time[i]!, [...uses, i]); });
  };
  step('甲', '甲', 0, []);
  return out.sort((a, b) => a.time - b.time);
};
const drawRoads = (time: readonly number[], cut = -1): string => network(NODES, EDGES.map(([a, b], i) => ({ a, b, text: `${time[i]} 分`, cut: i === cut })));
const roadTimes = (r: Rng): number[] => EDGES.map((_, i) => (i > 5 ? r.n(1, 5) : r.n(3, 12)) * 5);
const roadTime: Make = (r) => {
  const time = roadTimes(r), all = roadsOf(time), p = r.of(all.filter((x) => x.uses.length > 2)), t = p.uses.map((i) => time[i]!);
  return { q: `圖上寫的是走每一段路要幾分鐘。照 ${p.way} 走，一共要幾分鐘？`, a: p.time, w: [p.time - t[1]!, p.time - 10, p.time + 10, ...r.mix(all).map((x) => x.time)], u: '分鐘', figure: drawRoads(time), s: `把經過的每一段加起來：${t.join(' + ')} = ${p.time}（分鐘）。中間的那一段也要算。` };
};
const quickest: Make = (r) => {
  const time = roadTimes(r), all = roadsOf(time), [best, second] = all as [Road, Road], few = all.filter((x) => x.uses.length === 2)[0]!;
  if (best.time === second.time || (best.uses.length === 2 && r.n(0, 2) > 0)) return null;
  return { q: `圖上寫的是走每一段路要幾分鐘。從甲村到戊村，走哪一條路最快？`, a: best.way, w: [second.way, few.way, ...r.mix(all.slice(2)).map((x) => x.way)].filter((x) => x !== best.way), figure: drawRoads(time), s: `把每條路的時間加起來：${best.way} 要 ${best.time} 分鐘，最短；${second.way} 要 ${second.time} 分鐘。經過的村子少，不一定比較快。` };
};
const closed: Make = (r) => {
  const time = roadTimes(r), all = roadsOf(time), best = all[0]!, cut = r.of(best.uses), left = all.filter((x) => !x.uses.includes(cut)), [a, b] = left as [Road, Road];
  if (all[1]!.time === best.time || a.time === b.time) return null;
  return { q: '圖上寫的是走每一段路要幾分鐘，打叉的那一段被大水沖斷了。從甲村到戊村，現在走哪一條路最快？', a: a.way, w: [b.way, best.way, ...r.mix(all).map((x) => x.way)].filter((x) => x !== a.way), figure: drawRoads(time, cut), s: `先去掉經過打叉那一段的路，再比時間：${a.way} 要 ${a.time} 分鐘，${b.way} 要 ${b.time} 分鐘。打叉的 ${EDGES[cut]!.join('、')}之間不能走，${best.way} 就走不通了。` };
};

export const GRADE5: readonly Skill[] = [
  { id: 'scale', unitId: 'social-III-taiwan-geo', codes: ['Ab-III-1'], name: '比例尺與距離', make: levels([roadLong], [oneCm], [detour, twoMaps]) },
  { id: 'terrain', unitId: 'social-III-taiwan-geo', codes: ['Ab-III-1'], name: '看地圖上的高低', make: levels([heightOf], [highest], [profile]) },
  { id: 'era', unitId: 'social-III-history', codes: ['Cb-III-1'], name: '西元與民國', make: levels([convert], [mixedOrder], [gapYears]) },
  { id: 'people', unitId: 'social-III-taiwan-geo', codes: ['Ab-III-2'], name: '人口的變化', make: levels([curve], [net], [hidden, townClaims]) },
  { id: 'rain', unitId: 'social-III-taiwan-geo', codes: ['Ab-III-1', 'Ab-III-3'], name: '看雨量圖', make: levels([wettest, monthsOver], [seasonOf], [drySpell, rainClaims]) },
  { id: 'meeting', unitId: 'social-III-law', codes: ['Dc-III-1'], name: '開會與表決', make: levels([quorum], [passes], [amended, whyResult]) },
  { id: 'fact', unitId: 'social-III-law', codes: ['Aa-III-4', 'Ba-III-1'], name: '事實與看法', make: levels([opinion], [checkable], [backed]) },
  { id: 'ledger', unitId: 'social-III-economy', codes: ['Db-III-1', 'Da-III-1'], name: '收支與選擇', make: levels([book], [breakEven], [twoStalls, payBack]) },
  { id: 'roads', unitId: 'social-III-taiwan-geo', codes: ['Ab-III-2'], name: '找最快的路', make: levels([roadTime], [quickest], [closed]) },
];
