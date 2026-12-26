/**
 * 程式出題用的附圖（純函式，回傳 SVG 原始碼）。
 * 畫布一律 340 寬、最高 190，和手機上的顯示大小相同，所以圖上的字級就是看到的字級：正文 16，最小 14。
 * 圖以 <img> 載入：不用腳本、外部連結與 href；花樣與文字一起分辨，不只靠顏色。
 */
export const INK = '#33251a', PAPER = '#f7efdb', RED = '#a33b2c', BLUE = '#2f5f82', SAND = '#e6d3a8', ROAD = '#d9c59a';
const W = 340;
export type Dir = '北' | '東北' | '東' | '東南' | '南' | '西南' | '西' | '西北';
/** 順時針八方位，每一格 45 度 */
export const DIRS: readonly Dir[] = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
/** 從某方位順時針轉幾格 */
export const turn = (d: Dir, steps: number): Dir => DIRS[(((DIRS.indexOf(d) + steps) % 8) + 8) % 8]!;

export const f1 = (n: number): number => Math.round(n * 10) / 10;
/** 字串大約多寬：中文一個字寬，數字與英文約六成 */
export const wide = (s: string, size = 16): number => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0x2000 ? size : size * 0.6), 0);
interface Ink { size?: number; anchor?: 'start' | 'middle' | 'end'; fill?: string; bold?: boolean }
export const label = (x: number, y: number, s: string, { size = 16, anchor = 'middle', fill = INK, bold = false }: Ink = {}): string =>
  `<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}"${bold ? ' font-weight="bold"' : ''}>${s}</text>`;
export const line = (x1: number, y1: number, x2: number, y2: number, w = 2, more = '', color = INK): string => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${color}" stroke-width="${w}"${more}/>`;
export const box = (x: number, y: number, w: number, h: number, fill = 'none', sw = 1.5): string => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
export const dot = (x: number, y: number, r = 5, fill = INK): string => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="1.500"/>`;
export const arrow = (x1: number, y1: number, x2: number, y2: number, w = 3, color = INK): string => {
  const a = Math.atan2(y2 - y1, x2 - x1), at = (t: number) => `${f1(x2 - 13 * Math.cos(a + t))},${f1(y2 - 13 * Math.sin(a + t))}`;
  return `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2 - 8 * Math.cos(a))}" y2="${f1(y2 - 8 * Math.sin(a))}" stroke="${color}" stroke-width="${w}"/><polygon points="${f1(x2)},${f1(y2)} ${at(0.45)} ${at(-0.45)}" fill="${color}"/>`;
};
export const svg = (h: number, body: string, defs = ''): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" font-family="sans-serif">${defs ? `<defs>${defs}</defs>` : ''}<rect width="${W}" height="${h}" fill="${PAPER}"/>${body}</svg>`;

/** 花樣：地層與高度分區用，黑白也分得出來 */
const PATTERNS = {
  plain: `<rect width="12" height="12" fill="#fbf6e8"/>`,
  dots: `<rect width="12" height="12" fill="#f0e2bd"/><circle cx="3" cy="3" r="1.500" fill="${INK}"/><circle cx="9" cy="9" r="1.500" fill="${INK}"/>`,
  slant: `<rect width="12" height="12" fill="#dcc48d"/><path d="M-2 14L14 -2" stroke="${INK}" stroke-width="1.400"/>`,
  brick: `<rect width="12" height="12" fill="#c9a06a"/><path d="M0 1H12M0 7H12M3 1V7M9 7V13" stroke="${INK}" stroke-width="1.200"/>`,
  cross: `<rect width="12" height="12" fill="#b98f73"/><path d="M0 0L12 12M12 0L0 12" stroke="${INK}" stroke-width="1.300"/>`,
  wave: `<rect width="12" height="12" fill="#d8dcc4"/><path d="M0 4q3 -4 6 0t6 0M0 10q3 -4 6 0t6 0" fill="none" stroke="${INK}" stroke-width="1.200"/>`,
};
export type Pattern = keyof typeof PATTERNS;
const defs = (names: readonly Pattern[]): string => [...new Set(names)].map((n) => `<pattern id="p-${n}" width="12" height="12" patternUnits="userSpaceOnUse">${PATTERNS[n]}</pattern>`).join('');
const fillOf = (n: Pattern): string => `url(#p-${n})`;
/** 花樣上的字要有底才看得清楚 */
export const tag = (x: number, y: number, s: string): string => `<rect x="${f1(x - wide(s) / 2 - 3)}" y="${f1(y - 15)}" width="${f1(wide(s) + 6)}" height="20" fill="${PAPER}" rx="4"/>${label(x, y, s, { bold: true })}`;

