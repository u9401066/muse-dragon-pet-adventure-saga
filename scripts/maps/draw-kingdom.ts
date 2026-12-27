#!/usr/bin/env bun
/**
 * 繪製王國全圖（手繪古地圖風），輸出 SVG。
 * 地點座標唯一來源：src/content/maps/kingdom.json；改地點先改那份資料再重畫。
 * 同時輸出可走動的地形格 src/content/maps/kingdom-terrain.json，圖與碰撞永遠一致。
 * 用法：bun run scripts/maps/draw-kingdom.ts <輸出.svg> [--walk]
 * bun run scripts/maps/draw-kingdom.ts --old-river 只印出故道點列，供比對 kingdom-shape.json。
 * --walk：行走用的底圖，不印地名（地名由遊戲以固定大小疊上去）
 * 轉成 webp 時需安裝「霞鶩文楷 TC」（OFL 授權），做法見 docs/world-map.md。
 */
import { writeFileSync } from 'node:fs';
import K from '../../src/content/maps/kingdom.json';
import { stamp, stampDefs, variant } from './stamps.ts';

type P = [number, number];
const [W, H] = K.size as P;
const INK = '#3a2817';
const PAPER = '#e9d8ae';
const RED = '#8f2d1b';
const SEA = '#cdbf98';

// 固定種子，重畫結果一致
let seed = 20261224;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const r = (a: number, b: number) => a + (b - a) * rnd();
const f = (n: number) => n.toFixed(1);
const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const path = (pts: P[], close = false) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + (close ? 'Z' : '');

