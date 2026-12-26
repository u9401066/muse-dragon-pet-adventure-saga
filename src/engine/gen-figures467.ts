/** 四、六、七年級自然與社會的附圖（純函式）。畫布與字級的規則同 gen-figures.ts，那裡的零件直接拿來用 */
import { arrow, BLUE, box, dot, f1, heading, INK, label, line, north, PAPER, RED, SAND, svg, tag, wide, type Dir } from './gen-figures.ts';

// ── 電路、光、水、月亮 ───────────────────

export interface Part { kind: 'bulb' | 'on' | 'off'; name: string }
const WIRE = ' class="wire"';
/** 直的一段電線，零件由上往下排 */
const pole = (x: number, top: number, bottom: number, parts: readonly Part[]): string => {
  const gap = (bottom - top) / parts.length;
  let y = top, out = '';
  parts.forEach((p, i) => {
    const c = top + gap * (i + 0.5), h = p.kind === 'bulb' ? 13 : 12;
    out += line(x, y, x, c - h, 3, WIRE) + (p.kind === 'bulb'
      ? `<circle cx="${f1(x)}" cy="${f1(c)}" r="13" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M${f1(x - 9)} ${f1(c - 9)}L${f1(x + 9)} ${f1(c + 9)}M${f1(x + 9)} ${f1(c - 9)}L${f1(x - 9)} ${f1(c + 9)}" stroke="${INK}" stroke-width="1.500"/>`
      : dot(x, c - h, 3.5) + dot(x, c + h, 3.5) + (p.kind === 'on' ? line(x, c + h, x, c - h, 4, ' class="key"') : line(x, c + h, x - 15, c - h + 2, 4, ' class="key"'))) + label(x + 25, c + 6, p.name, { bold: true });
    y = c + h;
  });
  return out + line(x, y, x, bottom, 3, WIRE);
};
/** 左邊是電池；main 是每一路都會經過的零件，branches 是並排的幾路 */
export function circuit(main: readonly Part[], branches: readonly (readonly Part[])[]): string {
  const top = 14, bottom = 176, xs = branches.map((_, i) => 160 + i * (branches.length > 2 ? 65 : 100)), all = [...xs, 40].sort((a, b) => a - b), rail = (y: number) => all.slice(1).map((x, i) => line(all[i]!, y, x, y, 3, WIRE)).join('');
  const cell = main.length ? 120 : 95;
  return svg(190, rail(top) + rail(bottom) + (main.length ? pole(40, top, cell - 8, main) : line(40, top, 40, cell - 8, 3, WIRE)) + line(22, cell - 8, 58, cell - 8, 3) + line(30, cell + 8, 50, cell + 8, 7) + label(82, cell + 6, '電池', { size: 14 }) + line(40, cell + 8, 40, bottom, 3, WIRE)
    + branches.map((b, i) => pole(xs[i]!, top, bottom, b)).join(''));
}

export interface Mirror { c: number; r: number; /** 左下到右上是 1，左上到右下是 -1 */ way: 1 | -1; name?: string }
export const BOARD = { cols: 7, rows: 4, size: 34, x0: 50, y0: 24 };
const mid = (c: number, r: number): [number, number] => [BOARD.x0 + (c + 0.5) * BOARD.size, BOARD.y0 + (r + 0.5) * BOARD.size];
/** 方格上的斜鏡子；光從左邊第 from 列射進來，ends 是格子外面的記號 */
export function mirrors(from: number, list: readonly Mirror[], ends: readonly { name: string; c: number; r: number }[]): string {
  const { cols, rows, size, x0, y0 } = BOARD, y = mid(0, from)[1];
  return svg(184, Array.from({ length: cols * rows }, (_, i) => box(x0 + (i % cols) * size, y0 + Math.floor(i / cols) * size, size, size, '#fbf6e8', 0.6)).join('') + arrow(24, y, x0 + 4, y, 4, RED) + label(12, y + 6, '光', { bold: true })
    + list.map((m) => { const [x, z] = mid(m.c, m.r), k = 12; return line(x - k, z + k * m.way, x + k, z - k * m.way, 5, ' class="mirror"', BLUE) + (m.name ? label(x + 11, z + 15 * (m.way === 1 ? 1 : -0.35), m.name, { size: 14, bold: true }) : ''); }).join('')
    + ends.map((e) => { const [x, z] = mid(e.c, e.r); return label(x, e.r < 0 ? y0 - 5 : e.r >= rows ? y0 + rows * size + 17 : z + 6, e.name, { bold: true }); }).join(''));
}