/** 表格：第一列是欄名，第一欄是列名 */
export function table(rows: readonly (readonly (string | number)[])[], title = ''): string {
  const cols = rows[0]!.length, need = Array.from({ length: cols }, (_, c) => Math.max(...rows.map((r) => wide(`${r[c]}`))) + 10);
  const total = need.reduce((a, b) => a + b, 0), size = total > W - 8 ? 14 : 16, k = (W - 8) / total, top = title ? 26 : 4;
  const rh = Math.min(32, Math.floor((186 - top) / rows.length)), at = need.map((_, c) => 4 + need.slice(0, c).reduce((a, b) => a + b, 0) * k);
  const h = top + rh * rows.length + 4;
  return svg(h, (title ? label(W / 2, 19, title, { bold: true }) : '') + box(4, top, W - 8, rh, SAND) + rows.map((r, i) =>
    (i ? line(4, top + rh * i, W - 4, top + rh * i, 1) : '') + r.map((s, c) => label(at[c]! + need[c]! * k / 2, top + rh * i + rh / 2 + 6, `${s}`, { size, bold: i === 0 || c === 0 })).join('')).join('')
    + at.slice(1).map((x) => line(x, top, x, h - 4, 1)).join('') + box(4, top, W - 8, h - 4 - top));
}

/** 直立的溫度計：每 10 小格寫一個數字，step 是一小格幾度 */
export function thermometers(list: readonly { name: string; at: number; from: number; step: number }[]): string {
  const y0 = 146, tick = 6.6, gap = W / list.length;
  return svg(190, list.map((t, i) => {
    const x = gap * i + gap / 2, y = (n: number) => y0 - n * tick, top = y((t.at - t.from) / t.step);
    return label(x - 36, 22, '度', { size: 14 }) + box(x - 6, y(20) - 6, 12, 20 * tick + 12, '#fffdf6') + `<rect x="${f1(x - 4)}" y="${f1(top)}" width="8" height="${f1(y0 + 8 - top)}" fill="${RED}"/>` + dot(x, y0 + 12, 10, RED)
      + Array.from({ length: 21 }, (_, n) => line(x + 8, y(n), x + (n % 10 === 0 ? 24 : n % 5 === 0 ? 19 : 14), y(n), n % 10 === 0 ? 2 : 1.2) + (n % 10 === 0 ? label(x + 28, y(n) + 6, `${t.from + n * t.step}`, { anchor: 'start' }) : '')).join('')
      + label(x, 184, t.name, { bold: true });
  }).join(''));
}

/** 指北的箭頭：up 是圖的上方所代表的方位 */
export const north = (x: number, y: number, up: Dir): string => {
  const a = (-DIRS.indexOf(up) * Math.PI) / 4 - Math.PI / 2, r = 17;
  return arrow(x - r * Math.cos(a), y - r * Math.sin(a), x + r * Math.cos(a), y + r * Math.sin(a)) + label(x + 28 * Math.cos(a), y + 28 * Math.sin(a) + 6, '北', { bold: true });
};
/** 方位在圖上的位移（單位長度），up 是圖的上方 */
export const heading = (d: Dir, up: Dir = '北'): [number, number] => {
  const a = ((DIRS.indexOf(d) - DIRS.indexOf(up)) * Math.PI) / 4 - Math.PI / 2;
  return [Math.cos(a), Math.sin(a)];
};

