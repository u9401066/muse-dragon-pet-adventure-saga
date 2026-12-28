// 只盤點路心與推估溪線。此離線工具不參與地圖繪製、尋路、碰撞或任務判定。
import { inferredStreams } from '../../../src/engine/landform/network.ts';
import { courseNames } from '../../../src/engine/landform/hydrograph.ts';
import { realm } from '../../../src/ui/realm.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { SCALE, type Pt } from '../../../src/engine/realm.ts';
import { onBridge, spans } from '../../../src/engine/bridges.ts';

type Stream = { path: readonly Pt[]; area: number; flow: number; sink: number };
type Route = { id: string; name: string; path: readonly Pt[]; arc: number[] };
type Segment = { route: Route; i: number };
const world = realm(), km = world.k.geo.kmPerUnit, field = heights();
const distance = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
const eps = 1e-8;

function roadName(i: number, end: Pt) {
  if (i === world.shore) return '海岸大道';
  const link = world.crossroads[i - (world.roads.lines.length - world.crossroads.length)];
  if (link) return link.name;
  const region = world.k.regions[i];
  if (region) return region.name + '大道';
  const place = [...world.stops, world.k.finale].find(s => distance(s.at, end) < 1);
  return place ? '往' + place.name : '岔路' + i;
}

// 路段依外接矩形放入格網。查詢只篩候選，交點仍由兩條線段精算。
const cells = new Map<number, Segment[]>();
function bins(a: Pt, b: Pt, visit: (k: number) => void) {
  const bin = (v: number) => Math.floor(v / 8);
  for (let x = bin(Math.min(a[0], b[0])); x <= bin(Math.max(a[0], b[0])); x++)
    for (let y = bin(Math.min(a[1], b[1])); y <= bin(Math.max(a[1], b[1])); y++) visit(x * 4096 + y);
}
function add(path: readonly Pt[], id: string, name: string) {
  const arc = [0], route = { id, name, path, arc };
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, b = path[i]!, d = distance(a, b);
    arc.push(arc[i - 1]! + d);
    if (!d) continue;
    const segment = { route, i };
    bins(a, b, k => {
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k)!.push(segment);
    });
  }
}
world.roads.lines.forEach((p, i) => add(p, '路' + i, roadName(i, p.at(-1)!)));
world.trails.lines.forEach((p, i) => {
  const s = world.spots[i]!;
  add(p, '徑' + i, world.k.regions[s.region]!.name + '小徑' + (s.fork + 1));
});

function intersect(a: Pt, b: Pt, c: Pt, d: Pt) {
  const x = b[0] - a[0], y = b[1] - a[1], u = d[0] - c[0], v = d[1] - c[1];
  const dx = c[0] - a[0], dy = c[1] - a[1], det = x * v - y * u;
  if (Math.abs(det) < 1e-12) {
    if (Math.abs(dx * y - dy * x) > 1e-12) return;
    const t = (dx * x + dy * y) / (x * x + y * y), s = t + (x * u + y * v) / (x * x + y * y);
    const lo = Math.max(0, Math.min(t, s)), hi = Math.min(1, Math.max(t, s));
    if (hi >= lo) return { t: (lo + hi) / 2, angle: 0, kind: hi > lo ? '重疊段中點' : '接點' };
    return;
  }
  const t = (dx * v - dy * u) / det, s = (dx * y - dy * x) / det;
  if (Math.min(t, s) < -eps || Math.max(t, s) > 1 + eps) return;
  const angle = Math.atan2(Math.abs(det), Math.abs(x * u + y * v)) * 180 / Math.PI;
  return { t, angle, kind: Math.min(t, s, 1 - t, 1 - s) < eps ? '接點' : '穿越' };
}

function point({ path, arc }: Route, at: number): Pt {
  if (at <= 0) return path[0]!;
  const i = arc.findIndex(v => v >= at);
  if (i < 0) return path.at(-1)!;
  return mix(path[i - 1]!, path[i]!, (at - arc[i - 1]!) / (arc[i]! - arc[i - 1]!));
}

