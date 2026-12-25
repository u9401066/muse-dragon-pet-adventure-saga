/** 長明城到石磨鎮。沿用王國座標，僅把地圖單位換成世界像素，渲染時才投影。 */
import { Realm, SCALE, type Shape } from '../../../src/engine/realm.ts';
import type { Kingdom, Station, Terrain } from '../../../src/content/schema.ts';
import kingdom from '../../../src/content/maps/kingdom.json';
import shape from '../../../src/content/maps/kingdom-shape.json';
import terrain from '../../../src/content/maps/kingdom-terrain.json';
import stations from '../../../src/content/maps/kingdom-stations.json';
import { sizes } from '../station-fit/sizes.ts';
import { setback } from '../station-fit/verge.ts';

// 試走只帶地理資料。正式版接上時可共用 realm()，不必重建王國。
const world = new Realm(kingdom as unknown as Kingdom, shape as unknown as Shape, terrain as Terrain, stations.stations as unknown as Station[]);
const start = world.k.center.at, finish = world.k.regions[0]!.stops[0]!.at;
const gate = (key: 'castle' | 'millstone', width: number) => {
  const [w, h] = sizes['relief-' + key]!, height = h * width / w;
  const [x, y] = key === 'castle' ? [start[0] * SCALE, start[1] * SCALE - 96]
    : setback(world, finish[0] * SCALE, finish[1] * SCALE, width, height, false);
  return { key, width, height, x, y };
};
export const gates = [gate('castle', 620), gate('millstone', 362)] as const;

// 王國第一條大道繞過城堡東側。直接截取既有路點，省下啟動時為整個王國建尋路圖的成本。
const north = world.roads.lines[0]!, end = north.indexOf(world.ways[0]!.pts[0]!);
if (end < 1) throw Error('找不到石磨鎮路口');
const pts = [...north.slice(0, end + 1), finish].map(([x, y]) => ({ x: x * SCALE, y: y * SCALE }));
const distance = new Float64Array(pts.length);
for (let i = 1; i < pts.length; i++) {
  const a = pts[i - 1]!, b = pts[i]!;
  distance[i] = distance[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y);
}

export const route = {
  length: distance[pts.length - 1]!,
  at(s: number) {
    let lo = 0, hi = pts.length - 1;
    s = Math.max(0, Math.min(distance[hi]!, s));
    while (hi - lo > 1) {
      const i = (hi + lo) >> 1;
      if (s < distance[i]!) hi = i; else lo = i;
    }
    const a = pts[lo]!, b = pts[hi]!, len = distance[hi]! - distance[lo]!;
    const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len, step = s - distance[lo]!;
    return { x: a.x + step * dx, y: a.y + step * dy, dx, dy };
  },
};

interface Segment { x: number; y: number; dx: number; dy: number; scale: number }
const roads: Segment[] = [];
for (const line of [...world.roads.lines, ...world.trails.lines]) {
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]!, [bx, by] = line[i]!;
    const dx = (bx - ax) * SCALE, dy = (by - ay) * SCALE;
    if (dx || dy) roads.push({ x: ax * SCALE, y: ay * SCALE, dx, dy, scale: 1 / (dx * dx + dy * dy) });
  }
}
function squared(x: number, y: number, s: Segment) {
  const u = x - s.x, v = y - s.y, t = Math.max(0, Math.min(1, (u * s.dx + v * s.dy) * s.scale));
  const a = u - t * s.dx, b = v - t * s.dy;
  return a * a + b * b;
}

// 每格只保留可能最近的線段。格中心的最近距離加一條對角線，足以涵蓋四角。
const CELL = 128, cells = new Map<number, Segment[]>(), blocks = new Map<number, Segment[]>();
function candidates(i: number, j: number, size: number, source: Segment[]) {
  const x = (i + .5) * size, y = (j + .5) * size;
  let best = Infinity;
  for (const s of source) best = Math.min(best, squared(x, y, s));
  const bound = (Math.sqrt(best) + Math.SQRT2 * size) ** 2;
  return source.filter(s => squared(x, y, s) <= bound);
}

/** 與最近道路中心線的平面距離，包含岔路，單位為世界像素。 */
export function edge(x: number, y: number) {
  const i = Math.floor(x / CELL), j = Math.floor(y / CELL), key = i * 4096 + j;
  let list = cells.get(key);
  if (!list) {
    const a = i >> 3, b = j >> 3, block = a * 4096 + b;
    let nearby = blocks.get(block);
    if (!nearby) { nearby = candidates(a, b, CELL * 8, roads); blocks.set(block, nearby); }
    list = candidates(i, j, CELL, nearby);
    cells.set(key, list);
  }
  let best = Infinity;
  for (let k = 0; k < list.length; k++) best = Math.min(best, squared(x, y, list[k]!));
  return Math.sqrt(best);
}

function ease(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}
const south = start[1] * SCALE, span = south - finish[1] * SCALE;

/** 兩處門前各留平臺。坡面及腳點共用此高度，已知距路距離時可省一次取樣。 */
export function ground(x: number, y: number, d = edge(x, y)) {
  const t = south - y;
  const apron = ease((Math.min(t, span - t) - 150) / 580);
  const road = 112 * ease((t - 150) / (span - 300));
  if (!apron) return road;
  const rise = 29 * Math.sin(t / 385) + 12 * Math.sin(t / 172);
  const slope = ease((d - 48) / 425);
  const hills = 70 + 34 * Math.sin(x / 157 + t / 553) + 20 * Math.cos(x / 76 - t / 307);
  return road + apron * (rise + slope * hills);
}