/** 旗子被風吹的方向（從上往下看）；up 是圖的上方 */
export function flag(to: Dir, up: Dir = '北'): string {
  const [dx, dy] = heading(to, up), x = 130, y = 88, at = (t: number, side: number) => `${f1(x + dx * t - dy * side)} ${f1(y + dy * t + dx * side)}`;
  return svg(176, dot(x, y, 7) + `<path d="M${at(0, -13)}Q${at(20, -21)} ${at(40, -11)}T${at(78, 0)}Q${at(60, 14)} ${at(40, 12)}T${at(0, 13)}Z" fill="${RED}" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"/>` + label(x - dx * 26, y - dy * 26 + 6, '旗桿', { size: 14 }) + north(280, 88, up));
}
/** 竿子與影子（從上往下看） */
export function shadow(to: Dir, up: Dir = '北', long = 66): string {
  const [dx, dy] = heading(to, up), x = 130, y = 88;
  return svg(176, `<line x1="${x}" y1="${y}" x2="${f1(x + dx * long)}" y2="${f1(y + dy * long)}" stroke="#7d6a55" stroke-width="10"/>` + dot(x, y, 8, PAPER) + label(x - dx * 26, y - dy * 26 + 6, '竿子', { size: 14 }) + label(x + dx * long * 0.6 - dy * 28, y + dy * long * 0.6 + dx * 20 + 6, '影子', { size: 14 }) + north(280, 88, up));
}

/** 三乘三的地圖，格子裡寫地名；up 是圖的上方 */
export function places(cells: readonly (string | null)[], up: Dir = '北'): string {
  return svg(180, box(6, 6, 252, 168, '#fbf6e8') + cells.map((s, i) => (s ? `<rect x="${f1(48 + (i % 3) * 84 - wide(s) / 2 - 6)}" y="${20 + Math.floor(i / 3) * 56}" width="${f1(wide(s) + 12)}" height="28" rx="5" fill="${SAND}" stroke="${INK}" stroke-width="1.500"/>` + label(48 + (i % 3) * 84, 40 + Math.floor(i / 3) * 56, s) : '')).join('') + north(300, 60, up));
}
export const COLS = ['A', 'B', 'C', 'D', 'E', 'F'];
/** 有座標的方格圖：英文字母是直行，數字由下往上 */
export function squares(marks: readonly { name: string; c: number; r: number }[], rows = 5): string {
  const x0 = 24, y0 = 162, w = 44, h = 31;
  return svg(188, Array.from({ length: COLS.length * rows }, (_, i) => box(x0 + (i % 6) * w, y0 - h - Math.floor(i / 6) * h, w, h, '#fbf6e8', 1)).join('')
    + COLS.map((c, i) => label(x0 + i * w + w / 2, 180, c, { bold: true })).join('') + Array.from({ length: rows }, (_, r) => label(12, y0 - r * h - h / 2 + 6, `${r + 1}`, { bold: true })).join('')
    + marks.map((m) => label(x0 + m.c * w + w / 2, y0 - m.r * h - h / 2 + 6, m.name)).join('') + north(314, 60, '北'));
}
/** 街道圖：縱橫的路，路口可以有地名 */
export function streets(marks: readonly { name: string; c: number; r: number }[], up: Dir = '北', cols = 5, rows = 4): string {
  const at = (c: number, r: number): [number, number] => [30 + c * 58, 162 - r * 46];
  return svg(186, Array.from({ length: cols }, (_, c) => line(at(c, 0)[0], at(c, 0)[1], at(c, rows - 1)[0], at(c, rows - 1)[1], 9, '', ROAD)).join('') + Array.from({ length: rows }, (_, r) => line(...at(0, r), ...at(cols - 1, r), 9, '', ROAD)).join('')
    + Array.from({ length: cols * rows }, (_, i) => { const [x, y] = at(i % cols, Math.floor(i / cols)); return dot(x, y, 3.5); }).join('')
    + marks.map((m) => { const [x, y] = at(m.c, m.r); return `<rect x="${f1(x - wide(m.name) / 2 - 3)}" y="${y - 12}" width="${f1(wide(m.name) + 6)}" height="24" rx="4" fill="${PAPER}" stroke="${INK}" stroke-width="1.500"/>` + label(x, y + 6, m.name); }).join('') + north(310, 60, up));
}