/** 底部相通的管子：寬度不同，只有第一根畫出水面 */
export function tubes(width: readonly number[], names: readonly string[]): string {
  const gap = 340 / width.length, x = (i: number) => gap * (i + 0.5);
  return svg(172, `<rect x="${f1(x(0) - width[0]! / 2)}" y="60" width="${width[0]}" height="70" fill="#a9c3d1"/>` + line(x(0) - width[0]! / 2, 60, x(0) + width[0]! / 2, 60, 2)
    + `<rect x="${f1(x(0) - width[0]! / 2)}" y="124" width="${f1(x(width.length - 1) - x(0) + width[0]! / 2 + width[width.length - 1]! / 2)}" height="16" fill="#a9c3d1" stroke="${INK}" stroke-width="2"/>`
    + width.map((w, i) => `<path d="M${f1(x(i) - w / 2)} 14V124M${f1(x(i) + w / 2)} 14V124" stroke="${INK}" stroke-width="2.500"/><path d="M${f1(x(i) - w / 2 + 1.5)} 124H${f1(x(i) + w / 2 - 1.5)}" stroke="#a9c3d1" stroke-width="4"/>` + (i ? label(x(i), 84, '？', { bold: true }) : '') + label(x(i), 162, names[i]!, { bold: true })).join(''));
}
/** 兩個桶子用裝滿水的管子連起來；base 是桶底離地幾公分，deep 是水深 */
export function tanks(list: readonly { name: string; base: number; deep: number }[]): string {
  const k = 1.1, ground = 164, xs = [70, 200];
  return svg(188, line(8, ground, 332, ground, 3) + list.map(({ name, base, deep }, i) => {
    const x = xs[i]!, b = ground - base * k, t = b - 66;
    return (base ? box(x + 12, b, 46, base * k, SAND) : '') + `<rect class="water" x="${x}" y="${f1(b - deep * k)}" width="70" height="${f1(deep * k)}" fill="#a9c3d1"/>` + `<path d="M${x} ${f1(t)}V${f1(b)}H${x + 70}V${f1(t)}" fill="none" stroke="${INK}" stroke-width="2.500"/>` + label(x + 35, 183, name, { bold: true })
      + label(x + (i ? 41 : 29), b - (deep * k) / 2 + 6, `水深 ${deep}`, { size: 14 }) + (base ? (i ? label(x + 74, ground - 4, `桶底 ${base}`, { size: 14, anchor: 'start' }) : label(x - 4, ground - 4, `桶底 ${base}`, { size: 14, anchor: 'end' })) : '');
  }).join('') + `<path d="M135 ${f1(ground - list[0]!.base * k - 8)}V12H205V${f1(ground - list[1]!.base * k - 8)}" fill="none" stroke="${RED}" stroke-width="4"/>`);
}