/** 中點位移：把控制點變成手繪感的曲折線 */
function rough(pts: P[], amp: number, depth: number, close = false): P[] {
  let cur = close ? [...pts, pts[0]!] : pts;
  for (let d = 0; d < depth; d++, amp *= 0.55) {
    const next: P[] = [cur[0]!];
    for (let i = 1; i < cur.length; i++) {
      const a = cur[i - 1]!, b = cur[i]!, l = dist(a, b) || 1, k = r(-amp, amp) * Math.min(1, l / 40);
      next.push([(a[0] + b[0]) / 2 - ((b[1] - a[1]) / l) * k, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / l) * k], b);
    }
    cur = next;
  }
  return close ? cur.slice(0, -1) : cur;
}
/** Catmull-Rom 取樣，用於河流與道路 */
function curve(pts: P[], n = 12): P[] {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!];
    for (let j = 0; j < n; j++) {
      const t = j / n, q = (k: 0 | 1) =>
        0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
      out.push([q(0), q(1)]);
    }
  }
  return [...out, pts[pts.length - 1]!];
}
function inside(p: P, poly: P[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
const nearLine = (p: P, line: P[], d: number) => line.some((q) => dist(p, q) < d);

// ── 陸地與島嶼 ─────────────────────────────
const land = rough([
  [250, 330], [330, 235], [455, 205], [560, 165], [690, 190], [790, 255], [850, 330], [930, 350], [1010, 345], [1078, 400], [1060, 480],
  [1092, 560], [1075, 660], [1010, 715], [1020, 790], [1085, 870], [1070, 980], [1105, 1090], [1090, 1210], [1050, 1300], [960, 1318],
  [900, 1255], [830, 1210], [760, 1225], [700, 1165], [640, 1135], [560, 1140], [505, 1190], [440, 1250], [340, 1275], [255, 1225],
  [215, 1140], [150, 1090], [95, 1000], [80, 890], [120, 800], [90, 700], [130, 600], [195, 520], [180, 420],
], 26, 4, true);
const isles = [
  rough([[590, 1470], [650, 1448], [710, 1475], [705, 1525], [640, 1548], [585, 1520]], 12, 3, true),
  rough([[760, 1400], [800, 1390], [822, 1418], [790, 1440], [758, 1428]], 8, 3, true),
  rough([[395, 1450], [430, 1438], [448, 1462], [415, 1480]], 7, 3, true),
  rough([[90, 1290], [135, 1275], [150, 1310], [112, 1330]], 8, 3, true),
];
const coasts = [land, ...isles].map((p) => path(p, true)).join('');

// ── 水系：墨水河、灰河新道與故道、湖 ───────────────
const ink = curve(rough([[455, 440], [405, 545], [372, 640], [318, 730], [262, 800], [205, 850], [150, 830], [96, 850]], 10, 1));
const newRiver = curve(rough([[790, 610], [835, 760], [868, 900], [862, 1010], [905, 1075], [985, 1055], [1090, 1040]], 9, 1));
// 兩段故事各有現地證物。故道經過舊渡口的船、東橋斷墩，再向南入海。
// 保持五段中點位移，避免共用亂數種子讓後面的現河、道路與海岸跟著漂移。
const plain = K.regions.find(g => g.id === 'old-riverbed')!.stops;
const [fx, fy] = plain.find(s => s.name === '舊渡口')!.at as P;
const pier = plain.find(s => s.name === '東橋遺址')!.at as P;
const oldBanks = rough([[868, 900], [fx + 1, fy], [893, 990], pier, [900, 1200], [905, 1262]], 7, 1);
oldBanks[1] = [880, 925]; // 分流後向東繞一個彎，與今河錯開
const oldRiver = curve(oldBanks);
const flat = (pts: P[]) => pts.map((p) => p.map((n) => Math.round(n * 10) / 10));
if (process.argv[2] === '--old-river') {
  console.log(JSON.stringify(flat(oldRiver)));
  process.exit(0);
}
const castleRiver = curve(rough([[620, 470], [680, 600], [668, 720], [690, 800], [645, 900], [660, 1010], [630, 1138]], 10, 1));
const lakeStream = curve([[318, 730], [330, 860], [300, 960], [300, 1010]]);
const lake = rough([[235, 1035], [290, 1005], [350, 1022], [372, 1058], [320, 1090], [255, 1082]], 10, 3, true);
// 玻璃匠村立在東岸。沿著進村路西側收回岸線，不能讓湖水淹過村址。
lake.splice(19, 14, ...[[355.2,1034],[352,1039],[345.8,1045],[338.4,1051],[332,1054],[326,1059],[324,1065],[321,1071],[321,1076],[319.2,1082],[316,1086]] as P[]);
const rivers = [ink, newRiver, castleRiver, lakeStream];

// ── 道路：城堡往外，一站一站走深 ─────────────
const at = (o: { at: number[] }) => o.at as unknown as P;
const roads = K.regions.map((g) => {
  const pts: P[] = [at(K.center), ...g.stops.map(at)];
  // 保留舊河原原有的彎和橋位。從舊址走山肩到海角，不用整段重拉曲線。
  if (g.id === 'old-riverbed') {
    const tower = pts.pop()!;
    pts.push([985, 1245]);
    return { id: g.id, pts: curve(rough(pts, 16, 1)).concat([[995,1254],[1007,1262],[1019,1272],[1031,1283],[1040,1290],tower]) };
  }
  return { id: g.id, pts: curve(rough(pts, 16, 1)) };
});
const lanes = [
  curve([at(K.center), at(K.villages[2]!), at(K.villages[0]!)]),
  curve([at(K.center), at(K.practice), at(K.villages[1]!)]),
];
const sites: P[] = [at(K.practice), at(K.finale), ...K.villages.map(at), ...K.regions.flatMap((g) => g.stops.map(at))];
const allRoads = [...roads.map((x) => x.pts), ...lanes];

// ── 地貌符號 ──────────────────────────────
const glyphs: { y: number; s: string }[] = [];
const line = (d: string, w = 1.6, extra = '') => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" ${extra}/>`;

const peaks: [number, number, number, number][] = [];
/** 圖形範圍內若有地點或其地名，就不畫，避免遮住 */
const covers = (x: number, y: number, w: number, h: number) =>
  sites.some(([sx, sy]) => Math.abs(sx - x) < w / 2 + 26 && sy + 26 > y - h && sy - 44 < y);
function mountain(x: number, y: number, w: number, h: number) {
  if (covers(x, y, w * 0.72, h * 0.8)) return;
  peaks.push([x, y, w, h]);
  const pk: P = [x + r(-0.08, 0.08) * w, y - h], L: P = [x - w / 2, y], R: P = [x + w / 2, y];
  const left = rough([L, [x - w * 0.27, y - h * r(0.42, 0.52)], pk], w * 0.06, 2);
  const right = rough([pk, [x + w * 0.2, y - h * r(0.5, 0.62)], R], w * 0.06, 2);
  const ridge = rough([pk, [x + w * 0.05, y - h * 0.62], [x - w * 0.05, y - h * 0.34], [x + w * 0.08, y - h * 0.04]], w * 0.07, 2);
  let s = `<path d="${path([...left, ...right], true)}" fill="${PAPER}"/><path d="${path([...ridge, R, ...right.slice().reverse()], true)}" fill="${INK}" opacity=".2"/>`;
  for (let i = 1; i < 9; i++) {
    const a = ridge[Math.floor((i / 9) * (ridge.length - 1))]!, len = w * r(0.1, 0.26) * (0.4 + i / 9);
    s += line(path([a, [a[0] + len, a[1] + len * r(0.75, 1.15)]].map((p) => [p[0]!, Math.min(p[1]!, y)] as P)), 1.1, 'opacity=".75"');
  }
  for (let i = 0; i < 3; i++) {
    const a = left[Math.floor(r(0.25, 0.8) * (left.length - 1))]!;
    s += line(path([a, [a[0] + w * r(0.03, 0.07), a[1] + h * r(0.1, 0.22)]]), 0.9, 'opacity=".6"');
  }
  const size = w > 95 ? 0 : w > 72 ? 2 : 4; // 高峰、中峰、矮峰各兩款
  glyphs.push({ y, s: stamp(`mountain-${size + 1 + (peaks.length % 2)}`, x, y, w) ?? s + line(path(left), 1.7) + line(path(right), 2.6) + line(path(ridge), 1.2) });
}
function hill(x: number, y: number, w: number) {
  const h = w * r(0.32, 0.42);
  let s = `<path d="M${f(x - w / 2)} ${f(y)}Q${f(x - w * 0.1)} ${f(y - h * 2)} ${f(x + w / 2)} ${f(y)}" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/>`;
  for (let i = 0; i < 5; i++) s += line(`M${f(x + w * (0.08 + i * 0.07))} ${f(y - h * (0.82 - i * 0.16))}l${f(w * 0.05)} ${f(h * 0.3)}`, 0.9, 'opacity=".7"');
  glyphs.push({ y, s: stamp(variant('hill', 3, glyphs.length), x, y, w) ?? s });
}
function tree(x: number, y: number, k: number, pine: boolean) {
  let s = '';
  if (pine) {
    s = `<path d="M${f(x)} ${f(y - 30 * k)}l${f(5 * k)} ${f(10 * k)}l${f(-2 * k)} 0l${f(6 * k)} ${f(11 * k)}h${f(-18 * k)}l${f(6 * k)} ${f(-11 * k)}l${f(-2 * k)} 0Z" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/>`
      + `<path d="M${f(x)} ${f(y - 28 * k)}l${f(8 * k)} ${f(19 * k)}h${f(-7 * k)}Z" fill="${INK}" opacity=".45"/>` + line(`M${f(x)} ${f(y - 9 * k)}v${f(8 * k)}`, 1.6);
  } else {
    const c = (dx: number, dy: number, q: number) => `<circle cx="${f(x + dx * k)}" cy="${f(y + dy * k)}" r="${f(q * k)}"/>`;
    const blob = c(-6, -13, 6.5) + c(6, -13, 6.5) + c(0, -20, 7.5);
    s = line(`M${f(x)} ${f(y - 9 * k)}v${f(9 * k)}`, 2) + `<g fill="${INK}" stroke="${INK}" stroke-width="2.6">${blob}</g><g fill="${PAPER}">${blob}</g>`
      + `<path d="M${f(x + 3 * k)} ${f(y - 25 * k)}q${f(12 * k)} ${f(6 * k)} ${f(7 * k)} ${f(17 * k)}q${f(-7 * k)} ${f(2 * k)} ${f(-6 * k)} ${f(-4 * k)}Z" fill="${INK}" opacity=".38"/>`;
  }
  glyphs.push({ y, s: stamp(pine ? variant('pine', 2, glyphs.length) : variant('oak', 3, glyphs.length), x, y, (pine ? 24 : 30) * k) ?? s });
}
const free = (p: P, road: number, site: number) =>
  !allRoads.some((q) => nearLine(p, q, road)) && !sites.some((q) => Math.abs(p[0] - q[0]) < site * 1.5 && p[1] > q[1] - site && p[1] < q[1] + site * 1.35) && dist(p, at(K.center)) > 95;
function scatter(poly: P[], gap: number, put: (x: number, y: number) => void, road = 16, site = 34) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), done: P[] = [];
  for (let i = 0; i < 5200; i++) {
    const p: P = [r(Math.min(...xs), Math.max(...xs)), r(Math.min(...ys), Math.max(...ys))];
    if (!inside(p, poly) || !inside(p, land) || !free(p, road, site) || rivers.some((q) => nearLine(p, q, 15)) || inside(p, lake)) continue;
    if (done.some((q) => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.5) < gap)) continue;
    done.push(p); put(...p);
  }
}
// 銀脊山脈：主脊高、外緣低，往東接到高原
scatter([[245, 430], [320, 300], [440, 262], [560, 232], [700, 255], [800, 320], [850, 420], [790, 490], [660, 530], [520, 580], [400, 575], [260, 520]], 47, (x, y) => {
  const core = 1 - Math.min(1, Math.hypot((x - 560) / 300, (y - 400) / 150));
  const s = r(50, 72) + core * 58;
  mountain(x, y, s, s * r(0.95, 1.25));
}, 24, 38);
scatter([[250, 560], [420, 590], [640, 590], [790, 500], [850, 480], [780, 640], [520, 680], [260, 620]], 46, (x, y) => hill(x, y, r(40, 60)), 20, 36);
// 低語林：西岸到都城之間
const forest: P[] = [[110, 590], [330, 580], [470, 660], [480, 860], [420, 985], [250, 985], [110, 1010], [70, 880]];
scatter(forest, 21, (x, y) => tree(x, y, r(0.85, 1.15), rnd() < 0.28), 15, 31);
scatter([[380, 1120], [480, 1010], [560, 1040], [500, 1170], [400, 1225], [280, 1230], [240, 1130]], 44, (x, y) => tree(x, y, r(0.8, 1), false), 15, 34);
scatter([[710, 1090], [860, 1100], [840, 1190], [740, 1190]], 46, (x, y) => hill(x, y, r(40, 56)), 18, 38);
// 舊河原：殘柱、枯草
scatter([[830, 960], [1060, 1100], [1090, 1240], [960, 1300], [840, 1200]], 46, (x, y) => {
  const k = rnd();
  if (k < 0.3) glyphs.push({ y, s: stamp(variant('ruin', 2, glyphs.length), x, y) ?? `<g fill="${PAPER}" stroke="${INK}" stroke-width="1.5"><path d="M${f(x - 12)} ${f(y)}v-22h6v22zM${f(x + 2)} ${f(y)}v-13l6-3v16z"/><path d="M${f(x - 15)} ${f(y - 22)}h12v-4h-12z"/></g>` });
  else if (k < 0.45) hill(x, y, r(34, 46));
  else glyphs.push({ y, s: stamp(variant('grass', 2, glyphs.length), x, y + 5) ?? line(`M${f(x - 7)} ${f(y)}l-3-9M${f(x - 4)} ${f(y)}v-12M${f(x - 1)} ${f(y)}l4-9M${f(x + 9)} ${f(y + 5)}l-2-7M${f(x + 12)} ${f(y + 5)}l3-7`, 1.2) });
}, 18, 36);
// 風切高原：崖線加短影線
const cliffs: P[][] = [];
const cliff = (pts: P[], len: number) => {
  const c = curve(rough(pts, 10, 1), 14);
  cliffs.push(c);
  let s = line(path(c), 2.4);
  for (const p of c) s += line(`M${f(p[0])} ${f(p[1])}l${f(r(-2, 2))} ${f(len * r(0.55, 1.1))}`, 1.2, 'opacity=".85"');
  glyphs.push({ y: Math.max(...pts.map((p) => p[1])), s });
};
cliff([[812, 520], [838, 640], [920, 672], [1000, 655], [1062, 676]], 24);
cliff([[868, 440], [905, 470], [955, 478], [1040, 470]], 17);
scatter([[840, 490], [1060, 480], [1070, 640], [860, 630]], 40, (x, y) => glyphs.push({ y, s: line(`M${f(x - 12)} ${f(y)}q8-6 16 0t14-2M${f(x - 4)} ${f(y + 6)}q6-4 12 0`, 1.1, 'opacity=".7"') }), 18, 34);

