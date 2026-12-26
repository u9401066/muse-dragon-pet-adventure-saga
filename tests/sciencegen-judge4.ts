/** 四年級自然與五年級天氣題的另一套解法：只看題幹與附圖，不引用出題程式 */
import { bearing, best, grid, one, opposite, table, total, truth, type Figure, type Rule } from './figure-reader.ts';

// ── 電路：把每盞燈當成一樣的電阻，算出各點的電位，兩端有差才會亮 ──

function glowing(f: Figure, closed: readonly string[], dead: string): string[] {
  const near = (x: number, y: number) => one(f.texts, (t) => Math.abs(t.x - x) < 0.6 && Math.abs(t.y - y) < 0.6).s, node = new Map<string, number>(), id = (x: number, y: number) => { const k = `${Math.round(x)},${Math.round(y)}`; if (!node.has(k)) node.set(k, node.size); return node.get(k)!; };
  const wires = f.lines.filter((l) => l.cls === 'wire').map((l) => [id(l.x1, l.y1), id(l.x2, l.y2)] as const), keys = f.lines.filter((l) => l.cls === 'key').filter((l) => l.x1 === l.x2 || closed.includes(near(l.x1 + 25, l.y1 - 6))).map((l) => [id(l.x1, l.y1), id(l.x1, l.y1 - 24)] as const);
  const bulbs = f.circles.filter((c) => c.r === 13).map((c) => ({ name: near(c.x + 25, c.y + 6), a: id(c.x, c.y - 13), b: id(c.x, c.y + 13) })), plate = f.lines.filter((l) => l.cls === '' && l.y1 === l.y2).sort((a, b) => a.y1 - b.y1);
  if (plate.length !== 2) throw new Error('電池畫錯了');
  const plus = id(40, plate[0]!.y1), minus = id(40, plate[1]!.y1), n = node.size, g = Array.from({ length: n }, () => Array<number>(n + 1).fill(0));
  const join = (a: number, b: number, s: number) => { g[a]![a]! += s; g[b]![b]! += s; g[a]![b]! -= s; g[b]![a]! -= s; };
  for (const [a, b] of [...wires, ...keys]) join(a, b, 1e6);
  for (const b of bulbs) if (b.name !== dead) join(b.a, b.b, 1);
  for (let i = 0; i < n; i++) join(i, minus, 1e-9);
  for (const [k, v] of [[plus, 1], [minus, 0]] as const) { g[k]!.fill(0); g[k]![k] = 1; g[k]![n] = v; }
  for (let i = 0; i < n; i++) { let p = i; for (let j = i; j < n; j++) if (Math.abs(g[j]![i]!) > Math.abs(g[p]![i]!)) p = j; [g[i], g[p]] = [g[p]!, g[i]!]; for (let j = 0; j < n; j++) if (j !== i) { const k = g[j]![i]! / g[i]![i]!; if (k) for (let c = i; c <= n; c++) g[j]![c]! -= k * g[i]![c]!; } }
  const v = g.map((row, i) => row[n]! / row[i]!);
  return bulbs.filter((b) => b.name !== dead && Math.abs(v[b.a]! - v[b.b]!) > 1e-3).map((b) => b.name).sort((a, b) => '甲乙丙'.indexOf(a) - '甲乙丙'.indexOf(b));
}
const shine = (f: Figure, closed: readonly string[] = [], dead = ''): string => { const on = glowing(f, closed, dead), all = f.circles.filter((c) => c.r === 13).length, w = all === 2 ? '兩' : '三'; return on.length === all ? `${w}盞燈都亮` : on.length ? `只有${on.join('和')}燈亮` : `${w}盞都不亮`; };