const magnet = (x: number, y: number, left: string, w = 74, h = 30): string => {
  const cell = (at: number, s: string) => box(at, y, w / 2, h, s === 'N' ? '#e2b3a6' : s === 'S' ? '#b9cbd6' : '#fbf6e8') + label(at + w / 4, y + h / 2 + 6, s, { bold: true });
  return cell(x, left[0]!) + cell(x + w / 2, left[1]!);
};
/** 四組磁鐵，每組兩根，例如 ['NS', 'SN'] */
export function pairs(list: readonly (readonly [string, string])[]): string {
  return svg(144, list.map(([a, b], i) => { const x = 6 + (i % 2) * 168, y = 30 + Math.floor(i / 2) * 72; return box(x - 2, y - 26, 164, 64, '#fbf6e8') + label(x + 80, y - 8, `${'甲乙丙丁'[i]}組`, { bold: true }) + magnet(x + 4, y, a, 66) + magnet(x + 90, y, b, 66); }).join(''));
}
/** 一排磁鐵；apart[i] 表示第 i 根和下一根互相推開。空白的一端寫編號 */
export function rowOfMagnets(ends: readonly string[], apart: readonly boolean[]): string {
  const gap = 24, n = ends.length, far = apart.filter(Boolean).length * gap, w = Math.min(82, Math.floor((316 - far) / n / 2) * 2), full = n * w + far;
  let x = (W - full) / 2;
  return svg(82, `<path d="M6 40V64H334V40" fill="none" stroke="${INK}" stroke-width="3"/>` + ends.map((e, i) => { const out = magnet(x, 26, e, w, 34); x += w + (apart[i] ? gap : 0); return out; }).join(''));
}

/** 每秒記一次位置的腳印圖；每列從左邊出發 */
export function tracks(list: readonly { name: string; at: readonly number[] }[], unit = ''): string {
  return svg(182, list.map(({ name, at }, i) => { const y = 24 + i * 40; return label(16, y + 6, name, { bold: true }) + line(36, y, 330, y, 1.5) + at.map((v) => dot(36 + v, y, 5, RED)).join(''); }).join('') + label(36, 176, '出發', { size: 14 }) + (unit ? label(330, 176, unit, { size: 14, anchor: 'end' }) : ''));
}

/** 直角座標：左邊是數量，下面是項目；kind 決定畫長條或折線 */
export function chart(kind: 'bar' | 'line', names: readonly (string | number)[], values: readonly number[], step: number, unit: string, under = ''): string {
  const top = Math.ceil(Math.max(...values) / step), x0 = 44, y0 = 144, uy = Math.min(24, 114 / top), gap = (W - x0 - (kind === 'bar' ? 14 : 40)) / (kind === 'bar' ? names.length : names.length - 1), y = (v: number) => y0 - (v / step) * uy;
  const x = (i: number) => (kind === 'bar' ? x0 + gap * (i + 0.5) : x0 + 16 + gap * i), many = names.length > 8;
  return svg(188, label(4, 18, unit, { size: 14, anchor: 'start' }) + Array.from({ length: top + 1 }, (_, n) => line(x0, y(n * step), W - 10, y(n * step), n ? 0.7 : 2) + label(x0 - 5, y(n * step) + 5, `${n * step}`, { size: 14, anchor: 'end' })).join('')
    + line(x0, y0, x0, y(top * step) - 4) + (kind === 'bar'
      ? values.map((v, i) => `<rect x="${f1(x(i) - gap * 0.32)}" y="${f1(y(v))}" width="${f1(gap * 0.64)}" height="${f1(y0 - y(v))}" fill="${BLUE}"/>`).join('')
      : `<polyline points="${values.map((v, i) => `${f1(x(i))},${f1(y(v))}`).join(' ')}" fill="none" stroke="${BLUE}" stroke-width="3"/>` + values.map((v, i) => dot(x(i), y(v), 4.5, BLUE)).join(''))
    + names.map((n, i) => label(x(i), y0 + 18, `${n}`, { size: many ? 14 : 15 })).join('') + (under ? label(W - 10, 182, under, { size: 14, anchor: 'end' }) : ''));
}