// ── 建築 ─────────────────────────────────
const bld = (y: number, s: string, id?: string, x = 0) => glyphs.push({ y, s: (id && stamp(id, x, y)) || `<g fill="${PAPER}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round">${s}</g>` });
const house = (x: number, y: number, k = 1) =>
  `<path d="M${f(x - 9 * k)} ${f(y)}v${f(-9 * k)}l${f(9 * k)} ${f(-8 * k)}l${f(9 * k)} ${f(8 * k)}v${f(9 * k)}z"/><path d="M${f(x)} ${f(y - 17 * k)}l${f(9 * k)} ${f(8 * k)}h${f(8 * k)}l${f(-8 * k)} ${f(-8 * k)}z" fill="${RED}" fill-opacity=".55"/>`;
/** 有城垛的石砌哨塔 */
const keep = (x: number, y: number) =>
  `<path d="M${x - 8} ${y}l1-27h14l1 27z"/><path d="M${x - 10} ${y - 27}v-9h5v4h3v-4h4v4h3v-4h5v9z"/><path d="M${x - 3} ${y}v-6a3 3 0 016 0v6z" fill="${INK}"/><path d="M${x} ${y - 32}v-20l14 5-14 5" fill="${RED}" fill-opacity=".8"/>`;
const tower = (x: number, y: number, lit = false) =>
  (lit ? `<circle cx="${x}" cy="${y - 44}" r="19" fill="#d9912b" opacity=".35" stroke="none"/>` : '')
  + `<path d="M${x - 9} ${y}l3-36h12l3 36z"/><path d="M${x - 9} ${y - 36}h18v-5h-18z"/><path d="M${x - 5} ${y - 41}h10v-9h-10z" fill="${RED}"/><path d="M${x - 9} ${y - 50}h18l-9-11z"/>`;
{ // 長明城與長明塔
  const [x, y] = at(K.center);
  let s = `<path d="M${x - 92} ${y + 26}Q${x} ${y - 46} ${x + 92} ${y + 26}Q${x} ${y + 48} ${x - 92} ${y + 26}Z" stroke-width="1.4"/>`;
  for (let i = -6; i <= 6; i++) s += line(`M${x + i * 13} ${y + 34 - Math.abs(i) * 1.5}l${i} ${9}`, 1);
  const t = (dx: number, w: number, h: number, roof: number) => `<path d="M${x + dx - w} ${y + 16}v${-h}h${2 * w}v${h}z"/><path d="M${x + dx - w - 3} ${y + 16 - h}h${2 * w + 6}l${-w - 3} ${-roof}z" fill="${RED}" fill-opacity=".75"/>`;
  s += t(-44, 9, 42, 20) + t(44, 9, 42, 20) + t(-23, 9, 62, 24) + t(23, 9, 62, 24) + t(0, 12, 92, 36);
  s += `<path d="M${x - 58} ${y + 18}v-20h6v5h7v-5h7v5h7v-5h7v5h7v-5h7v5h12v-5h7v5h7v-5h7v5h7v-5h7v5h7v-5h7v20z"/><path d="M${x - 9} ${y + 18}v-11a9 9 0 0118 0v11z" fill="${INK}"/>`;
  s += `<path d="M${x} ${y - 112}v-20l17 6-17 6" fill="${RED}"/>`;
  bld(y + 30, s, 'castle', x);
}
const TOWERS: Record<string, string> = { 'silver-ridge': 'scale-tower', whisperwood: 'book-tower', windcut: 'star-tower', 'old-riverbed': 'road-tower', 'three-lamps': 'tide-tower' };
/** 地點 → 圖章代號，和 src/content/maps/<代號>.json 相同 */
const SITE: Record<string, string> = {
  石磨鎮: 'millstone', 七井礦場: 'seven-wells', 無聲穀窖: 'silent-granary', 岔路旅店: 'crossroads-inn', 羊皮紙坊: 'parchment-mill', 封印書庫: 'sealed-library',
  風鈴哨塔: 'chime-watch', 雲上牧場: 'cloud-pasture', 雷痕崖: 'thunder-cliff', 東境哨站: 'east-post', 舊渡口: 'old-ferry', 東橋遺址: 'east-bridge', 三燈港: 'three-lamps-harbor',
};
for (const g of K.regions) for (const s of g.stops) {
  const [x, y] = at(s);
  if (s.grade === 6) bld(y, tower(x, y, true), TOWERS[g.id], x);
}
const put = (id: string, n: number, fn: (x: number, y: number) => string) => {
  const g = K.regions.find((x) => x.id === id)!; const s = g.stops.find((x) => x.grade === n)!; const [x, y] = at(s); bld(y, fn(x, y), SITE[s.name], x);
};
put('silver-ridge', 3, (x, y) => house(x - 14, y, 1.2) + `<path d="M${x + 8} ${y}v-20a10 6 0 0120 0v20z"/><path d="M${x + 6} ${y - 20}l12-12 12 12z" fill="${RED}" fill-opacity=".55"/>`);
put('silver-ridge', 4, (x, y) => `<path d="M${x - 15} ${y}l10-34h8l10 34M${x - 11} ${y - 14}h22M${x - 8} ${y - 24}h16"/><circle cx="${x - 1}" cy="${y - 36}" r="6"/><path d="M${x + 16} ${y}v-11h16v11z"/>`);
put('silver-ridge', 5, (x, y) => `<path d="M${x - 18} ${y}v-14a18 16 0 0136 0v14z" fill="${INK}"/><path d="M${x - 22} ${y}v-15h5v15zM${x + 17} ${y}v-15h5v15zM${x - 24} ${y - 15}h48v-5h-48z"/>`);
put('whisperwood', 3, (x, y) => `<path d="M${x - 2} ${y}v-34h4v34z"/><path d="M${x - 18} ${y - 31}h30l6 6-6 6h-30z"/><path d="M${x + 14} ${y - 17}h-24l-5 5 5 5h24z"/>` + house(x + 32, y, 1.2));
put('whisperwood', 4, (x, y) => house(x - 12, y, 1.4) + `<circle cx="${x + 16}" cy="${y - 9}" r="12"/><path d="M${x + 16} ${y - 21}v24M${x + 4} ${y - 9}h24M${x + 8} ${y - 17}l16 16M${x + 24} ${y - 17}l-16 16"/>`);
put('whisperwood', 5, (x, y) => `<path d="M${x - 20} ${y}v-22h40v22z"/><path d="M${x - 24} ${y - 22}l24-24 24 24z" fill="${RED}" fill-opacity=".55"/><path d="M${x - 26} ${y}v-34h10v34zM${x + 16} ${y}v-34h10v34z"/><path d="M${x - 28} ${y - 34}l7-14 7 14zM${x + 14} ${y - 34}l7-14 7 14z" fill="${RED}" fill-opacity=".75"/><path d="M${x - 7} ${y}v-9a7 7 0 0114 0v9z" fill="${INK}"/><path d="M${x - 16} ${y - 3}l32-14M${x - 16} ${y - 17}l32 14" fill="none" stroke-width="2.4" stroke-dasharray="4 3"/>`);
put('old-riverbed', 5, (x, y) => `<path d="M${x - 40} ${y - 2}v-13q13-9 24-6l3 7-6 3v9h-6v-6q-4-5-8 0v6zM${x + 40} ${y - 2}v-13q-12-9-21-7l-4 8 6 3v9h6v-6q3-5 7 0v6z"/>`);
put('windcut', 3, (x, y) => house(x - 15, y) + keep(x + 6, y));
put('windcut', 4, (x, y) => `<path d="M${x - 8} ${y}l3-26h10l3 26z"/>` + [20, 110, 200, 290].map((a) => `<path d="M${x} ${y - 26}l5-20-9 1z" transform="rotate(${a} ${x} ${y - 26})"/>`).join(''));
put('windcut', 5, (x, y) => line(`M${x - 24} ${y - 18}q10-12 20 0t20 0M${x - 18} ${y - 6}q10-12 20 0t18 0`, 2) + `<path d="M${x + 4} ${y - 44}l-9 17h8l-6 15 16-20h-8l7-12z" fill="${RED}"/>`);
put('old-riverbed', 3, (x, y) => house(x - 17, y, 1.1) + keep(x + 6, y));
put('old-riverbed', 4, (x, y) => `<path d="M${x - 24} ${y - 8}h24v4h-24z"/><path d="M${x - 21} ${y - 4}v6M${x - 12} ${y - 4}v6M${x - 3} ${y - 4}v6" fill="none"/><path d="M${x - 21} ${y - 8}v-12h3v12z"/><path d="M${x + 1} ${y - 4}h26l-6 9h-15z"/><path d="M${x + 13} ${y - 4}v-26M${x - 18} ${y - 17}q10 10 20 12" fill="none"/><path d="M${x + 13} ${y - 29}l11 19h-11z" fill="${RED}" fill-opacity=".7"/>`);
put('three-lamps', 3, (x, y) => house(x - 26, y, 1.1) + house(x - 4, y - 5, 1.1) + house(x + 18, y, 1.1) + `<path d="M${x - 8} ${y + 4}h7v30h-7zM${x + 16} ${y + 4}h7v24h-7z"/>`);
for (const v of K.villages) {
  const [x, y] = at(v);
  if (v.id === 'health') bld(y, `<ellipse cx="${x}" cy="${y - 10}" rx="30" ry="15"/><ellipse cx="${x}" cy="${y - 10}" rx="20" ry="9"/><path d="M${x - 30} ${y - 10}v-14l11 4zM${x + 30} ${y - 10}v-14l-11 4z" fill="${RED}"/>`);
  else bld(y, house(x - 18, y) + house(x + 1, y - 7) + house(x + 18, y + 1), v.id, x);
}
bld(at(K.practice)[1], ((x: number, y: number) => `<path d="M${x - 24} ${y}v-12h48v12M${x - 12} ${y}v-12M${x} ${y}v-12M${x + 12} ${y}v-12"/><path d="M${x} ${y - 12}v-20l16 6-16 6" fill="${RED}"/>`)(...at(K.practice)), 'practice', at(K.practice)[0]);

