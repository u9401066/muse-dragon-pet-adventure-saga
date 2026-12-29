import { insideRim, schoolRoad } from './landform/school-road.ts';
import { backFromCart } from './landform/wind-bank.ts';
import { grainRoad, lakeside, westBank } from './landform/haul.ts';
import { alpineLake } from './landform/alpine.ts';
import { onIsland } from './landform/island.ts';
import { wind, watercourses } from './landform/wind.ts';
import { steepRock } from './landform/crag.ts';
import { rockFace, shoreEntry, approachByPass } from './landform/relief.ts';
import connectors from '../content/maps/kingdom-crossroads.json';
import { expandRoad, type Corridor, type Crossroad } from './crossroads.ts';
import { aroundGate } from './avenue.ts';
import { roped, spread, type Barrier, type Laid, type OldRoad, type Span } from './laid.ts';
import { cutOff } from './landform/townwater.ts';
/**
 * 能走進去的王國：由全圖的同一份地理（kingdom-shape.json）算出河岸、路面、山腳與森林。
 * 單位與全圖座標相同，存檔、任務與經緯度都照用；畫面把一單位放大成 SCALE 像素。
 * 純函式，不碰畫面。見 docs/world-map.md「行走的世界」。
 */
import type { Kingdom, Station, Terrain } from '../content/schema.ts';

export type Pt = readonly [number, number];
export interface Shape {
  land: Pt[]; isles: Pt[][]; lake: Pt[]; rivers: Pt[][]; oldRiver: Pt[]; cliffs: Pt[][]; forest: Pt[];
  roads: { id: string; pts: Pt[] }[]; lanes: Pt[][];
}
/** 一單位（0.25 公里）在畫面上的像素。每個大區從第一站走到塔，約五分鐘 */
export const SCALE = 48;
/** 平地每秒走幾像素 */
export const STROLL = 66;
const PACE: Readonly<Record<string, number>> = { '=': 1.25, b: 1.5, '.': 1, t: 0.85 };
export const paceOf = (ground: string): number => PACE[ground] ?? 0;
/** 路面、小路與河面的半寬（單位） */
export const HALF = { road: 0.82, trail: 0.5, river: 1.15, bank: 0.35 } as const;