/** 月亮：phase 是 0 新月、2 上弦、4 滿月、6 下弦，亮的部分是淺色 */
const moon = (x: number, y: number, r: number, phase: number): string => {
  const wax = phase < 4, thin = phase % 4 === 1 ? wax : phase % 4 === 3 ? !wax : false, rx = phase % 2 ? r * 0.6 : phase % 4 === 0 ? r : 0.01;
  const lit = phase === 0 ? '' : phase === 4 ? `<circle cx="${x}" cy="${y}" r="${r}" fill="#fdf6d8"/>` : `<path class="lit" d="M${x} ${y - r}A${r} ${r} 0 0 ${wax ? 1 : 0} ${x} ${y + r}A${f1(rx * 10) / 10} ${r} 0 0 ${wax === thin ? 0 : 1} ${x} ${y - r}Z" fill="#fdf6d8"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#5b5149" stroke="${INK}" stroke-width="2"/>${lit}`;
};
export const moonFace = (phase: number): string => svg(150, `<rect x="90" y="8" width="160" height="134" fill="#2f2a33" rx="8"/>` + moon(170, 75, 50, phase));
/** 從北極上空往下看：地球在中間，月球在 at（每格 45 度，0 是朝向太陽，逆時針算）；named 是要寫名字的位置 */
export function orbit(sun: 'left' | 'right', named: readonly { at: number; name: string }[]): string {
  const cx = 170, cy = 95, r = 66, s = sun === 'right' ? 1 : -1, x = (k: number) => cx + s * r * Math.cos((k * Math.PI) / 4), y = (k: number) => cy - s * r * Math.sin((k * Math.PI) / 4), side = sun === 'right' ? 326 : 14;
  const half = (a: number, b: number, q: number) => `<circle cx="${f1(a)}" cy="${f1(b)}" r="${q}" fill="#fdf6d8" stroke="${INK}" stroke-width="1.500"/><path d="M${f1(a)} ${f1(b - q)}A${q} ${q} 0 0 ${s === 1 ? 0 : 1} ${f1(a)} ${f1(b + q)}Z" fill="${INK}"/>`;
  return svg(190, `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="1.200" stroke-dasharray="5 4"/>` + half(cx, cy, 15) + label(cx, cy + 34, '地球', { size: 14 }) + [40, 95, 150].map((v) => arrow(side, v, side - s * 46, v, 3, RED)).join('') + label(side - s * 22, 24, '太陽光', { size: 14 })
    + named.map(({ at, name }) => half(x(at), y(at), 9) + label(cx + (x(at) - cx) * 1.32, cy + (y(at) - cy) * 1.29 + 6, name, { bold: true })).join(''));
}

// ── 機械 ─────────────────────────────────

/** 槓桿：side -1 左邊、1 右邊，at 是第幾格，text 寫在重物上 */
export function lever(loads: readonly { side: 1 | -1; at: number; text: string }[]): string {
  const x = (n: number) => 170 + n * 26, y = 56;
  return svg(166, `<polygon points="170,${y + 6} 150,150 190,150" fill="${SAND}" stroke="${INK}" stroke-width="2"/>` + box(8, y - 5, 324, 10, '#c9a06a', 2) + [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].map((n) => line(x(n), y - 5, x(n), y + 5, 2) + label(x(n), y - 14, `${Math.abs(n)}`, { size: 14 })).join('')
    + loads.map(({ side, at, text }) => { const c = x(side * at), w = Math.max(24, wide(text) + 6); return line(c, y + 5, c, y + 30, 2, ' class="rope"') + box(c - w / 2, y + 30, w, 26, PAPER, 2) + label(c, y + 49, text, { bold: true }); }).join('') + label(170, 19, '格', { size: 14 }) + label(40, 160, '左邊', { size: 14 }) + label(300, 160, '右邊', { size: 14 }));
}
/** 一排咬在一起的齒輪；大小照齒數，第一個畫轉動的方向 */
export function gears(teeth: readonly number[], names: readonly string[], clockwise: boolean): string {
  const total = teeth.reduce((a, b) => a + b, 0), k = Math.min(300 / (2 * total), 62 / Math.max(...teeth)), y = 88;
  let x = 170 - total * k;
  return svg(182, teeth.map((t, i) => {
    const r = t * k, c = x + r; x += r * 2;
    const turn = i ? '' : `<path d="M${f1(c - 16)} 18Q${f1(c)} 4 ${f1(c + 16)} 18" fill="none" stroke="${RED}" stroke-width="3"/>` + (clockwise ? arrow(c + 11, 13, c + 20, 24, 3, RED) : arrow(c - 11, 13, c - 20, 24, 3, RED));
    return `<circle cx="${f1(c)}" cy="${y}" r="${f1(r)}" fill="${i % 2 ? '#dcc48d' : '#fbf6e8'}" stroke="${INK}" stroke-width="5" stroke-dasharray="4 3"/>` + label(c, y + 6, names[i]!, { bold: true }) + label(c, 172, `${t} 齒`, { size: 14 }) + turn;
  }).join(''));
}