function bridgeAt([x, y]: Pt) {
  const deck = onBridge(world, x * SCALE, y * SCALE);
  if (deck) return deck.gate.name + '（橋面）';
  for (const b of spans(world)) {
    const dx = x * SCALE - b.x, dy = y * SCALE - b.y;
    const d = Math.hypot(Math.abs(dx * b.c + dy * b.s) - b.span / 2, dy * b.c - dx * b.s);
    if (d / SCALE * km <= .5) return b.gate.name + '（橋頭附近）';
  }
  return '';
}

function describe({ route, i }: Segment, hit: NonNullable<ReturnType<typeof intersect>>, stream: Stream, index: number) {
  const { path, arc, name, id } = route;
  const at = mix(path[i - 1]!, path[i]!, hit.t);
  const s = arc[i - 1]! + (arc[i]! - arc[i - 1]!) * hit.t;
  const before = Math.max(0, s - .5 / km), after = Math.min(arc.at(-1)!, s + .5 / km);
  const a = point(route, before), b = point(route, after);
  const u = at[0] - a[0], v = at[1] - a[1], x = b[0] - at[0], y = b[1] - at[1];
  const turn = Math.min(s - before, after - s) < eps ? null :
    Math.atan2(Math.abs(u * y - v * x), u * x + v * y) * 180 / Math.PI;
  const z = field.elevation(...at);
  const grade = (p: Pt, run: number) => run < eps ? 0 : Math.abs(field.elevation(...p) - z) / (run * km * 10);
  const slope = Math.max(grade(a, s - before), grade(b, after - s));
  return { id, name, index, at, station: s * km, bridge: bridgeAt(at), slope, turn, ...hit,
    area: stream.area, flow: stream.flow, sink: stream.sink, repeated: false };
}
type Row = ReturnType<typeof describe>;

export function crossings(streams: readonly Stream[]) {
  const rows = new Map<string, Row>();
  streams.forEach((stream, index) => {
    for (let j = 1; j < stream.path.length; j++) {
      const c = stream.path[j - 1]!, d = stream.path[j]!;
      if (!distance(c, d)) continue;
      bins(c, d, key => {
        for (const segment of cells.get(key) ?? []) {
          const { route, i } = segment, { path } = route;
          const hit = intersect(path[i - 1]!, path[i]!, c, d);
          if (!hit) continue;
          const p = mix(path[i - 1]!, path[i]!, hit.t);
          if (!world.isLand(...p)) continue; // 三燈灣海上航線
          const id = [route.id, index, ...p.map(v => Math.round(v / eps))].join('/');
          if (!rows.has(id)) rows.set(id, describe(segment, hit, stream, index));
        }
      });
    }
  });
  const list = [...rows.values()].sort((a, b) => a.id.localeCompare(b.id, 'zh-TW', { numeric: true }) || a.station - b.station);
  for (const [i, row] of list.entries()) {
    const prev = list[i - 1];
    if (prev && row.id === prev.id && row.station - prev.station <= 1) prev.repeated = row.repeated = true;
  }
  return list;
}

// 石磨溪的設計河線與格網推估會稍有偏移，核對點周圍一公里一併保留。
export const millBridgeSites:Pt[]=[[585,716],[675,755]];
function advice(r: Row) {
  if(r.sink===2 && millBridgeSites.some(p=>distance(p,r.at)*km<=1))return '石磨溪下游保留橋位';
  if (r.bridge) return '先核對既有橋位';
  if (r.kind !== '穿越' || r.turn === null) return '先辨明接觸或穿越';
  if (r.repeated || r.turn >= 15 || r.slope >= 4 || r.angle < 30) return '比較改道與換橋位';
  if (r.area >= 100 || r.flow >= 2) return '先量河槽再評估橋位';
  return '核對小橋或涵洞';
}

const sinks = [...courseNames, '鏡湖', '直接入海'];
function csv(rows: Row[]) {
  const header = '路線序號,路名,溪段序號,流域,王國X,王國Y,沿路公里,相交形式,路溪夾角度,道路轉向度,較陡側縱坡百分比,一公里內另有交點,既有橋位,溪段末集水平方公里,溪段末年均流量立方公尺每秒,初步建議（待核對）';
  return [header, ...rows.map(r => [
    r.id, r.name, r.index, sinks[r.sink], ...r.at.map(v => v.toFixed(4)), r.station.toFixed(3),
    r.kind, r.angle.toFixed(1), r.turn?.toFixed(1), r.slope.toFixed(2), r.repeated ? '是' : '否',
    r.bridge || '無', r.area, r.flow, advice(r),
  ].join(','))].join('\n');
}