/** 沿著光走，碰到鏡子就照入射角等於反射角轉彎；回傳最後射向的記號 */
function lightEnds(f: Figure, skip = ''): string {
  const cell = f.rects.filter((r) => r.w === r.h && r.w > 30), right = Math.max(...cell.map((r) => r.x + r.w)), bottom = Math.max(...cell.map((r) => r.y + r.h)), top = Math.min(...cell.map((r) => r.y));
  const glass = f.lines.filter((l) => l.cls === 'mirror').map((l) => ({ x: (l.x1 + l.x2) / 2, y: (l.y1 + l.y2) / 2, ux: (l.x2 - l.x1) / Math.hypot(l.x2 - l.x1, l.y2 - l.y1), uy: (l.y2 - l.y1) / Math.hypot(l.x2 - l.x1, l.y2 - l.y1) })).filter((m) => skip === '' || !f.texts.some((t) => t.s === skip && Math.abs(t.x - m.x - 11) < 1 && Math.abs(t.y - m.y) < 16));
  let x = 0, y = one(f.texts, (t) => t.s === '光').y - 6, dx = 1, dy = 0;
  for (let n = 0; n < 30; n++) {
    const hit = glass.filter((m) => (dx ? Math.abs(m.y - y) < 1 && (m.x - x) * dx > 1 : Math.abs(m.x - x) < 1 && (m.y - y) * dy > 1)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!hit) return f.texts.find((t) => (dx ? dx > 0 && t.x > right && Math.abs(t.y - 6 - y) < 1 : Math.abs(t.x - x) < 1 && (dy > 0 ? t.y > bottom : t.y < top)))?.s ?? '沒有記號';
    [x, y] = [hit.x, hit.y]; const k = 2 * (dx * hit.ux + dy * hit.uy); [dx, dy] = [Math.round(k * hit.ux - dx), Math.round(k * hit.uy - dy)];
  }
  throw new Error('光繞不出來');
}

// ── 月亮 ──

const DIGIT = '一二三四五六七八九', day = (s: string): number => { const d = s.replace('農曆', '').replace('左右', ''), last = DIGIT.indexOf(d[1]!) + 1; if (d === '三十') return 30; if (d === '二十') return 20; if (d === '初十') return 10; return d.startsWith('二十') ? 21 + DIGIT.indexOf(d[2]!) : d.startsWith('十') ? 10 + last : last; };
/** 農曆某一天亮的比例；正的在右邊亮，負的在左邊亮 */
const lit = (d: number): number => { const a = ((d - 1) / 29.5) * 2 * Math.PI; return ((1 - Math.cos(a)) / 2) * (a < Math.PI ? 1 : -1); };
function drawn(f: Figure): number {
  if (f.circles.filter((c) => c.r === 50).length === 2) return 1;
  const m = /A50 50 0 0 (\d) [\d.]+ [\d.]+A([\d.]+) 50 0 0 (\d)/.exec(f.paths[0]!.d)!, right = m[1] === '1', sameSide = m[3] !== m[1];
  return ((sameSide ? 1 - Number(m[2]) / 50 : 1 + Number(m[2]) / 50) / 2) * (right ? 1 : -1);
}
const looks = (want: number) => (c: string): boolean => { const v = lit(day(c)); return (Math.abs(want) === 1 || Math.sign(v) === Math.sign(want)) && Math.abs(Math.abs(v) - Math.abs(want)) < 0.17; };
const SHAPE: Record<string, number> = { 看不見月亮: 0, 右邊細細一彎亮: 0.2, 右半邊亮: 0.5, 只有左邊一點暗: 0.8, 整個圓圓的亮: 1, 只有右邊一點暗: -0.8, 左半邊亮: -0.5, 左邊細細一彎亮: -0.2 };

const WAY: Record<string, (row: string[]) => boolean> = { 磁鐵: (r) => r[0] === '會吸住', 撈: (r) => r[1] === '會浮', 溶: (r) => r[2] === '會溶解', 篩網: (r) => r[3] === '穿不過' };
const ways = (c: string) => WAY[one(Object.keys(WAY), (k) => c.includes(k))]!;
const mixed = (f: Figure) => { const [, ...rows] = table(f); return { names: rows.map((r) => r[0]!), rows: rows.map((r) => r.slice(1)) }; };
const pick = (names: readonly string[], ok: (i: number) => boolean): string => one(names, (_, i) => ok(i));
const stay = (f: Figure, pour: string) => { const t = grid(f), leak = t.col('漏出的水'); return { names: t.rows, keep: leak.map((x) => Number(pour) - x), of: (n: string) => Number(pour) - t.num(n, '漏出的水'), t }; };