// ── 海上：船、海獸、浪、風 ───────────────────
const ship = (x: number, y: number, k: number) =>
  `<g transform="translate(${x} ${y}) scale(${k})" fill="${PAPER}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"><path d="M-32 0q32 14 64-3l-8 19h-46z"/><path d="M-12-2v-44M12-3v-52" /><path d="M-26-10q12-14 0-31h28q10 16 0 31zM1-12q11-17 0-37h26q10 18 0 37z"/><path d="M12-55l14 4-14 5z" fill="${RED}"/><path d="M-40 20q10-7 20 0t20 0 20 0 20 0" fill="none"/></g>`;
const serpent = `<g transform="translate(905 1455)" fill="${PAPER}" stroke="${INK}" stroke-width="2"><path d="M-70 8q0-44 26-44t22 44h-13q2-28-9-28t-12 28zM-14 8q2-32 24-32t22 32h-12q0-18-10-18t-12 18zM42 8q4-22 22-24l22-14q-4 13 6 18-10 2-14 8-16 0-20 12z"/><circle cx="79" cy="-14" r="1.6" fill="${INK}"/><path d="M-90 14q12-8 24 0t24 0 24 0 24 0 24 0 24 0 24 0" fill="none"/></g>`;
const wreck = `<g transform="translate(490 1385)" fill="${PAPER}" stroke="${INK}" stroke-width="1.8"><path d="M-30-4l8-14 34 10 12-6-8 18z"/><path d="M-6-14l-14-32M6-10l10-24" /><path d="M-19-44l14 8-6 10z" fill="${RED}" fill-opacity=".6"/><path d="M-46 8l8-10 9 10zM30 8l7-13 10 13zM-8 12l6-8 8 8z"/></g>`;
const lightship = `<g transform="translate(610 1262)" fill="${PAPER}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"><circle cx="-15" cy="-23" r="12" fill="#d9912b" fill-opacity=".35" stroke="none"/><path d="M-30-10h9l3 4h28l4-7h10l-8 20h-38z"/><path d="M0-6v-40M-2-40h20M15-13v-27" fill="none"/><path d="M4-24q1-12 5-12t5 12l2 3h-14z" fill="#d9912b" fill-opacity=".7"/><path d="M0-46l-13 4 13 4z" fill="${RED}"/><path d="M-18-6v-12h6v12z"/><path d="M-19-18h8v-9h-8z" fill="${RED}"/><path d="M-34 10q8-6 17 0t17 0 17 0 17 0" fill="none"/></g>`;
let waves = '';
for (let i = 0; i < 260; i++) {
  const p: P = [r(50, W - 50), r(60, H - 60)];
  if (inside(p, land) || nearLine(p, land, 52) || isles.some((q) => nearLine(p, q, 44))) continue;
  waves += line(`M${f(p[0] - 11)} ${f(p[1])}q5.500-5 11 0t11 0`, 1, 'opacity=".4"');
}
/** 海圖邊角的風：蓬雲吹出幾道風線（不用捲雲紋） */
const gust = (x: number, y: number, k: number, flip = 1) =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k * flip)} ${f(k)})"><path d="M-58 18q-14 0-13-13 2-11 15-10 1-17 18-18 13 0 18 11 12-8 21 1 6 7 3 15 13-1 13 8-1 7-9 6z" fill="#efe4c6" stroke="${INK}" stroke-width="1.7"/><path d="M-50 12h40M-42 7h26M-30 2h12" fill="none" stroke="${INK}" stroke-width="1.1" opacity=".7"/><path d="M24-8q14-7 28-2t26-3M28 2q18-5 32 0t30-2M24 12q12-4 24 0t22-1" fill="none" stroke="${INK}" stroke-width="1.3" opacity=".75"/></g>`;
let clouds = '';
for (const [x, y, k, fl] of [[136, 290, 0.9, 1], [205, 262, 0.7, -1], [1050, 262, 0.95, -1], [968, 215, 0.7, 1], [135, 1395, 0.85, 1], [1072, 1378, 0.7, -1]] as const) clouds += ((g) => g && `<g transform="translate(${x} ${y}) scale(${fl} 1) translate(${-x} ${-y})">${g}</g>`)(stamp('cloud-1', x, y + 22, 130 * k)) || gust(x, y, k, fl);