function summary(rows: Row[], count: number) {
  const trails = rows.filter(r => r.id.startsWith('徑')).length;
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(advice(r), (totals.get(advice(r)) ?? 0) + 1);
  const first = [...rows].sort((a, b) => b.flow - a.flow).slice(0, 3);
  const steep = [...rows].sort((a, b) => b.slope - a.slope).slice(0, 1);
  const bend = [...rows].sort((a, b) => (b.turn ?? 0) - (a.turn ?? 0)).slice(0, 1);
  const examples = new Set([...rows.filter(r => r.bridge), ...bend, ...steep, ...first]);
  return [
    '# 全境推估溪線與道路交點（待核對）',
    '',
    `比對 ${count} 段推估溪線，找到 ${rows.length} 筆交點，道路 ${rows.length - trails} 筆、小徑 ${trails} 筆。涉及 ${new Set(rows.map(r => r.index)).size} 個溪段，其中有些溪段多次穿過路線。同一路線前後一公里內另有交點的共 ${rows.filter(r => r.repeated).length} 筆。交點筆數不能直接當成新橋數。本次保留全部道路、橋梁與通行規則。`,
    '',
    '## 石磨溪下游預留橋位',
    '',
    '（585,716）及（675,755）兩處留給橋梁，不設踏石。核對點周圍一公里的推估交點一併標出，待水文與路線核定後才選橋址。與舊橋接近處須先查同一橋台能否共用。此清冊不增修八座既有橋梁。',
    '',
    '## 初步分組',
    '',
    ...Array.from(totals, ([label, n]) => `- ${label}，${n} 筆。`),
    '',
    '依序查既有橋面判定區和兩端半公里內的橋頭、折線端點或重疊段，再看同路密集交點、道路轉向達 15 度、縱坡達 4% 或路溪夾角小於 30 度處。其餘交點若溪段末集水達 100 平方公里或年均流量達每秒 2 立方公尺，先核對較大河槽。這些門檻只用來安排複核順序。溪段末的數值不能當成交點處的流量或洪水量。',
    '',
    '## 既有橋位、最大轉彎、最陡縱坡及溪段末流量較大的交點',
    '',
    '| 路線 | 溪段 | 王國座標 | 轉向 | 縱坡 | 末點流量（立方公尺／秒） | 待核對 |',
    '| --- | ---: | --- | ---: | ---: | ---: | --- |',
    ...Array.from(examples, r => `| ${r.name} | ${r.index} | ${r.at.map(v => v.toFixed(2)).join('，')} | ${r.turn?.toFixed(1) ?? '—'}° | ${r.slope.toFixed(2)}% | ${r.flow.toFixed(2)} | ${r.bridge || advice(r)} |`),
    '',
    '路線與溪段序號從 0 起算，依當次 Realm 道路、小徑及 inferredStreams() 的陣列順序。按路心與溪線逐段求交，略過海上航程。同一路線、同一溪段共用端點只算一次。從交點沿路兩側各量半公里，遇路端就縮短。兩側連線的轉向角與兩側平均縱坡的較大值用來比較路形。格網解析度為 250 公尺，細小彎折須回圖確認。',
    '',
    '在專案根目錄重跑。省略參數可先預覽摘要。',
    '',
    '```sh',
    'bun assets/map/height074/crossing-plan.ts --write',
    'bun assets/map/height074/crossing-plan.ts --csv > /tmp/crossing-plan.csv',
    '```',
    '',
  ].join('\n');
}

if (import.meta.main) {
  const streams = inferredStreams(), rows = crossings(streams);
  if (process.argv.includes('--csv')) console.log(csv(rows));
  else if (process.argv.includes('--write')) await Bun.write(import.meta.dir + '/crossing-plan.md', summary(rows, streams.length));
  else process.stdout.write(summary(rows, streams.length));
}