export const SCIENCE4: Record<string, Rule[]> = {
  circuit: [
    [/^看電路圖，.+現在哪些燈會亮/, (_, f) => shine(f)],
    [/^圖上的開關都斷開了。只把開關(.+)按下去/, (m, f) => { if (f.lines.some((l) => l.cls === 'key' && l.x1 === l.x2)) throw new Error('有開關接通了'); return shine(f, m[1]!.split('和')); }],
    [/^圖裡的三盞燈本來都亮。(.)燈的燈絲燒斷/, (m, f) => { if (glowing(f, [], '').length !== 3) throw new Error('本來沒有都亮'); return shine(f, [], m[1]); }],
  ],
  conduct: [
    [/電線斷了一小段/, (_, f) => one(table(f).slice(1), (r) => r[1] === '亮')[0]!], [/不讓電通過/, (_, f) => one(table(f).slice(1), (r) => r[1] === '不亮')[0]!],
    [/「(並排|頭尾相接)」.+哪一組燈泡(不會亮|會亮)/, (m, f) => (c) => { const on = c.split('和').map((n) => grid(f).at(n, '燈泡') === '亮'); return (m[1] === '並排' ? on.some(Boolean) : on.every(Boolean)) === (m[2] === '會亮'); }],
    [/四個密封的盒子/, (_, f) => { const tests = table(f).slice(1).map(([p, v]) => ({ p: p!.split('和').map((n) => '甲乙丙丁'.indexOf(n)), v: v === '亮' })), all = Array.from({ length: 16 }, (_x, k) => [0, 1, 2, 3].map((i) => ((k >> i) & 1) === 1)).filter((v) => tests.every((t) => t.p.every((i) => v[i]) === t.v)); return `${pick(['甲', '乙', '丙', '丁'], (i) => all.every((v) => !v[i]))}盒`; }],
  ],
  mirror: [[/射到哪一個記號/, (_, f) => lightEnds(f)], [/要讓光射到「星」/, (_, f) => (c) => lightEnds(f, /\d/.exec(c)![0]) === '星']],
  levels: [
    [/根管子的底部相通.+(.)管比較(粗|細)。甲管的水面離桌面 (\d+) 公分/, (m, f) => { const w = f.paths.filter((p) => p.d.includes('14V124M')).map((p) => { const x = [...p.d.matchAll(/M([\d.]+) 14/g)].map((v) => Number(v[1])); return x[1]! - x[0]!; }), i = '甲乙丙丁'.indexOf(m[1]!); if (w[i]! > w[0]! !== (m[2] === '粗')) throw new Error('粗細和圖不合'); return Number(m[3]); }],
    [/連接兩個桶子，桶底離地的高度/, (_, f) => { const v = (word: string, left: boolean) => Number(f.texts.find((t) => t.s.startsWith(word) && t.x < 170 === left)?.s.replace(/\D/g, '') ?? 0), h = [true, false].map((l) => v('桶底', l) + v('水深', l)) as [number, number], names = h[0] > h[1] ? ['甲桶', '乙桶'] : ['乙桶', '甲桶'], tops = f.rects.filter((r) => r.cls === 'water').map((r) => r.y); if (Math.sign(tops[1]! - tops[0]!) !== Math.sign(h[0] - h[1])) throw new Error('水面畫得不對'); return `從${names[0]}流到${names[1]}，水面差 ${Math.abs(h[0] - h[1])} 公分`; }],
    [/水深分別是 (\d+) 公分和 (\d+) 公分/, (m) => (Number(m[1]) + Number(m[2])) / 2],
    [/軟管拉到兩個地方.+。(.+)的水面離地 (\d+) 公分，(.+)的水面離地 (\d+) 公分/, (m) => { const [a, b] = [Number(m[2]), Number(m[4])]; return `${a < b ? m[1] : m[3]}的地面比較高，高 ${Math.abs(a - b)} 公分`; }],
  ],
  separate: [
    [/只用一個方法，要把(.+)和其他三種分開/, (m, f) => (c) => { const t = mixed(f), g = t.rows.map(ways(c)), me = g[t.names.indexOf(m[1]!)]!; return g.filter((x) => x === me).length === 1; }],
    [/先用磁鐵吸，再用篩網篩.+過濾。(被磁鐵吸走的|留在篩網上的|跟水一起流過濾紙的|最後留在濾紙上的)是哪一種/, (m, f) => { const t = mixed(f), end = t.rows.map((r) => (WAY['磁鐵']!(r) ? '被磁鐵吸走的' : WAY['篩網']!(r) ? '留在篩網上的' : WAY['溶']!(r) ? '跟水一起流過濾紙的' : '最後留在濾紙上的')); return pick(t.names, (i) => end[i] === m[1]); }],
    [/想只留下(.+)，把其他三種都拿走/, (m, f) => (c) => { const t = mixed(f), use = c.split('和').map(ways); return t.names.filter((_n, i) => !use.some((w) => w(t.rows[i]!))).join() === m[1]; }],
  ],
  moon: [
    [/今天是農曆(.+)，大約再過幾天會看到(?:下一次)?(.+)？/, (m, f) => { const goal = day(one(table(f).slice(1), (r) => r[1]!.startsWith(m[2]!))[0]!); return (goal - day(m[1]!) + 30) % 30; }],
    [/圖中的月亮，大約是農曆哪一天/, (_, f) => looks(drawn(f))],
    [/哪一天的紀錄不對/, (_, f) => one(table(f).slice(1), ([d, s]) => !looks(SHAPE[s!]!)(d!))[0]!],
  ],
  soil: [
    [/各倒 (\d+) 毫升的水.+哪一種土留住的水最(多|少)/, (m, f) => { const s = stay(f, m[1]!); return s.names[best(s.keep, m[2] === '多')]!; }],
    [/各倒 (\d+) 毫升的水，漏出來的水如表。(.)土留住了幾毫升/, (m, f) => stay(f, m[1]!).of(`${m[2]}土`)],
    [/各倒 (\d+) 毫升的水.+。(.)土和(.)土，哪一種留住比較多水？多幾毫升/, (m, f) => { const s = stay(f, m[1]!), [a, b] = [`${m[2]}土`, `${m[3]}土`], d = s.of(a) - s.of(b); return `${d > 0 ? a : b}留住比較多水，多 ${Math.abs(d)} 毫升`; }],
    [/各倒 (\d+) 毫升的水，結果如表。哪一個說法正確/, (m, f) => { const s = stay(f, m[1]!); return truth([
      [/^(.土)比(.土)留住更多水$/, (x) => s.of(x[1]!) > s.of(x[2]!)], [/^(.土)留住的水(超過|不到)倒進去的一半$/, (x) => s.of(x[1]!) * 2 > Number(m[1]) === (x[2] === '超過')],
      [/^這四種土，顆粒越(粗|細)漏水越多$/, (x) => { const v = ['很細', '細', '粗', '很粗'].map((g) => s.t.num(one(s.names, (n) => s.t.at(n, '顆粒') === g), '漏出的水')); return (x[1] === '粗' ? v : v.reverse()).every((n, i, l) => i === 0 || n > l[i - 1]!); }]]); }],
  ],
  insect: [
    [/哪一隻是昆蟲/, (_, f) => { const t = grid(f); return one(t.rows, (n) => t.num(n, '腳（隻）') === 6 && t.num(n, '身體（部分）') === 3); }],
    [/到了第 (\d+) 天，牠最可能是什麼樣子/, (m, f) => { const t = grid(f), v = t.row('天數'); let left = Number(m[1]); for (const [i, n] of v.entries()) { if (left <= n) return t.cols[i]!; left -= n; } return '成蟲'; }],
    [/看三種昆蟲每個時期的天數/, (_, f) => { const rows = table(f).slice(1), all = rows.map((r) => total(r.slice(1).map((x) => (x === '沒有' ? 0 : Number(x))))), at = (n: string) => rows.findIndex((r) => r[0] === n); return truth([[/^(.+蟲)會先變成蛹，再變成成蟲$/, (x) => rows[at(x[1]!)]![3] !== '沒有'], [/^(.+蟲)最快變成成蟲$/, (x) => best(all, false) === at(x[1]!)], [/^(.+蟲)從卵到成蟲要 (\d+) 天$/, (x) => all[at(x[1]!)] === Number(x[2])]]); }],
  ],
  habitat: [
    [/只能住在水溫 (\d+) 到 (\d+) 度的地方/, (m, f) => { const t = grid(f); return one(t.rows, (n) => t.num(n, '水溫') >= Number(m[1]) && t.num(n, '水溫') <= Number(m[2])); }],
    [/只能住在水溫 (\d+) 到 (\d+) 度、水流(.)、水深至少 (\d+) 公分/, (m, f) => { const t = grid(f); return one(t.rows, (n) => t.num(n, '水溫') >= Number(m[1]) && t.num(n, '水溫') <= Number(m[2]) && t.at(n, '水流') === m[3] && t.num(n, '水深（公分）') >= Number(m[4])); }],
    [/^水溫超過 (\d+) 度.+都上升 (\d+) 度/, (m, f) => { const t = grid(f); return one(t.rows, (n) => t.num(n, '水溫') <= Number(m[1]) && t.num(n, '水溫') + Number(m[2]) > Number(m[1])); }],
  ],
};