/** 高度角：side 是星星在圖的左邊或右邊，角度從地平線量起 */
export function altitude(deg: number, side: 'left' | 'right', facing: string): string {
  const cx = 170, cy = 156, r = 124, s = side === 'left' ? -1 : 1, at = (d: number, k: number): [number, number] => [cx + s * k * Math.cos((d * Math.PI) / 180), cy - k * Math.sin((d * Math.PI) / 180)];
  const [sx, sy] = at(deg, r - 26), star = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? 4.5 : 11; return `${f1(sx + k * Math.cos(a))},${f1(sy + k * Math.sin(a))}`; }).join(' ');
  return svg(188, line(20, cy, 320, cy, 2.5) + Array.from({ length: 10 }, (_, i) => line(...at(i * 10, r), ...at(i * 10, r - (i % 3 ? 7 : 12)), i % 3 ? 1.3 : 2.2)).join('')
    + `<path d="M${f1(cx + s * r)} ${cy}A${r} ${r} 0 0 ${s === 1 ? 0 : 1} ${cx} ${cy - r}" fill="none" stroke="${INK}" stroke-width="1.500"/>` + [0, 30, 60, 90].map((d) => { const [x, y] = at(d, r + 17); return label(d === 0 ? x - s * 8 : x, d === 0 ? y + 20 : y + 6, `${d}`, { size: 15 }); }).join('')
    + line(cx, cy, sx, sy, 1.6, ' stroke-dasharray="6 4"') + `<polygon points="${star}" fill="${RED}"/>` + dot(cx, cy, 5) + label(cx, 180, facing));
}

/** 四條弦：長度不同 */
export const strings = (long: readonly number[]): string => svg(166, long.map((l, i) => { const y = 24 + i * 38; return label(18, y + 6, '甲乙丙丁'[i]!, { bold: true }) + box(40, y - 10, 8, 20, SAND) + box(40 + l, y - 10, 8, 20, SAND) + line(48, y, 40 + l, y, 3); }).join(''));
/** 四個一樣的瓶子：水的高度 0–1 */
export const bottles = (water: readonly number[]): string => svg(172, water.map((w, i) => {
  const x = 22 + i * 78, h = 104 * w;
  return `<rect class="water" x="${x + 3}" y="${f1(139 - h)}" width="50" height="${f1(h)}" fill="#a9c3d1"/>` + line(x + 3, 139 - h, x + 53, 139 - h, 2) + `<path d="M${x + 19} 6V22Q${x + 1.5} 28 ${x + 1.5} 40V140H${x + 54.5}V40Q${x + 54.5} 28 ${x + 37} 22V6" fill="none" stroke="${INK}" stroke-width="2.500"/>` + label(x + 28, 163, '甲乙丙丁'[i]!, { bold: true });
}).join(''));

/** 分類檢索圖：第一問、左右兩個第二問、四個結果 */
export function keyTree(first: string, second: readonly [string, string], leaf: readonly string[]): string {
  const node = (x: number, y: number, s: string) => box(x - wide(s) / 2 - 7, y, wide(s) + 14, 28, SAND) + label(x, y + 20, s), xs = [44, 128, 212, 296];
  const yes = (x1: number, y1: number, x2: number, y2: number, s: string) => line(x1, y1, x2, y2) + `<rect x="${f1((x1 + x2) / 2 - 9)}" y="${f1((y1 + y2) / 2 - 10)}" width="18" height="20" fill="${PAPER}"/>` + label((x1 + x2) / 2, (y1 + y2) / 2 + 6, s, { size: 15 });
  return svg(184, yes(170, 32, 86, 72, '是') + yes(170, 32, 254, 72, '否') + yes(86, 100, xs[0]!, 146, '是') + yes(86, 100, xs[1]!, 146, '否') + yes(254, 100, xs[2]!, 146, '是') + yes(254, 100, xs[3]!, 146, '否')
    + node(170, 4, first) + node(86, 72, second[0]) + node(254, 72, second[1]) + leaf.map((s, i) => label(xs[i]!, 166, s, { bold: true })).join(''));
}