// ── 曲線圖、箭頭圖、格子圖 ────────────────

export interface Ring { cx: number; cy: number; rx: number; ry: number; h: number }
/** 五圈套在一起的線，由外往內；side 1 時中心偏右，右邊的線比較密 */
export const nested = (side: 1 | -1, height: (i: number) => number): Ring[] => Array.from({ length: 5 }, (_, i) => ({ cx: 170 + side * i * 19, cy: 94, rx: 152 - i * 29, ry: 84 - i * 17, h: height(i) }));
/** 圈上的一點，角度順時針量 */
export const onRing = (e: Ring, angle: number): { x: number; y: number } => ({ x: e.cx + e.rx * Math.cos(angle), y: e.cy + e.ry * Math.sin(angle) });
/** 第 i 圈和第 i+1 圈中間的點，gap 是兩圈在這裡隔多寬 */
export const amid = (list: readonly Ring[], i: number, angle: number): { x: number; y: number; gap: number } => { const [p, q] = [onRing(list[i]!, angle), onRing(list[i + 1]!, angle)]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, gap: Math.hypot(p.x - q.x, p.y - q.y) }; };
/** 四個疏密不同的方向；最密（或最疏）的一定差得很明顯，否則回傳 null */
export function uneven(r: { mix<T>(l: readonly T[]): T[] }, list: readonly Ring[], tight: boolean): { spots: { x: number; y: number }[]; at: number } | null {
  const dense = list[4]!.cx > list[0]!.cx ? 0 : Math.PI, spots = r.mix([dense, Math.PI / 2, -Math.PI / 2, dense + Math.PI + 0.6, dense + Math.PI - 0.6]).slice(0, 4).map((a) => amid(list, 1, a)), gaps = spots.map((s) => s.gap), sorted = [...gaps].sort((a, b) => a - b), at = gaps.indexOf(tight ? sorted[0]! : sorted[3]!);
  return (tight ? sorted[1]! / sorted[0]! : sorted[3]! / sorted[2]!) < 1.45 ? null : { spots, at };
}
/** 等高線或等壓線：由外往內的圈，數字寫在圈上 */
export function rings(list: readonly Ring[], marks: readonly { name: string; x: number; y: number }[], unit: string): string {
  // 數字寫在線比較疏的那一邊
  const side = list[list.length - 1]!.cx > list[0]!.cx ? -1 : 1;
  return svg(188, `<rect x="4" y="4" width="332" height="180" fill="#fbf6e8" stroke="${INK}" stroke-width="2"/>` + list.map((e) => `<ellipse cx="${f1(e.cx)}" cy="${f1(e.cy)}" rx="${f1(e.rx)}" ry="${f1(e.ry)}" fill="none" stroke="${INK}" stroke-width="1.800"/>`).join('')
    + list.map((e) => { const x = e.cx + e.rx * side, y = e.cy; return `<rect x="${f1(x - wide(`${e.h}`, 14) / 2 - 1)}" y="${f1(y - 7)}" width="${f1(wide(`${e.h}`, 14) + 2)}" height="14" fill="#fbf6e8"/>` + label(x, y + 5, `${e.h}`, { size: 14 }); }).join('') + marks.map((m) => label(m.x, m.y - 7, m.name, { bold: true }).replace('<text ', '<text stroke="#fbf6e8" stroke-width="5" paint-order="stroke" ') + dot(m.x, m.y, 3.5, RED)).join('') + label(330, 178, unit, { size: 14, anchor: 'end' }));
}