// ── 五年級：天氣與水循環 ──

const CUPS = '杯子的溫度';
/** 圖上寫的分級標準：到達的最高一級 */
const called = (f: Figure, mm: number): string => table(f).slice(1).filter((r) => mm >= Number(/\d+/.exec(r[0]!)![0])).pop()![1]!;
/** 颱風中心：紅點與它下面寫的時刻，依時刻排好 */
const storm = (f: Figure) => f.circles.map((c) => ({ x: c.x, y: c.y, t: Number(/\d+/.exec(one(f.texts, (s) => Math.abs(s.x - c.x) < 0.5 && Math.abs(s.y - c.y - 22) < 0.5).s)![0]) })).sort((a, b) => a.t - b.t);
const mark = (f: Figure, x: number, y: number): string => { const b = one(f.rects, (r) => r.w === 10 && r.h === 10 && Math.hypot(r.x + 5 - x, r.y + 5 - y) < 1); return one(f.texts, (t) => Math.abs(t.x - b.x - 5) < 0.5 && Math.abs(t.y - b.y + 5) < 0.5).s; };
const square = (f: Figure): number => { const xs = [...new Set(f.lines.filter((l) => l.x1 === l.x2 && l.w < 1).map((l) => l.x1))].sort((a, b) => a - b); return xs[1]! - xs[0]!; };