/** 地層剖面：每一處由上到下的花樣與名稱；cut 是被紅線切過的層數（由下往上數） */
export function strata(sites: readonly { name: string; beds: readonly { fill: Pattern; tag: string }[]; cut?: number }[]): string {
  const w = sites.length === 1 ? 250 : 140, all = sites.flatMap((s) => s.beds.map((b) => b.fill));
  return svg(188, sites.map((s, i) => {
    const x = sites.length === 1 ? 45 : 18 + i * 164, h = Math.min(38, 156 / s.beds.length), y0 = 26;
    const cut = s.cut ? `<path d="M${x + w * 0.74} ${y0 + h * s.beds.length}L${f1(x + w * 0.74 + 16)} ${f1(y0 + h * (s.beds.length - s.cut))}" stroke="${RED}" stroke-width="9"/>` : '';
    return label(x + w / 2, 18, s.name, { bold: true }) + s.beds.map((b, j) => `<rect x="${x}" y="${f1(y0 + j * h)}" width="${w}" height="${f1(h)}" fill="${fillOf(b.fill)}" stroke="${INK}" stroke-width="2"/>` + (b.tag ? tag(x + w * (s.cut ? 0.3 : 0.5), y0 + j * h + h / 2 + 6, b.tag) : '')).join('') + cut;
  }).join(''), defs(all));
}

export interface Hill { cx: number; cy: number; rx: number; ry: number; fill: Pattern }
/** 用花樣分高低的地圖：橢圓由低到高疊上去，右邊是圖例 */
export function heights(low: Pattern, hills: readonly Hill[], key: readonly { fill: Pattern; text: string }[], marks: readonly { name: string; x: number; y: number }[], path = ''): string {
  return svg(186, `<rect x="6" y="6" width="216" height="174" fill="${fillOf(low)}" stroke="${INK}" stroke-width="2"/>` + hills.map((h) => `<ellipse cx="${h.cx}" cy="${h.cy}" rx="${h.rx}" ry="${h.ry}" fill="${fillOf(h.fill)}" stroke="${INK}" stroke-width="1.500"/>`).join('')
    + (path ? `<path d="${path}" fill="none" stroke="${RED}" stroke-width="4" stroke-dasharray="9 5"/>` : '') + marks.map((m) => tag(m.x, m.y + 6, m.name)).join('')
    + label(282, 22, '高度（公尺）', { size: 14 }) + key.map((k, i) => `<rect x="230" y="${32 + i * 36}" width="26" height="24" fill="${fillOf(k.fill)}" stroke="${INK}" stroke-width="1.500"/>` + label(260, 50 + i * 36, k.text, { size: 14, anchor: 'start' })).join(''), defs([low, ...hills.map((h) => h.fill), ...key.map((k) => k.fill)]));
}

/** 有比例尺的地圖：一格就是比例尺的長度；路線由格點連成 */
export function scaled(from: string, to: string, points: readonly (readonly [number, number])[], bar: string): string {
  const u = 30, x = (c: number) => 20 + c * u, y = (r: number) => 30 + r * u;
  const [a, b] = [points[0]!, points[points.length - 1]!];
  return svg(188, Array.from({ length: 11 }, (_, i) => line(x(i), y(0), x(i), y(4), 0.6)).join('') + Array.from({ length: 5 }, (_, i) => line(x(0), y(i), x(10), y(i), 0.6)).join('')
    + `<polyline points="${points.map(([c, r]) => `${x(c)},${y(r)}`).join(' ')}" fill="none" stroke="${RED}" stroke-width="5"/>` + [a, b].map(([c, r]) => dot(x(c), y(r), 6)).join('')
    + ([[a, points[1]!, from, b], [b, points[points.length - 2]!, to, a]] as const).map(([p, next, s, far]) => (p[0] === next[0] ? tag(x(p[0]) + (p[0] < far[0] ? -38 : 38), y(p[1]) + 6, s) : tag(x(p[0]), y(p[1]) - 13, s))).join('')
    + line(40, 172, 70, 172, 4) + line(40, 165, 40, 179, 2.5) + line(70, 165, 70, 179, 2.5) + label(82, 178, `＝ ${bar}`, { anchor: 'start' }));
}