/** 食物網：箭頭由被吃的指向吃牠的 */
export function web(nodes: readonly { name: string; x: number; y: number }[], links: readonly (readonly [string, string])[]): string {
  const at = (n: string) => nodes.find((v) => v.name === n)!;
  return svg(188, links.map(([from, to]) => { const a = at(from), b = at(to), t = Math.atan2(b.y - a.y, b.x - a.x), cut = (n: string) => Math.min(17 / Math.abs(Math.sin(t) || 1e-6), (wide(n) / 2 + 9) / Math.abs(Math.cos(t) || 1e-6)); return arrow(a.x + cut(from) * Math.cos(t), a.y + cut(from) * Math.sin(t), b.x - cut(to) * Math.cos(t), b.y - cut(to) * Math.sin(t), 2); }).join('')
    + nodes.map(({ name, x, y }) => box(x - wide(name) / 2 - 6, y - 14, wide(name) + 12, 28, SAND) + label(x, y + 6, name, { bold: true })).join(''));
}
/** 兩張並排的土地利用圖，每格寫一個字 */
export function lands(maps: readonly { name: string; cells: readonly string[] }[], cols = 5): string {
  const s = 30, FILL: Record<string, string> = { 田: '#f0e2bd', 林: '#c3cfae', 屋: '#dfb8a6', 廠: '#c4bfc9', 塘: '#b9cfda' };
  return svg(28 + (s * maps[0]!.cells.length) / cols + 8, maps.map((m, k) => label(83 + k * 174, 20, m.name, { bold: true }) + m.cells.map((c, i) => { const x = 8 + k * 174 + (i % cols) * s, y = 28 + Math.floor(i / cols) * s; return box(x, y, s, s, FILL[c], 1) + label(x + s / 2, y + 21, c); }).join('')).join(''));
}
/** 經緯線：直線是經度、橫線是緯度，記號在交點上；cell 是格子上可以有的路徑 */
export function graticule(lon: readonly string[], lat: readonly string[], marks: readonly { name: string; c: number; r: number }[]): string {
  const x = (c: number) => 74 + (c * 236) / (lon.length - 1), y = (r: number) => 40 + (r * 128) / (lat.length - 1);
  return svg(186, lon.map((t, i) => line(x(i), 26, x(i), 178, 1) + label(x(i), 18, t, { size: 14 })).join('') + lat.map((t, i) => line(56, y(i), 324, y(i), 1) + label(52, y(i) + 5, t, { size: 14, anchor: 'end' })).join('') + marks.map((m) => dot(x(m.c), y(m.r), 5, RED) + label(x(m.c) + 15, y(m.r) - 6, m.name, { bold: true })).join(''));
}
/** 方格上的路徑：storm 是每隔一段時間的位置，spots 是地名；一格的大小寫在題目裡 */
export function track(storm: readonly { c: number; r: number; text: string }[], spots: readonly { name: string; c: number; r: number }[]): string {
  const s = 26, x = (c: number) => 12 + c * s, y = (r: number) => 14 + r * s;
  return svg(184, Array.from({ length: 11 }, (_, i) => line(x(i), y(0), x(i), y(6), 0.6)).join('') + Array.from({ length: 7 }, (_, i) => line(x(0), y(i), x(10), y(i), 0.6)).join('') + storm.slice(1).map((p, i) => line(x(storm[i]!.c), y(storm[i]!.r), x(p.c), y(p.r), 2.5, ' stroke-dasharray="5 4"', RED)).join('')
    + storm.map((p) => dot(x(p.c), y(p.r), 5, RED) + tag(x(p.c), y(p.r) + 22, p.text)).join('') + spots.map((p) => box(x(p.c) - 5, y(p.r) - 5, 10, 10, INK) + tag(x(p.c), y(p.r) - 10, p.name)).join('') + north(310, 60, '北'));
}
/** 雨溫圖：長條是雨量（左邊的數字），折線是氣溫（右邊的數字） */
export function climate(rain: readonly number[], temp: readonly number[]): string {
  const x0 = 40, y0 = 150, u = 29, g = 21.5, x = (i: number) => x0 + g * (i + 0.5), yr = (v: number) => y0 - (v / 100) * u, yt = (v: number) => y0 - (v / 10) * u;
  return svg(188, label(4, 18, '雨量（毫米）', { size: 14, anchor: 'start' }) + label(336, 18, '氣溫（度）', { size: 14, anchor: 'end' }) + [0, 1, 2, 3, 4].map((n) => line(x0, y0 - n * u, x0 + g * 12, y0 - n * u, n ? 0.7 : 2) + label(x0 - 4, y0 - n * u + 5, `${n * 100}`, { size: 14, anchor: 'end' }) + label(x0 + g * 12 + 4, y0 - n * u + 5, `${n * 10}`, { size: 14, anchor: 'start' })).join('')
    + rain.map((v, i) => `<rect class="rain" x="${f1(x(i) - 7)}" y="${f1(yr(v))}" width="14" height="${f1(y0 - yr(v))}" fill="#a9c3d1" stroke="${BLUE}" stroke-width="1"/>`).join('') + `<polyline points="${temp.map((v, i) => `${f1(x(i))},${f1(yt(v))}`).join(' ')}" fill="none" stroke="${RED}" stroke-width="3"/>` + temp.map((v, i) => dot(x(i), yt(v), 3, RED)).join('')
    + rain.map((_, i) => label(x(i), 168, `${i + 1}`, { size: 14 })).join('') + label(336, 184, '月份', { size: 14, anchor: 'end' }));
}
/** 顯微鏡的視野：東西在圓圈裡偏向哪一邊 */
export function field(to: Dir): string {
  const [dx, dy] = heading(to), x = 170, y = 90;
  return svg(180, `<circle cx="${x}" cy="${y}" r="80" fill="#fbf6e8" stroke="${INK}" stroke-width="3"/>` + line(x - 80, y, x + 80, y, 0.8) + line(x, y - 80, x, y + 80, 0.8) + `<ellipse class="cell" cx="${f1(x + dx * 50)}" cy="${f1(y + dy * 50)}" rx="15" ry="11" fill="#c3cfae" stroke="${INK}" stroke-width="2"/>` + dot(x + dx * 50, y + dy * 50, 3));
}