export const WEATHER5: Record<string, Rule[]> = {
  dew: [
    [/碰到低於 (\d+) 度的東西.+哪一杯的外面(會|不會)出現水珠/, (m, f) => { const t = grid(f); return one(t.cols, (c) => t.num(CUPS, c) < Number(m[1]) === (m[2] === '會')); }],
    [/同一個 (\d+) 度的水壺.+在哪裡壺的外面(會|不會)有水珠/, (m, f) => { const t = grid(f); if (t.rows.some((n) => t.num(n, '氣溫') < t.num(n, '低於幾度會有水珠'))) throw new Error('氣溫比凝結的溫度還低'); return one(t.rows, (n) => Number(m[1]) < t.num(n, '低於幾度會有水珠') === (m[2] === '會')); }],
    [/再放一個杯子進去，哪一個的外面一定(會|不會)有水珠/, (m, f) => { const t = grid(f), yes = t.cols.filter((c) => t.at('外面的水珠', c) === '有').map((c) => t.num(CUPS, c)), no = t.cols.filter((c) => t.at('外面的水珠', c) !== '有').map((c) => t.num(CUPS, c)); if (Math.max(...yes) >= Math.min(...no)) throw new Error('四個杯子自相矛盾'); return (c) => { const x = Number(/\d+/.exec(c)![0]); return m[1] === '會' ? x <= Math.max(...yes) : x >= Math.min(...no); }; }],
  ],
  downpour: [
    [/一共下了 (\d+) 毫米的雨/, (m, f) => called(f, Number(m[1]))], [/這一天的四次是 (.+) 毫米/, (m, f) => called(f, total(m[1]!.split('、').map(Number)))],
    [/再下 (\d+) 小時，就滿 24 小時。.+標準是 (\d+) 毫米以上/, (m, f) => { const t = grid(f); return one(t.rows, (n) => t.num(n, '目前的雨量') + t.num(n, '每小時') * Number(m[1]) >= Number(m[2])); }],
  ],
  typhoon: [
    [/颱風往哪一個方向移動/, (_, f) => { const s = storm(f), d = (i: number) => bearing(f, s[i + 1]!.x - s[i]!.x, s[i + 1]!.y - s[i]!.y); if (d(0) !== d(1)) throw new Error('中途轉彎了'); return `往${d(0)}方`; }],
    [/到了 (\d+) 時，颱風中心大約會在哪裡/, (m, f) => { const [a, b] = storm(f) as [{ x: number; y: number; t: number }, { x: number; y: number; t: number }], k = (Number(m[1]) - b.t) / (b.t - a.t); return mark(f, b.x + (b.x - a.x) * k, b.y + (b.y - a.y) * k); }],
    [/^圖上一格是 (\d+) 公里.+哪一個說法正確/, (m, f) => { const [a, b] = storm(f) as [{ x: number; y: number; t: number }, { x: number; y: number; t: number }], u = square(f), box = one(f.rects, (r) => r.w === 10 && r.h === 10), v = Math.abs(b.x - a.x) / u, when = b.t + ((box.x + 5 - b.x) / (b.x - a.x)) * (b.t - a.t), to = bearing(f, b.x - a.x, b.y - a.y); return truth([
      [/^大約 (\d+) 時到.+村$/, (x) => Math.abs(Number(x[1]) - when) < 0.01], [/^每 (\d+) 小時移動 (\d+) 公里$/, (x) => (v * Number(m[1]) * Number(x[1])) / (b.t - a.t) === Number(x[2])], [/^颱風正往(.)方移動$/, (x) => { if (![to, opposite(to)].includes(x[1]!)) throw new Error('方向不清楚'); return x[1] === to; }]]); }],
  ],
};