/** 交通路線圖：點與連線，線上寫時間；斷掉的路打叉 */
export function network(nodes: Readonly<Record<string, readonly [number, number]>>, links: readonly { a: string; b: string; text: string; cut?: boolean }[]): string {
  return svg(186, links.map(({ a, b, text, cut }) => {
    const [x1, y1] = nodes[a]!, [x2, y2] = nodes[b]!, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return line(x1, y1, x2, y2, 3) + (cut ? `<path d="M${mx - 9} ${my - 9}L${mx + 9} ${my + 9}M${mx + 9} ${my - 9}L${mx - 9} ${my + 9}" stroke="${RED}" stroke-width="5"/>` : `<rect x="${f1(mx - wide(text) / 2 - 3)}" y="${f1(my - 11)}" width="${f1(wide(text) + 6)}" height="22" fill="${PAPER}"/>` + label(mx, my + 6, text));
  }).join('') + Object.entries(nodes).map(([n, [x, y]]) => `<circle cx="${x}" cy="${y}" r="16" fill="${SAND}" stroke="${INK}" stroke-width="2"/>` + label(x, y + 6, n, { bold: true })).join(''));
}

/** 年代線：依年份的遠近排開，名稱上下交錯 */
export function timeline(list: readonly { name: string; year: number | string; at: number }[]): string {
  return svg(150, line(10, 75, 330, 75, 3) + list.map((e, i) => { const x = 40 + e.at * 260, up = i % 2 === 0; return line(x, 75, x, up ? 52 : 98, 1.5) + dot(x, 75, 5, RED) + label(x, up ? 24 : 116, e.name) + label(x, up ? 44 : 136, `${e.year}`, { bold: true }); }).join(''));
}
/** 正字計票：一筆一票 */
export function tally(rows: readonly { name: string; n: number }[]): string {
  const strokes: readonly (readonly [number, number, number, number])[] = [[0, 0, 20, 0], [10, 0, 10, 20], [10, 10, 19, 10], [3, 9, 3, 20], [-1, 20, 21, 20]];
  const rh = Math.min(38, 180 / rows.length);
  return svg(rh * rows.length + 8, rows.map(({ name, n }, i) => label(10, 4 + rh * i + rh / 2 + 6, name, { anchor: 'start', bold: true }) + (i ? line(4, 4 + rh * i, 336, 4 + rh * i, 0.8) : '')
    + Array.from({ length: n }, (_, k) => { const [a, b, c, d] = strokes[k % 5]!, x = 92 + Math.floor(k / 5) * 32, y = 4 + rh * i + rh / 2 - 10; return line(x + a, y + b, x + c, y + d, 2.4, ' class="vote"'); }).join('')).join('') + box(4, 4, 332, rh * rows.length));
}

/** 圓形圖：從正上方開始順時針排；text 是圖例上寫的百分率 */
export function pie(list: readonly { name: string; pct: number; text?: string }[]): string {
  const fills = Object.keys(PATTERNS) as Pattern[], cx = 96, cy = 93, r = 82, at = (p: number): string => { const a = (p / 50) * Math.PI - Math.PI / 2; return `${f1(cx + r * Math.cos(a))} ${f1(cy + r * Math.sin(a))}`; };
  let from = 0;
  return svg(186, list.map(({ pct }, i) => { const to = from + pct, d = `M${cx} ${cy}L${at(from)}A${r} ${r} 0 ${pct > 50 ? 1 : 0} 1 ${at(to)}Z`; from = to; return `<path d="${d}" fill="${fillOf(fills[i]!)}" stroke="${INK}" stroke-width="2"/>`; }).join('')
    + list.map(({ name, pct, text }, i) => { const y = 93 + (i - (list.length - 1) / 2) * 34; return `<rect x="196" y="${f1(y - 12)}" width="26" height="24" fill="${fillOf(fills[i]!)}" stroke="${INK}" stroke-width="1.500"/>` + label(230, y + 6, `${name} ${text ?? `${pct}%`}`, { anchor: 'start' }); }).join(''), defs(fills.slice(0, list.length)));
}