// ── 族譜 ─────────────────────────────────

export interface Person { name: string; man: boolean; x: number; row: 0 | 1 | 2 }
/** 族譜：方框是男生、圓框是女生；橫線連著夫妻，往下的線連著孩子，由左到右從大到小 */
export function family(people: readonly Person[], couples: readonly (readonly [string, string])[], children: readonly { of: readonly string[]; kids: readonly string[] }[]): string {
  const at = (n: string) => people.find((p) => p.name === n)!, y = (row: number) => 24 + row * 68;
  return svg(188, couples.map(([a, b]) => line(at(a).x, y(at(a).row), at(b).x, y(at(b).row), 3, ' class="pair"')).join('')
    + children.map(({ of, kids }) => { const top = y(at(of[0]!).row), x = of.reduce((s, n) => s + at(n).x, 0) / of.length, bar = top + 34, xs = [x, ...kids.map((k) => at(k).x)]; return line(x, of.length > 1 ? top : top + 15, x, bar, 2, ' class="down"') + line(Math.min(...xs), bar, Math.max(...xs), bar, 2, ' class="bar"') + kids.map((k) => line(at(k).x, bar, at(k).x, y(at(k).row) - 15, 2, ' class="kid"')).join(''); }).join('')
    + people.map((p) => (p.man ? `<rect x="${p.x - 20}" y="${y(p.row) - 15}" width="40" height="30" fill="${SAND}" stroke="${INK}" stroke-width="2"/>` : `<ellipse cx="${p.x}" cy="${y(p.row)}" rx="23" ry="16" fill="#f3d9d0" stroke="${INK}" stroke-width="2"/>`) + label(p.x, y(p.row) + 6, p.name)).join(''));
}