// ── 文字 ─────────────────────────────────
const CN = "'LXGW WenKai TC',serif";
const label = (x: number, y: number, t: string, size: number, o: { c?: string; sp?: number; w?: number; rot?: number } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" letter-spacing="${o.sp ?? 1}" fill="${o.c ?? INK}" font-weight="${o.w ?? 400}" text-anchor="middle" paint-order="stroke" stroke="${PAPER}" stroke-width="${size * 0.26}" stroke-linejoin="round" stroke-opacity=".88" ${o.rot ? `transform="rotate(${o.rot} ${x} ${y})"` : ''}>${t}</text>`;
let text = '';
for (const g of K.regions) for (const s of g.stops) text += label(s.at[0]!, s.at[1]! + (g.id === 'three-lamps' && s.grade === 3 ? 60 : 28), s.name, 23, { w: 700 });
for (const v of [...K.villages, K.practice]) text += label(v.at[0]!, v.at[1]! + 27, v.name, 21);
text += label(600, 872, K.center.name, 40, { w: 700, sp: 8, c: RED });
if (process.argv.includes('--walk')) text = '';
const big = (d: string, t: string, id: string, size = 50, sp = 18) =>
  `<path id="${id}" d="${d}" fill="none"/><text font-size="${size}" font-weight="700" letter-spacing="${sp}" fill="${RED}" text-anchor="middle" paint-order="stroke" stroke="${PAPER}" stroke-width="13" stroke-linejoin="round" stroke-opacity=".9"><textPath href="#${id}" startOffset="50%">${t}</textPath></text>`;
text += big('M300 412Q560 330 830 412', '銀脊山脈', 'n1', 54, 46) + big('M95 640Q200 585 330 618', '低語林', 'n2', 50, 20)
  + big('M842 530Q950 507 1080 534', '風切高原', 'n3', 42, 10) + big('M825 1165Q950 1188 1085 1150', '舊河原', 'n4', 46, 22) + big('M690 1300Q800 1338 915 1306', '三燈灣', 'n5', 48, 18);
const it = (x: number, y: number, t: string, rot: number, sp = 8) => label(x, y, t, 24, { c: '#5b4a33', sp, rot });
text += it(398, 622, '墨水河', -66, 2) + it(822, 762, '灰河', 74) + it(860, 1132, '故道', 83, 2) + it(300, 1052, '鏡湖', 0, 2) + it(250, 1540, '長風海', -6, 30) + it(1050, 760, '東海', 78, 14);

// ── 經緯線 ─────────────────────────────────
// 1 單位 = 0.25 公里。本初子午線通過長明塔；長明城位於北緯 42 度。
const deg = (half: number) => `${Math.floor(Math.abs(half) / 2)}°${half % 2 ? '30′' : ''}`;
let grid = '', ticks = '';
for (let i = -3; i <= 3; i++) {
  const x = K.center.at[0]! + i * K.geo.lonHalf;
  grid += line(`M${f(x)} 40V${H - 40}`, i ? 0.8 : 1.3, `opacity="${i ? 0.3 : 0.45}" ${i ? '' : 'stroke-dasharray="14 5 3 5"'}`);
  ticks += label(x, H - 48, i ? `${i < 0 ? '西' : '東'}經 ${deg(i)}` : '0°', 17, { c: '#5b4a33', sp: 0 });
}
for (let i = -3; i <= 3; i++) {
  const y = K.center.at[1]! - i * K.geo.latHalf;
  if (y < 60 || y > H - 60) continue;
  grid += line(`M40 ${f(y)}H${W - 40}`, 0.8, 'opacity=".3"');
  ticks += label(62, y - 8, `北緯 ${deg(84 + i)}`, 17, { c: '#5b4a33', sp: 0 }).replace('text-anchor="middle"', 'text-anchor="start"').replace('x="62"', 'x="48"');
}

// ── 圖框、標題、羅盤、比例尺 ────────────────────
let frame = `<g fill="none" stroke="${INK}"><rect x="18" y="18" width="${W - 36}" height="${H - 36}" stroke-width="5"/><rect x="40" y="40" width="${W - 80}" height="${H - 80}" stroke-width="2"/></g>`;
for (let i = 0; i < 28; i++) { const w = (W - 80) / 28; if (i % 2) frame += `<path d="M${f(40 + i * w)} 24h${f(w)}v12h${f(-w)}zM${f(40 + i * w)} ${H - 36}h${f(w)}v12h${f(-w)}z" fill="${INK}"/>`; }
for (let i = 0; i < 40; i++) { const h = (H - 80) / 40; if (i % 2) frame += `<path d="M24 ${f(40 + i * h)}h12v${f(h)}h-12zM${W - 36} ${f(40 + i * h)}h12v${f(h)}h-12z" fill="${INK}"/>`; }
const title = `<g transform="translate(330 122)" stroke="${INK}" stroke-linejoin="round"><path d="M-232-34l-34 12 18 26-18 26 34 12zM232-34l34 12-18 26 18 26-34 12z" fill="#d8c394" stroke-width="2"/><path d="M-236-52q236 16 472 0v96q-236 16-472 0z" fill="#efe1ba" stroke-width="2.6"/><path d="M-224-40q224 14 448 0v72q-224 14-448 0z" fill="none" stroke-width="1.1"/></g>`
  + `<text x="336" y="130" font-size="52" font-weight="700" letter-spacing="12" text-anchor="middle" fill="${INK}">${K.title}</text><text x="334" y="151" font-size="16" letter-spacing="4" text-anchor="middle" fill="${INK}">長明曆四百二十八年　王室繪圖師重繪</text>`;
let compass = '<g transform="translate(1040 1545)">';
for (let i = 0; i < 16; i++) compass += line('M0-14V-84', 0.7, `transform="rotate(${i * 22.5})" opacity=".6"`);
for (let i = 0; i < 8; i++) { const L = i % 2 ? 44 : 72; compass += `<g transform="rotate(${i * 45})" stroke="${INK}" stroke-width="1.4"><path d="M0-${L}L9-10H0z" fill="${INK}"/><path d="M0-${L}L-9-10H0z" fill="${PAPER}"/></g>`; }
compass += `<circle r="56" fill="none" stroke="${INK}" stroke-width="1.4"/><circle r="6" fill="${RED}" stroke="${INK}"/></g>` + label(1040, 1456, '北', 28, { c: RED, w: 700 });
const words = title.slice(title.indexOf('<text'));
const titleArt = ((g) => g ? g + words : title)(stamp('title', 330, 182));
const compassArt = ((g) => g ? g + label(1040, 1456, '北', 28, { c: RED, w: 700 }) : compass)(stamp('compass', 1040, 1640));
const km = 1 / K.geo.kmPerUnit;
const bar = [0, 25, 50, 75].map((k, n) => `<rect x="${k * km}" y="-7" width="${25 * km}" height="7" fill="${n % 2 ? PAPER : INK}" stroke="${INK}" stroke-width="1.5"/>`).join('');
const legend = `<g transform="translate(96 1606)">${bar}</g>` + [0, 50, 100].map((k) => label(96 + k * km, 1590, k === 100 ? '100 公里' : String(k), 18, { sp: 0 })).join('');

const [gx, gy] = at(K.finale);
const hole = (k: number, a: number) => path(rough(Array.from({ length: 11 }, (_, i): P => {
  const q = (i / 11) * Math.PI * 2, m = r(0.82, 1.12) * k;
  return [gx + Math.cos(q) * 96 * m, gy + Math.sin(q) * 78 * m];
}), a, 4, true), true);
const blank = `<g filter="url(#soft)"><path d="${hole(1.2, 30)}" fill="#eee0ba" opacity=".7"/><path d="${hole(1, 26)}" fill="#f1e6c6"/></g>`
  + label(gx, gy + 6, '此處無圖', 22, { c: '#9a8a6c', sp: 6 }).replace(/stroke-opacity="[^"]*"/, 'stroke-opacity="0"');
const lining = [34, 26, 19, 13, 8].map((d, i) => `<path d="${coasts}" fill="none" stroke="${INK}" stroke-opacity="${0.28 + i * 0.1}" stroke-width="${2 * d + 1.6}"/><path d="${coasts}" fill="none" stroke="${SEA}" stroke-width="${2 * d - 1}"/>`).join('');
const wash = (x: number, y: number, rx: number, ry: number, c: string, o: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${o}"/>`;
const river = (p: P[], w: number) => line(path(p), w + 2.6) + `<path d="${path(p)}" fill="none" stroke="#a9b5a3" stroke-width="${w}"/>`;
glyphs.sort((a, b) => a.y - b.y);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${CN}" stroke-linecap="round" stroke-linejoin="round">
<title>${K.title}</title>
<defs>
<clipPath id="land"><path d="${coasts}"/></clipPath>
<filter id="soft"><feGaussianBlur stdDeviation="2.2"/></filter>
<filter id="blur"><feGaussianBlur stdDeviation="38"/></filter>
<filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .016" numOctaves="5" seed="7" result="n"/><feColorMatrix in="n" values="0 0 0 0 .36 0 0 0 0 .22 0 0 0 0 .08 .9 .5 0 0 -.5"/></filter>
<filter id="fiber" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8 .5" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .25 0 0 0 0 .16 0 0 0 0 .06 0 .6 0 0 -.2"/></filter>
<radialGradient id="edge" cx="50%" cy="48%" r="72%"><stop offset=".55" stop-color="#5a3411" stop-opacity="0"/><stop offset="1" stop-color="#5a3411" stop-opacity=".5"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="${SEA}"/>
${waves}${lining}
<path d="${coasts}" fill="${PAPER}"/>
<g clip-path="url(#land)"><g filter="url(#blur)">${wash(270, 790, 210, 220, '#7f8b4d', 0.42)}${wash(560, 370, 330, 180, '#8d7a66', 0.42)}${wash(960, 560, 160, 150, '#8c9a9a', 0.45)}${wash(970, 1100, 190, 230, '#c98c46', 0.45)}${wash(600, 860, 200, 150, '#d9b765', 0.4)}${wash(400, 1150, 200, 110, '#9aa45c', 0.35)}</g></g>
${line(path(oldRiver), 9, 'opacity=".5" stroke-dasharray="2 6"')}<path d="${path(oldRiver)}" fill="none" stroke="#dcc48d" stroke-width="6"/>${line(path(oldRiver), 1, 'stroke-dasharray="1 9" opacity=".8"')}
${rivers.map((p, i) => river(p, [7, 7, 6, 3][i]!)).join('')}
<g fill="#a9b5a3" stroke="${INK}" stroke-width="2"><path d="${path(lake, true)}"/></g>
<path d="${coasts}" fill="none" stroke="${INK}" stroke-width="3"/>
${lanes.map((p) => line(path(p), 1.8, 'stroke-dasharray="3 7"')).join('')}
${roads.map((q) => `<path d="${path(q.pts)}" fill="none" stroke="${PAPER}" stroke-width="7" opacity=".8"/><path d="${path(q.pts)}" fill="none" stroke="${RED}" stroke-width="3.2" stroke-dasharray="10 8"/>`).join('')}
${grid}
${glyphs.map((g) => g.s).join('\n')}
${stamp('ship-1', 330, 1420) ?? ship(330, 1395, 0.95)}${stamp('ship-2', 800, 1582, 70) ?? ship(800, 1560, 0.8)}${stamp('turnback-reef', 490, 1396) ?? wreck}${stamp('evening-bell', 610, 1276) ?? lightship}${stamp('serpent', 905, 1476) ?? serpent}${clouds}
${blank}${text}${ticks}${titleArt}${compassArt}${legend}
<rect width="${W}" height="${H}" filter="url(#paper)" opacity=".5"/><rect width="${W}" height="${H}" filter="url(#fiber)" opacity=".35"/><rect width="${W}" height="${H}" fill="url(#edge)"/>
${frame}
<defs>${stampDefs()}</defs>
</svg>`;
const out = process.argv[2] ?? 'dist/kingdom.svg';
writeFileSync(out, svg);
console.log(`已輸出 ${out}（${Math.round(svg.length / 1024)} KB）`);

// ── 地形格：圖上看得到的，腳下就走得到 ─────────────────
const CELL = K.geo.cell;
const rows: string[] = [];
for (let y = CELL / 2; y < H; y += CELL) {
  let row = '';
  for (let x = CELL / 2; x < W; x += CELL) {
    const p: P = [x, y];
    const dry = inside(p, land) || isles.some((q) => inside(p, q));
    const blankHere = Math.hypot((x - gx) / 118, (y - gy) / 96) < 1;
    row += blankHere ? '?'
      : allRoads.some((q) => nearLine(p, q, 13)) || sites.some((q) => dist(p, q) < 26) || dist(p, at(K.center)) < 60 ? (dry ? '=' : 'b')
      : !dry ? '~'
      : inside(p, lake) || rivers.some((q) => nearLine(p, q, 9)) ? '~'
      : peaks.some(([mx, my, w, h]) => Math.abs(x - mx) < w * 0.4 && y > my - h * 0.5 && y < my + 4) || cliffs.some((c) => nearLine(p, c, 9)) ? '^'
      : inside(p, forest) ? 't' : '.';
  }
  rows.push(row);
}
// 行走世界（src/engine/realm.ts）用的地理形狀：海岸、河、路與森林的折線，單位和座標都與全圖相同
const shape = { land: flat(land), isles: isles.map(flat), lake: flat(lake), rivers: rivers.map(flat), oldRiver: flat(oldRiver), cliffs: cliffs.map(flat), forest, roads: roads.map((x) => ({ id: x.id, pts: flat(x.pts) })), lanes: lanes.map(flat) };
writeFileSync('src/content/maps/kingdom-shape.json', '{\n' + Object.entries(shape).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
writeFileSync('src/content/maps/kingdom-terrain.json', JSON.stringify({ cell: CELL, terrain: rows }, null, 1) + '\n');