const { abs, floor, hypot, max, min, sin } = Math;
// 地圖點多，先排除一定在半徑外的點，邊界仍由原本的歐氏距離判定。
const within = (dx: number, dy: number, radius: number) => abs(dx) < radius && abs(dy) < radius && hypot(dx, dy) < radius;
const clamp = (n: number, a = 0, b = 1) => min(b, max(a, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
/** 固定的雜訊：同一個地方永遠得到同一個數 */
export function sample(x: number, y: number, seed: number): number {
  let a = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77) ^ seed;
  a = Math.imul(a ^ (a >>> 16), 0x7feb352d); a = Math.imul(a ^ (a >>> 15), 0x846ca68b);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
}
export const length = (p: readonly Pt[]): number => p.reduce((s, q, i) => (i ? s + hypot(q[0] - p[i - 1]![0], q[1] - p[i - 1]![1]) : 0), 0);

interface Seg { a: Pt; b: Pt; line: number }
export interface Hit { d: number; /** 最近點 */ at: Pt; /** 折線走向（弧度） */ angle: number; line: number }
/** 折線的格狀索引：查「離最近的線多遠」不必掃過全部 */
export class Lines {
  private cells = new Map<number, Seg[]>();
  static readonly CELL = 6;
  constructor(readonly lines: readonly (readonly Pt[])[], closed = false) {
    lines.forEach((l, line) => l.forEach((a, i) => {
      const b = l[i + 1] ?? (closed ? l[0]! : null);
      if (!b) return;
      const C = Lines.CELL;
      for (let c = floor(min(a[0], b[0]) / C); c <= floor(max(a[0], b[0]) / C); c++) for (let r = floor(min(a[1], b[1]) / C); r <= floor(max(a[1], b[1]) / C); r++) {
        const k = c * 4096 + r, list = this.cells.get(k); if (list) list.push({ a, b, line }); else this.cells.set(k, [{ a, b, line }]);
      }
    }));
  }
  /** reach 內最近的一點；太遠回傳 null */
  near(x: number, y: number, reach: number): Hit | null {
    const C = Lines.CELL; let best: Seg | null = null, d = reach, px = 0, py = 0;
    for (let c = floor((x - reach) / C); c <= floor((x + reach) / C); c++) for (let r = floor((y - reach) / C); r <= floor((y + reach) / C); r++) {
      const segments = this.cells.get(c * 4096 + r);
      if (!segments) continue;
      for (const s of segments) {
        const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], t = clamp(((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (dx * dx + dy * dy || 1)), qx = s.a[0] + dx * t, qy = s.a[1] + dy * t;
        // 圓必在同半徑的方框內，框內才算精確距離。保留掃描順序和等距時的原線段。
        if (abs(x - qx) >= d || abs(y - qy) >= d) continue;
        const e = hypot(x - qx, y - qy);
        if (e < d) { d = e; best = s; px = qx; py = qy; }
      }
    }
    return best && { d, at: [px, py], angle: Math.atan2(best.b[1] - best.a[1], best.b[0] - best.a[0]), line: best.line };
  }
}

/** 多邊形內外：把邊依 y 分層，每次只看幾條 */
class Area {
  private rows = new Map<number, [Pt, Pt][]>();
  constructor(polys: readonly (readonly Pt[])[]) {
    for (const p of polys) p.forEach((a, i) => { const b = p[(i + 1) % p.length]!; for (let r = floor(min(a[1], b[1]) / 4); r <= floor(max(a[1], b[1]) / 4); r++) { const l = this.rows.get(r); if (l) l.push([a, b]); else this.rows.set(r, [[a, b]]); } });
  }
  has(x: number, y: number): boolean {
    let c = false;
    for (const [a, b] of this.rows.get(floor(y / 4)) ?? []) if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    return c;
  }
}

/** 路旁故事的位置：從大路走一小段小路就到 */
// 新路網可指定主景底部中心相對互動點的世界像素偏移及畫寬。原路網保留自動選址。
export type PlaceArt = readonly [dx:number, dy:number, width:number];
export interface Spot { art?:PlaceArt; region: number; fork: number; /** 小路口 */ mouth: Pt; /** 盡頭 */ at: Pt }
export interface Bridge { at: Pt; angle: number; line: number }
/** 五個大區的地貌，外加都城一帶的田野 */
export const BIOMES = ['snow', 'forest', 'wind', 'river', 'coast', 'meadow'] as const;
export type Biome = (typeof BIOMES)[number];

/** 白霧每退一步：剩下幾成大、中心往東退多少單位。0 是故事一開始；依序露出梨坡關、晚梨村、灰渡，最後只剩天邊一小塊 */
export const MIST: readonly (readonly [size: number, east: number])[] = [[1, 0], [0.83, 0], [0.6, 0], [0.6, 98], [0.3, 150]];

export class Realm {
  /** 看得到的城鎮；白霧裡的那幾座，要等霧退了才算 */
  stops: readonly { name: string; at: Pt }[];
  private readonly near: readonly { name: string; at: Pt }[];
  /** 白霧裡的城鎮，由西到東 */
  private readonly far: readonly { name: string; at: Pt }[];
  /** 白霧退到第幾步，見 MIST */
  private mist = 0;
  get mistStep(): number { return this.mist; }
  /** 全部的路都算進去的那一份。河灘、溪岸這些地形問它，路開了也不會變 */
  readonly whole: Realm = this;
  /** 還沒打開的路，代號用逗號接起來；全部都開著是空字串 */
  readonly closed: string = '';
  /** 關過的幾種樣子。同一種只收拾一次 */
  private readonly views = new Map<string, Realm>();
  /** 每一條路的代號，順序和 roads.lines 相同。路依故事打開（openings.ts）時靠它認路 */
  readonly roadIds: readonly string[];
  /** 看得到、走得到的路。還沒打開的那幾條是空的，後面的序號不會跟著變 */
  readonly roads: Lines;
  readonly crossroads: readonly Crossroad[];
  /** 封住的舊路：看得到，不算路 */
  readonly old: readonly OldRoad[] = [];
  /** 攔路的繩子 */
  readonly barriers: readonly Barrier[] = [];
  /** 走得過去、但是長滿草看不到路的那幾截：第幾條路、從第幾點到第幾點 */
  readonly bare: readonly (readonly Span[])[] = [];
  readonly rivers: Lines;
  readonly coast: Lines;
  readonly trails: Lines;
  private readonly creek: ((x: number, y: number) => boolean) | undefined;
  readonly cliffs: Lines;
  readonly dry: Lines;
  readonly spots: readonly Spot[];
  readonly bridges: readonly Bridge[];
  /** 每個大區從第一站到塔的路，以及每一站在路上的位置（弧長） */
  readonly ways: readonly { pts: readonly Pt[]; marks: readonly number[]; total: number }[];
  /** 海岸大道：三燈灣的路邊故事都在這條路上 */
  readonly shore: number;
  private land: Area; private woods: Area; private tarn: Area;
  private homes: readonly { biome: number; at: Pt }[];

  /** 大道旁的小站；海上的蓋在自己的小島上 */
  readonly stations: readonly (Station & { isle: Pt | null; art?:PlaceArt })[];

  constructor(readonly k: Kingdom, shape: Shape, private grid: Terrain, stations: readonly Station[] = [], waterAt?: (r: Realm) => (x: number, y: number) => boolean, routes: readonly Corridor[] = connectors, /** 照資料鋪的路網；沒有就照底圖算 */ readonly laid?: Laid) {
    const center: Pt = [k.center.at[0], k.center.at[1]];
    this.stops = [k.center, k.practice, ...k.villages, ...k.regions.flatMap((r) => r.stops)].map((s) => ({ name: s.name, at: [s.at[0], s.at[1]] as Pt }));
    this.near = this.stops;
    this.far = [...(k.later ?? []).filter((s) => !s.within), k.finale].map((s) => ({ name: s.name, at: [s.at[0], s.at[1]] as Pt }));
    const still = this.stops.map((s) => s.at);
    const plan = laid ? spread(laid) : null, built = plan ? { lines: plan.lines, ids: laid!.roads.map((r) => r.id), avenues: plan.avenues, shore: laid!.shore, joined: [] } : this.trace(shape, center, still, routes), { lines, avenues } = built;
    if (plan) { this.old = laid!.old; this.barriers = laid!.barriers.filter((b) => !b.until); this.bare = plan.bare; }
    this.shore = built.shore;
    // 聯絡道列在所有舊路之後，保留五區大道、海岸線及橋的序號。只建一次完整的格狀索引。
    this.crossroads = laid ? laid.roads.map((r, i) => ({ id: r.id, name: r.name, pts: lines[i]! })).slice(5).filter((r, i) => i + 5 !== laid.shore && r.id !== 'mist-road') : built.joined;
    this.roads = new Lines([...lines, ...built.joined.map(r=>r.pts)]);
    this.roadIds = [...built.ids, ...built.joined.map((r) => r.id)];
    const shores = [shape.land, ...shape.isles].map((p) => wind(p, 3.3, 0.5, [], true)), main = new Area(shores);
    this.stations = stations.map((s) => { const moved = laid?.stations[s.id]; return moved ? { ...s, at: [moved[0], moved[1]] as [number, number] } : s; }).map((s) => { const hit = this.roads.near(s.at[0], s.at[1], 12), at: Pt = hit ? hit.at : [s.at[0], s.at[1]]; return { ...s, at: [at[0], at[1]] as [number, number], isle: main.has(at[0], at[1]) ? null : [at[0], at[1] - 8.4] as Pt }; });
    const isles = this.stations.flatMap((s, i) => (s.isle ? [Array.from({ length: 34 }, (_, n) => { const a = (n / 34) * Math.PI * 2, r = 6.6 + 0.7 * sin(a * 3 + i) + 0.4 * sin(a * 5 + i * 2); return [s.isle![0] + Math.cos(a) * r, s.isle![1] + sin(a) * r * 0.72] as Pt; })] : []));
    this.land = new Area([...shores, ...isles]);
    this.coast = new Lines([...shores, ...isles], true);
    const { lake: tarn, rivers } = watercourses(shape);
    this.tarn = new Area([tarn]);
    this.rivers = new Lines([...rivers, [...tarn, tarn[0]!]]);
    this.dry = new Lines([wind(shape.oldRiver, 6, 0.8, [])]);
    this.cliffs = new Lines(shape.cliffs.map((c, i) => wind(c, i + 5, 0.7, [])));
    this.woods = new Area([wind(shape.forest, 9, 2, [], true)]);
    this.homes = [...k.regions.flatMap((r, biome) => (biome === 4 ? r.stops.slice(0, 1) : r.stops).map((s, i) => ({ biome: biome === 0 && i === 0 ? 5 : biome, at: [s.at[0], s.at[1]] as Pt }))), ...[k.center, k.practice, ...k.villages].map((s) => ({ biome: 5, at: [s.at[0], s.at[1]] as Pt }))];
    this.ways = k.regions.map((r, i) => {
      const line = avenues[i]!, near = (p: readonly number[]) => line.reduce((b, q, j) => (hypot(q[0] - p[0]!, q[1] - p[1]!) < hypot(line[b]![0] - p[0]!, line[b]![1] - p[1]!) ? j : b), 0);
      const from = near(r.stops[0]!.at), pts = line.slice(from);
      return { pts, marks: r.stops.map((s) => length(line.slice(from, near(s.at) + 1))), total: length(pts) };
    });
    const spots: Spot[] = [], trails: Pt[][] = [];
    laid?.spots.forEach(({ mouth, at }, i) => {
      spots.push({ region: floor(i / 10), fork: i % 10, mouth, at });
      trails.push(wind([mouth, [(mouth[0] + at[0]) / 2, (mouth[1] + at[1]) / 2], at], i, 0.12, [mouth, at]));
    });
    if (!laid) k.regions.forEach((_, region) => {
      const { pts, marks } = this.ways[region]!, coast = lines[this.shore]!, along = region === 4 ? coast : pts, total = length(along);
      for (let fork = 0; fork < 10; fork++) {
        // 十個路口平均分在四站之間；第 0、3、6、9 個貼近站口，所以各往前挪一點
        const f = (fork + 0.62) / 10.3, leg = min(2, floor(f * 3)), s = region === 4 ? f * total * 0.9 + 6 : marks[leg]! + (marks[leg + 1]! - marks[leg]!) * (f * 3 - leg);
        // 〈橋是誰的錯〉從南岸走到支流旁，不能隨大道加長退到乾燥的山腳。
        const bank=region===3&&fork===9?along.find(([x,y])=>Math.abs(x-984)<.4&&Math.abs(y-1167)<.6):null;
        const { mouth, end } = bank ? {mouth:bank,end:[991.5,1164.5] as Pt} : this.offshoot(along, s, (region + fork) % 2 ? 1 : -1, region * 73 + fork * 49, spots, region === 0 ? fork : -1);
        spots.push({ region, fork, mouth, at: end });
        trails.push(wind([mouth, [(mouth[0] + end[0]) / 2, (mouth[1] + end[1]) / 2], end], region + fork, 0.12, [mouth, end]));
      }
    });
    this.spots = spots; this.trails = new Lines(trails);
    this.bridges = this.crossings();
    this.creek = waterAt?.(this);
  }

  /** 照底圖描路：五條大道、兩條支道、海岸大道、往灰渡的路，再加聯絡道 */
  private trace(shape: Shape, center: Pt, still: readonly Pt[], routes: readonly Corridor[]): { lines: Pt[][]; ids: string[]; avenues: Pt[][]; shore: number; joined: Crossroad[] } {
    // 往北的大道繞過城堡東側，不從城牆底下穿過去
    const leave = (pts: readonly Pt[]): Pt[] => { const far = pts.filter((p) => hypot(p[0] - center[0], p[1] - center[1]) > 26); return far[0]![1] < center[1] - 18 && abs(far[0]![0] - center[0]) < 20 ? [center, [center[0] + 11, center[1] + 0.5], [center[0] + 13, center[1] - 12], ...far] : [...pts]; };
    const harbor = this.k.regions[4]!.stops[0]!.at, glass = this.k.villages.find((v) => v.id === 'glass-lake')!.at;
    const shoreline: Pt[] = [[harbor[0], harbor[1]], [548, 1120], [503, 1158], [452, 1205], [396, 1236], [340, 1252], [290, 1218], [266, 1180], [258, 1146], [266, 1116], [292, 1096], [glass[0], glass[1]]];
    const lines = [...shape.roads.map((r, i) => aroundGate(wind(leave(r.pts), i * 2.1 + 1, 1, still), center, r.id)), ...shape.lanes.map((l, i) => schoolRoad(wind(l, i * 1.7 + 8, 0.9, still))), wind(shoreline, 4.4, 0.8, still)];
    const shoreAt = lines.length - 1;
    const north=shape.roads.findIndex(r=>r.id==='silver-ridge');
    if(north>=0)lines[north]=grainRoad(lines[north]!);
    const east=shape.roads.findIndex(r=>r.id==='old-riverbed');
    if(east>=0)lines[east]=westBank(lines[east]!);
    lines[shoreAt]=lakeside(lines[shoreAt]!);
    // 離大道有一段的地方（學徒庭），補一條岔路過去
    const trunk = new Lines(lines), ids = [...shape.roads.map((r) => r.id), ...shape.lanes.map((_, i) => `lane-${i}`), 'shore'];
    for (const p of still) { if (trunk.near(p[0], p[1], 3)) continue; const hit = trunk.near(p[0], p[1], 60); if (hit) { ids.push(`spur-${lines.length}`); lines.push(wind([hit.at, p], 7, 0.5, [hit.at, p])); } }
    // 往灰渡的路一直都在，只是蓋在白霧底下
    const gate = trunk.near(this.far[0]!.at[0], this.far[0]!.at[1], 60);
    if (gate) ids.push('mist-road'), lines.push(wind([gate.at, ...this.far.slice(gate.d < 3 ? 1 : 0).map((s) => s.at)], 11, 0.9, [gate.at, ...this.far.map((s) => s.at)]));
    return { lines, ids, avenues: lines.slice(0, 5), shore: shoreAt, joined: routes.map(expandRoad) };
  }

  /**
   * 關著 shut 這幾條路的王國。路面、路邊故事、小站和橋一起收起來，沿路走、驛馬、失名者的巢都問同一份。
   * 山水仍是原來那一份，不重算；依 Realm 記住的結果（橋面、農地、地磚）各記各的，不會混在一起。
   */
  without(shut: ReadonlySet<string>): Realm {
    const all = this.whole, ids = [...all.roadIds, ...all.old.map((o) => o.id)].filter((id) => shut.has(id));
    if (!ids.length) return all;
    const known = all.views.get(ids.join());
    if (known) return known;
    const off = new Set(ids), r = Object.create(all) as Realm;
    const roads = new Lines(all.roads.lines.map((l, i) => (off.has(all.roadIds[i]!) ? [] : l)));
    // 接在岔口上的，只要有一條路開著就算到得了
    const joined = all.spots.map((s) => !!roads.near(s.mouth[0], s.mouth[1], HALF.road));
    // graph 是沿路走的路網，記在原來那一份上，這裡要自己重算
    Object.assign(r, {
      closed: ids.join(), roads, old: all.old.filter((o) => !off.has(o.id)), barriers: all.laid?.barriers.filter((b) => !b.until || off.has(b.until)) ?? [], crossroads: all.crossroads.filter((c) => !off.has(c.id)), graph: undefined,
      spots: all.spots.filter((_, i) => joined[i]), trails: new Lines(all.trails.lines.map((l, i) => (joined[i] ? l : []))),
      bridges: all.bridges.filter((b) => !off.has(all.roadIds[b.line]!)),
    });
    Object.assign(r, { stations: all.stations.filter((s) => r.served(s.at[0], s.at[1])) });
    all.views.set(r.closed, r);
    return r.retreat(all.mistStep);
  }
  /** 路邊的東西看不看得到：旁邊那條路還沒打開、附近也沒有別條路，就先不擺出來。離路很遠的本來就不靠路，照舊 */
  served(x: number, y: number): boolean {
    if (!this.closed) return true;
    const all = this.whole.roads.near(x, y, 12), now = this.roads.near(x, y, 12);
    return !all || (!!now && (now.d <= all.d + 0.01 || now.d <= 3));
  }

  /** 在路旁找一塊放得下故事的乾地：先試 Codex 訂的那一側，不行再換邊或換長度 */
  private offshoot(line: readonly Pt[], s: number, side: number, seed: number, taken: readonly Spot[], silverFork:number): { mouth: Pt; end: Pt } {
    const at = (d: number): number => { let g = 0; for (let i = 1; i < line.length; i++) { g += hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]); if (g >= d) return i; } return line.length - 1; };
    // 銀脊第六、八條小徑走已量過的山肩，保留原路口，避開谷壁與雪槽。
    const shoulder = silverFork === 5 ? [6, 4] as const : silverFork === 7 ? [7, -7] as const : null;
    if (shoulder) {
      const mouth = line[at(s)]!;
      return { mouth, end: [mouth[0] + shoulder[0], mouth[1] + shoulder[1]] };
    }
    for (const shift of [0, 3, -3, 6, -6, 9, -9, 13, -13]) for (const reach of [7 + (seed % 30) / 12, 6, 8.5]) for (const way of [side, -side]) for (const lean of [0, 0.5, -0.5]) {
      const i = at(s + shift), p = line[i]!, end: Pt = [p[0] + lean * reach, p[1] + way * reach];
      if (this.stops.some((q) => hypot(q.at[0] - end[0], q.at[1] - end[1]) < 13 || hypot(q.at[0] - p[0], q.at[1] - p[1]) < 9) || this.stations.some((q) => hypot(q.at[0] - end[0], q.at[1] - end[1]) < 11) || taken.some((q) => hypot(q.at[0] - end[0], q.at[1] - end[1]) < 12)) continue;
      const clear = [0.35, 0.7, 1, 1.35].every((t) => { const x = p[0] + (end[0] - p[0]) * t, y = p[1] + (end[1] - p[1]) * t; return this.dryLand(x, y, 3.2) && (t < 0.6 || (this.roads.near(x, y, 4) === null)); });
      if (clear) return { mouth: p, end };
    }
    const mouth = line[at(s)]!, end: Pt = [mouth[0], mouth[1] + side * 6];
    // 谷地南北兩側都塞滿時，不能讓支路收在另一座城的門內。沿路另找橫向空地。
    const towns = [...this.near, ...this.far];
    if (!this.dryLand(...end,1.4) || towns.some(q => hypot(q.at[0]-end[0], q.at[1]-end[1]) < 8)) {
      for (const shift of [0, 6, -6, 12, -12, 18, -18, 24, -24, 30, -30]) {
        const p = line[at(s+shift)]!;
        for (const dx of [-9,9,-7,7]) for (const dy of [0,5,-5,8,-8]) {
          const x = p[0]+dx, y = p[1]+dy;
          if (towns.some(q => hypot(q.at[0]-x,q.at[1]-y)<12 || hypot(q.at[0]-p[0],q.at[1]-p[1])<9)) continue;
          if ([...this.stations,...taken].some(q => hypot(q.at[0]-x,q.at[1]-y)<12)) continue;
          if ([.2,.4,.6,.8,1,1.2].every(t => this.dryLand(p[0]+dx*t,p[1]+dy*t,1.4) &&
            (t<.6 || !this.roads.near(p[0]+dx*t,p[1]+dy*t,3)))) return { mouth:p, end:[x,y] };
        }
      }
    }
    return { mouth, end };
  }
  /** 離水至少 margin 的陸地，不在白蝕裡 */
  dryLand(x: number, y: number, margin = 0): boolean { return this.dryGround(x, y, margin) && this.fade(x, y) < 0.02; }
  /** 是不是陸地，不管白霧蓋住了沒有 */
  dryGround(x: number, y: number, margin = 0): boolean {
    return this.land.has(x, y) && !this.tarn.has(x, y) && !alpineLake(x,y) && !this.coast.near(x, y, margin || 0.01) && !this.rivers.near(x, y, HALF.river + margin);
  }
  private crossings(): Bridge[] {
    const out: Bridge[] = [];
    this.roads.lines.forEach((l, line) => l.forEach((p, i) => {
      const q = l[i + 1]; if (!q) return;
      const hit = this.rivers.near((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.9);
      if (!hit || out.some((b) => hypot(b.at[0] - hit.at[0], b.at[1] - hit.at[1]) < 5) || !this.land.has(p[0], p[1])) return;
      const [f, g] = [l[max(0, i - 2)]!, l[min(l.length - 1, i + 3)]!];
      out.push({ at: hit.at, angle: Math.atan2(g[1] - f[1], g[0] - f[0]), line });
    }));
    return out;
  }

  /** 白蝕有多濃；1 為全白，走不進去 */
  fade(x: number, y: number): number { const [a, b] = this.k.finale.at, [size, east] = MIST[this.mist]!; return smooth((1.12 - hypot((x - a! - east) / (118 * size), (y - b!) / (96 * size))) / 0.12); }
  /** 白霧現在退到第幾步 */
  get faded(): number { return this.mist; }
  /** 白霧退到第幾步；露出來的城鎮才走得到。只在走上大地圖以前叫 */
  retreat(step: number): this { const to = clamp(step, 0, MIST.length - 1); if (to !== this.mist) this.graph = undefined; this.mist = to; this.stops = [...this.near, ...this.far.filter((s) => this.fade(s.at[0], s.at[1]) < 0.02)]; return this; }
  /** 走不上去的岩壁：高程算出來的陡坡，加上南嶺和環形谷的岩面 */
  crag(x: number, y: number): boolean { return steepRock(x, y) || rockFace(x, y) > 0.5; }
  /** 山有多深，0–1，只給畫面和地貌用，不管能不能走；從全圖的地形格內插，邊界才不會一格一格 */
  massif(x: number, y: number): number {
    const c = this.grid.cell, u = x / c - 0.5, v = y / c - 0.5, i = floor(u), j = floor(v), at = (a: number, b: number) => (this.grid.terrain[b]?.[a] === '^' ? 1 : 0), s = u - i, t = v - j;
    const m = (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
    return max(rockFace(x,y),m && m + 0.1 * sin(x * 1.3) * Math.cos(y * 1.1));
  }
  /** 驛馬只走大道：路旁、航線上或城鎮邊才叫得到 */
  byRoad(x: number, y: number): boolean { return this.verge(x, y, 4) < 3 || this.ground(x, y) === 'b' || this.stops.some((s) => hypot(s.at[0] - x, s.at[1] - y) < 8); }
  isLand(x: number, y: number): boolean { return this.land.has(x, y); }
  isWoods(x: number, y: number): boolean { return this.woods.has(x, y); }
  isLake(x: number, y: number): boolean { return alpineLake(x,y) || this.isMirrorLake(x,y); }
  isMirrorLake(x: number, y: number): boolean { return this.tarn.has(x, y) && !onIsland(x, y); }
  /** 離大路或小路多遠；路面內為負 */
  verge(x: number, y: number, reach = 6): number {
    const a = this.roads.near(x, y, reach + HALF.road), b = this.trails.near(x, y, reach + HALF.trail);
    return min(a ? a.d - HALF.road : reach, b ? b.d - HALF.trail : reach);
  }
  /** 腳下是什麼：= 大道與小路、b 航線、. 原野、t 森林；~ 水、^ 山崖、? 白蝕 都不能走 */
  ground(x: number, y: number): string {
    if (this.fade(x, y) >= 0.55) return '?';
    if (!this.land.has(x, y)) {
      if (this.stops.some((s) => within(s.at[0] - x, s.at[1] - y, 9))) return 'b';
      const r = this.roads.near(x, y, 7); return r ? 'b' : '~';
    }
    if (this.barriers.length && roped(this.barriers, x, y)) return '^';
    // 這裡只判斷是否小於 0.12 或大於 2.4，截到 2.5 仍能分辨所有邊界。
    const v = this.verge(x, y, 2.5);
    if (v < 0.12) return '=';
    if (onIsland(x, y)) return '^';
    if (this.isLake(x,y) || this.rivers.near(x, y, HALF.river) || this.creek?.(x, y)) return '~';
    if (this.stops.some((s) => within(s.at[0] - x, s.at[1] - y, 5)) || this.stations.some((s) => !s.isle && within(s.at[0] - x, s.at[1] - y, 2.6))) return '=';
    if (v > 2.4 && this.crag(x, y)) return '^';
    return this.woods.has(x, y) ? 't' : '.';
  }
  /** 依腳下地形走一步；貼著山崖或岸邊時能滑行 */
  step(x: number, y: number, dx: number, dy: number): { x: number; y: number } {
    const pace = paceOf(this.ground(x, y)) || 1, ok = (a: number, b: number) => paceOf(this.ground(a, b)) > 0;
    if (ok(x + dx * pace, y + dy * pace)) return { x: x + dx * pace, y: y + dy * pace };
    if (dx && ok(x + dx * pace, y)) return { x: x + dx * pace, y };
    if (dy && ok(x, y + dy * pace)) return { x, y: y + dy * pace };
    return { x, y };
  }
  /** 站得住的地方；舊存檔可能停在現在的水裡或山裡，挪到最近的路上 */
  settle(x: number, y: number): [number, number] {
    // 新的河口灣把灰渡東邊圍成一塊孤島。舊存檔停在那裡的，回到灰渡城門
    const gate = this.k.finale.at, lost = cutOff(x, y) && this.isLand(x, y);
    if (lost && paceOf(this.ground(gate[0]!, gate[1]!))) return [gate[0]!, gate[1]!];
    if (!lost && paceOf(this.ground(x, y))) return [x, y];
    // 新增水道後，舊存檔先在最近的岸邊找落腳點，避免隔著半片原野跳回大道。
    if (!lost && this.isLand(x,y) && !this.fade(x,y) && (this.creek?.(x,y) || this.rivers.near(x,y, HALF.river) || this.isLake(x,y) || onIsland(x,y))) {
      // 寬湖中央也先找可站的岸。離岸較遠時放大步長，增加方向數。
      const reach=this.isLake(x,y) || onIsland(x,y)?120:12;
      for (let d=.25;d<=reach;d+=d<12?.25:1) for(let j=0;j<(d<=12?32:64);j++) {
        const a=j*Math.PI/(d<=12?16:32), u=x+Math.cos(a)*d, v=y+sin(a)*d;
        if (this.isLand(u,v) && paceOf(this.ground(u,v)) && !this.creek?.(u,v) && !cutOff(u,v)) return [u,v];
      }
    }
    // 停在現在的岩壁裡：就近找山腳，不要跨幾十公里移回大道
    if (this.isLand(x,y) && this.ground(x,y)==='^') for (let d=.25;d<=20;d+=.25) for (let j=0;j<32;j++) {
      const a=j*Math.PI/16, u=x+Math.cos(a)*d, v=y+sin(a)*d;
      if (this.isLand(u,v) && paceOf(this.ground(u,v)) && !cutOff(u,v)) return [u,v];
    }
    let best: Pt = this.stops[0]!.at, d = Infinity;
    for (const l of this.roads.lines) for (const p of l) { const e = hypot(p[0] - x, p[1] - y); if (e < d && paceOf(this.ground(p[0], p[1]))) { d = e; best = p; } }
    return [best[0], best[1]];
  }
  /** 各種地貌在這裡的份量，合計為 1 */
  biomes(x: number, y: number): number[] {
    const w = [0, 0, 0, 0, 0, 0];
    for (const h of this.homes) { const d = hypot(h.at[0] - x, h.at[1] - y); w[h.biome]! += 1 / (d * d + 400) ** 1.6; }
    // 雪線在山上，海邊的沙地貼著岸
    const high = max(smooth((520 - y) / 110) * smooth((x - 215) / 60) * smooth((860 - x) / 60), smooth(this.massif(x, y) * 1.6) * smooth((640 - y) / 60));
    const sum = w.reduce((a, b) => a + b, 0), out = w.map((v) => v / sum);
    out[0] = out[0]! * high; out[5]! += 1 - out.reduce((a, b) => a + b, 0);
    if (this.woods.has(x, y)) for (let i = 0; i < 6; i++) out[i] = out[i]! * 0.25 + (i === 1 ? 0.75 : 0);
    const near = this.coast.near(x, y, 9), sand = near ? 1 - smooth(near.d / 9) : 0;
    return out.map((v, i) => v * (1 - sand) + (i === 4 ? sand : 0));
  }
  /** 依份量抽一種；t 是 0–1 的固定雜訊，交界處自然混在一起 */
  biomeAt(x: number, y: number, t: number): number { let s = 0; const w = this.biomes(x, y); for (let i = 0; i < 6; i++) if ((s += w[i]!) > t) return i; return 5; }

  /** 在大區道路上走到哪裡，0–1；不在這條路上回傳 null */
  progress(region: number, x: number, y: number): number | null {
    if (this.closed && !this.roads.near(x, y, 3)) return null;
    const { pts, marks } = this.ways[region]!; let g = 0, best = -1, d = 3;
    for (let i = 0; i < pts.length; i++) { if (i) g += hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]); const e = hypot(pts[i]![0] - x, pts[i]![1] - y); if (e < d) { d = e; best = g; } }
    if (best < 0) return null;
    const leg = max(0, marks.filter((m) => m <= best).length - 1); return leg >= 3 ? 1 : (leg + (best - marks[leg]!) / (marks[leg + 1]! - marks[leg]!)) / 3;
  }

  /** 走得通的路點。part 是第幾塊接在一起的路；重鋪的路網裡，被白霧蓋住的點是 -1，帶路當作沒有 */
  private graph?: { pts: Pt[]; links: number[][]; part: Int32Array } | undefined;
  private paths(): { pts: Pt[]; links: number[][]; part: Int32Array } {
    if (!this.graph) {
      const pts: Pt[] = [], links: number[][] = [], ends: number[] = [];
      // 重鋪的路網裡，小徑只從岔口進出；尾端碰到另一個彎，不可以當近路
      for (const [n, l] of [...this.roads.lines, ...this.trails.lines].entries()) { if (!l.length) continue; const base = pts.length; l.forEach((p, i) => { pts.push(p); links.push([]); if (i) { links[base + i]!.push(base + i - 1); links[base + i - 1]!.push(base + i); } }); ends.push(base); if (!this.laid || n < this.roads.lines.length) ends.push(pts.length - 1); }
      // 重鋪的路網裡，兩條路在半路交會，共用的那一點就是路口
      if (this.laid) {
        const met = new Map<string, number>();
        pts.forEach((p, i) => { const key = p.join(), j = met.get(key); if (j === undefined) met.set(key, i); else { links[i]!.push(j); links[j]!.push(i); } });
      }
      // 端點只接 1.6 單位內的路。首次按「沿路走」時暫借格網找鄰點，
      // 同距離仍選原始序號最小的點，建完圖不再保留這份索引。
      const cells = new Map<number, number[]>(), size = Lines.CELL;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]!, key = floor(p[0] / size) * 4096 + floor(p[1] / size);
        const cell = cells.get(key);
        if (cell) cell.push(i); else cells.set(key, [i]);
      }
      for (const e of ends) {
        const [x, y] = pts[e]!;
        let b = -1, d = 1.6;
        for (let u = floor((x - 1.6) / size); u <= floor((x + 1.6) / size); u++) {
          for (let v = floor((y - 1.6) / size); v <= floor((y + 1.6) / size); v++) {
            const cell = cells.get(u * 4096 + v);
            if (!cell) continue;
            for (const i of cell) {
              if (abs(i - e) < 4) continue;
              const p = pts[i]!, q = hypot(p[0] - x, p[1] - y);
              if (q < d || (q === d && i < b)) { d = q; b = i; }
            }
          }
        }
        if (b >= 0) { links[e]!.push(b); links[b]!.push(e); }
      }
      // 白霧是一道牆，路線要停在霧外面。原本的路網只有往灰渡的盡頭在霧裡，照舊不管，帶路才會一步都不變
      const part = new Int32Array(pts.length).map((_, i) => (this.laid && this.fade(...pts[i]!) >= 0.55 ? -1 : 0));
      let parts = 0;
      for (let i = 0; i < pts.length; i++) {
        if (part[i]) continue;
        const left = [i]; part[i] = ++parts;
        while (left.length) for (const j of links[left.pop()!]!) if (!part[j]) { part[j] = parts; left.push(j); }
      }
      this.graph = { pts, links, part };
    }
    return this.graph;
  }
  /** 離 at 最近的路點是第幾個；環形谷裡外各找各的，附近沒有就是 -1 */
  private nearest(at: Pt): number {
    const { pts, part } = this.paths(), [x, y] = at, inside = insideRim(at);
    let b = -1, d = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]!, dx = p[0] - x, dy = p[1] - y;
      if (part[i]! < 0 || abs(dx) >= d || abs(dy) >= d) continue;
      const q = hypot(dx, dy);
      if (q < d && insideRim(p) === inside) { b = i; d = q; }
    }
    return b;
  }
  /** 這裡的路是第幾塊。同一塊才沿著路走得到；沒有路可以走是 -1 */
  part(at: Pt): number { const i = this.nearest(at); return i < 0 ? -1 : this.paths().part[i]!; }
  /** 第 part 塊的路上，離 at 最近的一點 */
  closest(at: Pt, part: number): Pt | null {
    const g = this.paths(); let best: Pt | null = null, d = Infinity;
    g.pts.forEach((p, i) => { const q = g.part[i] === part ? hypot(p[0] - at[0], p[1] - at[1]) : Infinity; if (q < d) { d = q; best = p; } });
    return best;
  }
  /** 接不起來的兩塊路，離得最近的那兩點。路點很密，隔幾點看一個就夠 */
  gap(from: number, to: number): readonly [Pt, Pt] | null {
    const { pts, part } = this.paths(), side = (k: number) => pts.filter((_, i) => part[i] === k && !(i % 4)), others = side(to); let best: readonly [Pt, Pt] | null = null, d = Infinity;
    for (const p of side(from)) for (const q of others) { const dx = p[0] - q[0], dy = p[1] - q[1], e = dx * dx + dy * dy; if (e < d) { d = e; best = [p, q]; } }
    return best;
  }
  /** 沿著路走到 to：回傳一串路點，起點先走到最近的路上。沿著路走不到就是空的 */
  route(from: Pt, to: Pt): Pt[] {
    const { pts, links, part } = this.paths(), nearest = (at: Pt) => this.nearest(at);
    const water=(x:number,y:number)=>this.ground(x,y)==='~';
    const entry=backFromCart(from,water);
    from=entry.at(-1)??from;
    const start=nearest(from);
    if (start < 0) return [];
    const shore=shoreEntry(from,pts[start]!,water);
    const z = nearest(to), bank = shore ? nearest(shore) : start, a = part[bank] === part[z] ? bank : start;
    if (z < 0 || part[a] !== part[z]) return [];
    const dist = new Float64Array(pts.length).fill(Infinity), prev = new Int32Array(pts.length).fill(-1), open = new Set([a]);
    dist[a] = 0;
    while (open.size) {
      let i = -1; for (const j of open) if (i < 0 || dist[j]! < dist[i]!) i = j;
      open.delete(i); if (i === z) break;
      for (const j of links[i]!) { if (part[j]! < 0) continue; const d = dist[i]! + hypot(pts[j]![0] - pts[i]![0], pts[j]![1] - pts[i]![1]); if (d < dist[j]!) { dist[j] = d; prev[j] = i; open.add(j); } }
    }
    const way: Pt[] = []; for (let i = z; i >= 0; i = prev[i]!) way.push(pts[i]!);
    way.reverse();
    // 站在兩橋中間時，最近的路點可能在背後那座橋上。仍保留路點個數與轉角順序，
    // 只把起訖點收在所在路段的垂足，避免「沿路走」倒退去叫另一座橋的名字。
    const trim=(p:Pt,i:number,j:number)=>{
      const a=way[i]!,b=way[j]!,dx=b[0]-a[0],dy=b[1]-a[1];
      const t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy || 1);
      if (t<=0 || t>=1) return;
      const x=a[0]+t*dx,y=a[1]+t*dy;
      if (hypot(x-p[0],y-p[1])<HALF.road && this.ground(...p)==='=' && this.ground(x,y)==='=') way[i]=[x,y];
    };
    if (way.length>1) {
      trim(from,0,1);
      trim(to,way.length-1,way.length-2);
    }
    return entry.concat(approachByPass(from,way,water));
  }
}
