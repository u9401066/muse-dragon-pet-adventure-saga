#!/usr/bin/env bun
/**
 * 照規劃好的座標鋪路：bun scripts/lay-roads.ts <資料夾> [--dry|--apply|--undo|--check] [--pictures] [--out <資料夾>]。
 * 資料夾裡要有 routes.json、bridges.json、crossings.json，還可以有 lay.json（牌子改立在哪條路、哪幾段旅程可以走不到）。
 * 規劃改了只換資料，不必改這支程式。
 *   --dry      （預設）只列出會改什麼、哪些搬不動要人看，一個檔都不寫
 *   --apply    寫進工作樹，再重算岩壁格。規劃寫得不完整就停下來，一個檔都不寫；加 --pictures 連兩張全圖一起重畫（要 ImageMagick 和 Chromium，路徑寫在 CHROME_BIN）
 *   --undo     把上一次 --apply 動過的檔原封不動放回去
 *   --check    套好以後用遊戲自己的走路程式驗：旅程、里程、每個年級開的路和故事、岔口的落腳處。有一項不對，離開碼就不是 0
 * 流程和還要人做的事在 docs/road-contract.md〈照資料鋪路〉。
 */
import '../src/ui/packs-all.ts';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { newGates } from '../src/content/crossings.ts';
import kingdomShape from '../src/content/maps/kingdom-shape.json';
import { laidIn, type Laid, type LaidRoad, type Span } from '../src/engine/laid.ts';
import { creekHalf, channels, feeders } from '../src/engine/landform/streams.ts';
import { tributaries } from '../src/engine/landform/tributaries.ts';
import { waterAt } from '../src/engine/creeks.ts';
import { roadWater } from '../assets/map/crossings070/works.ts';
import type { Openings } from '../src/engine/openings.ts';
import { netOf, type Relaying, type Stretch } from '../src/engine/resettle.ts';
import { onBridge } from '../src/engine/bridges.ts';
import { HALF, length, Realm, SCALE, type Pt, type Shape } from '../src/engine/realm.ts';
import { kingdom, scriptOf, terrain } from '../src/ui/content.ts';
import { pagesBefore, stations, tracesBefore } from '../src/ui/realm.ts';

type P = [number, number];
interface Segment { id: string; road: string; name: string; level: string; kind: string; look: string; from: string; to: string; pts: P[]; km: number; openKey: string; openStory: { id: string; when: 'during' | 'after' } | null; drawnKm?: number[][] }
interface Crossing { build?: string; id: string; at: P; road: string; type: string; rank: string; river: string; status?: string; name?: string }
interface Place { id: string; title?: string; name?: string; region?: string; fork?: number; grade?: number; mouth?: P; at: P; doubt: string; sure: boolean }
/** 規劃資料用到的欄位；其他的是給人看的 */
export interface Survey {
  roads: Segment[]; nodes: Record<string, P>; avenues: { name: string; segments: string[] }[];
  barriers: { name: string; at: P; road: string }[]; signs: { name: string; at: P; place: string }[];
  existingRoads: { line: number; name: string; plan: string; newRoads: string[] }[];
  oldSaves: { stretches: { line: number; fromAt: P; toAt: P; sendAt: P; sendTo: string }[] };
  moveSights: { id: string; to: P }[]; moveTraces: { id: string; to: P }[];
  journeys: { from: string; to: string; grade: string; km: number; needKm: number[] | null; segments: string[]; source?: string }[];
  rides?: { name: string; from: string; to: string; km: number; days: number; leavesRoadAt: P; offRoadKm: number; ptsOffRoad: P[] }[];
  version: string;
  bridges: Crossing[]; culverts: { at: P; road: string }[];
  forks: Place[]; stations: Place[];
  /** 拿掉的橫路上那幾面觀察牌改立在哪條新路旁：併進哪條就跟到哪條；沒有併的寫 near，立在牌子說的小站附近 */
  follow?: Readonly<Record<string, { road: string; near?: string }>>;
  /** 主人同意先走不到、或先繞遠路的旅程。沒寫在這裡的，--check 就不過 */
  journeyOk?: { from: string; to: string; grade: string; why: string }[];
}
/** 已經鋪在遊戲裡的那一份 */
export interface Prior { realm: Realm; net: string }
export interface Laying { laid: Laid; openings: Openings; /** 舊存檔：原本的路換過來；已經鋪過一次的，再加從上一份換過來 */ moves: Relaying[]; /** 規劃寫得不完整，不能鋪 */ stop: string[]; /** 搬不動、要人看的 */ see: string[]; /** 會改什麼 */ told: string[] }

const { abs, atan2, cos, hypot, sin, max, min, round } = Math;
const far = (a: Pt, b: Pt) => hypot(a[0] - b[0], a[1] - b[1]);
const neat = (p: Pt): P => [round(p[0] * 100) / 100, round(p[1] * 100) / 100];
const say = (p: Pt) => `(${round(p[0])},${round(p[1])})`;
/** 故事在第幾卷：代號裡就有年級（ch-g6-…、m6-…、q6-…） */
const volumeOf = (story: string): number => Number(/^(?:ch-g|[a-z])([3-7])/.exec(story)?.[1] ?? 0);
const known = (story: string): boolean => { try { return !!scriptOf(story).nodes; } catch { return false; } };
/** 這一段的開路條件哪裡寫得不對；沒有問題是 null。寫錯了照樣鋪，路會變成一開始就開 */
function badKey({ openKey: key, openStory: story }: Pick<Segment, 'openKey' | 'openStory'>): string | null {
  if (!/^(START|NEVER|g[3-7])$/.test(key)) return `openKey 寫的是「${key}」，看不懂`;
  if (key === 'START') return story ? '寫著一開始就開，又寫了等哪段故事' : null;
  if (!story) return key === 'NEVER' ? null : `寫著 ${key} 才開，但是沒寫哪一段故事`;
  if (!known(story.id)) return `等的故事 ${story.id} 找不到`;
  if (story.when !== 'during' && story.when !== 'after') return `openStory.when 要寫 during 或 after`;
  return key !== 'NEVER' && volumeOf(story.id) !== Number(key.slice(1)) ? `寫著 ${key} 才開，等的故事 ${story.id} 卻不是那個年級的` : null;
}
export const survey = (dir: string): Survey => {
  const read = (f: string) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as object;
  return { ...read('bridges.json'), ...read('crossings.json'), ...read('routes.json'), ...(existsSync(join(dir, 'lay.json')) ? read('lay.json') : {}) } as Survey;
};
/** 原本的王國，不管現在鋪了沒有：換位置、認舊橋都拿它當起點 */
export const former = (): Realm => new Realm(kingdom, kingdomShape as unknown as Shape, terrain, stations, waterAt);
const future = (laid: Laid): Realm => new Realm(kingdom, kingdomShape as unknown as Shape, terrain, stations, roadWater, undefined, laid);

/** 折線上離 p 最近的一點：第幾點之後、走了多遠、離多遠 */
function foot(line: readonly Pt[], p: Pt): { at: P; d: number; gone: number; angle: number } {
  let best = { at: [...line[0]!] as P, d: Infinity, gone: 0, angle: 0 }, gone = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!, u = b[0] - a[0], v = b[1] - a[1], long = hypot(u, v), t = max(0, min(1, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (long * long || 1))), at: P = [a[0] + u * t, a[1] + v * t], d = far(at, p);
    if (d < best.d) best = { at, d, gone: gone + long * t, angle: atan2(v, u) };
    gone += long;
  }
  return best;
}
/** 從頭走 want 單位會到哪裡 */
function along(line: readonly Pt[], want: number): { at: P; angle: number } {
  let gone = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!, long = far(a, b);
    if (gone + long >= want || i === line.length - 1) { const t = long ? min(1, max(0, (want - gone) / long)) : 0; return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], angle: atan2(b[1] - a[1], b[0] - a[0]) }; }
    gone += long;
  }
  return { at: [...line[0]!] as P, angle: 0 };
}
/** 兩點之間那一截，頭尾切齊 */
function between(line: readonly Pt[], from: number, to: number): P[] {
  let gone = 0; const out: P[] = [along(line, from).at];
  for (let i = 1; i < line.length; i++) { gone += far(line[i - 1]!, line[i]!); if (gone > from + 0.01 && gone < to - 0.01) out.push([...line[i]!] as P); }
  return [...out, along(line, to).at];
}
/** 抽掉幾乎在一直線上的點，存檔換位置用不到那麼細 */
function thinOut(line: readonly Pt[], slack = 0.3): P[] {
  if (line.length < 3) return line.map(neat);
  const a = line[0]!, b = line.at(-1)!; let far0 = 0, k = 0;
  for (let i = 1; i < line.length - 1; i++) { const d = foot([a, b], line[i]!).d; if (d > far0) { far0 = d; k = i; } }
  return far0 <= slack ? [neat(a), neat(b)] : [...thinOut(line.slice(0, k + 1), slack).slice(0, -1), ...thinOut(line.slice(k), slack)];
}

/** 腳下是哪一種水：大河、支流、小溪；不是水就是 null */
function wetness(r: Realm, [x, y]: Pt, extra = 0): 'river' | 'feeder' | 'brook' | null {
  const river = r.rivers.near(x, y, HALF.river + extra);
  if (river && river.line !== r.rivers.lines.length - 1) return 'river';
  const arm = feeders.near(x, y, 4); if (arm && arm.d < tributaries[arm.line]!.half + extra) return 'feeder';
  const brook = channels.near(x, y, 4); return brook && brook.d < creekHalf[brook.line]! + extra ? 'brook' : null;
}
/** 路和水面交會的地方：每一處涉水的中點 */
function fords(r: Realm, line: readonly Pt[]): { at: P; angle: number; kind: string; wide: number }[] {
  const out: { at: P; angle: number; kind: string; wide: number }[] = [], total = length(line); let from = -1, kind = '';
  for (let s = 0; s <= total; s += 0.1) {
    const { at } = along(line, s), k = r.isLand(...at) ? wetness(r, at) : null;
    // 匯流處兩條水緊貼著，各算一處，才放得下兩座橋
    if (from >= 0 && k !== kind) { out.push({ ...along(line, (from + s) / 2), kind, wide: s - from }); from = -1; }
    if (k && from < 0) { from = s; kind = k; }
  }
  return out;
}

/** 一段一段接成一條一條：同一條路、同一個時候打開的接在一起 */
function chain(list: readonly Segment[]): Segment[][] {
  const left = [...list], out: Segment[][] = [];
  const turn = (s: Segment): Segment => ({ ...s, from: s.to, to: s.from, pts: s.pts.slice().reverse(), ...(s.drawnKm ? { drawnKm: s.drawnKm.map(([a, b]) => [s.km - b!, s.km - a!]).reverse() } : {}) });
  while (left.length) {
    const run = [left.shift()!];
    for (;;) {
      const head = run[0]!, tail = run.at(-1)!, i = left.findIndex((s) => [s.from, s.to].some((n) => n === tail.to || n === head.from));
      if (i < 0) break;
      const s = left.splice(i, 1)[0]!;
      if (s.from === tail.to) run.push(s); else if (s.to === tail.to) run.push(turn(s)); else if (s.to === head.from) run.unshift(s); else run.unshift(turn(s));
    }
    out.push(run);
  }
  return out;
}
/** 接好的一條路：點、每一段從第幾點到第幾點 */
function weld(run: readonly Segment[], id: string, avenue: boolean): { road: LaidRoad; at: Map<string, Span> } {
  const pts: P[] = [], at = new Map<string, Span>(), thin: Span[] = [], trail: Span[] = [], bare: Span[] = [];
  const add = (list: Span[], span: Span) => { const last = list.at(-1); if (last && last[1] === span[0]) list[list.length - 1] = [last[0], span[1]]; else list.push(span); };
  for (const s of run) {
    const from = max(0, pts.length - 1); pts.push(...s.pts.slice(pts.length ? 1 : 0).map(neat));
    const span: Span = [from, pts.length - 1]; at.set(s.id, span);
    if (s.level === '小徑') add(trail, span); else if (avenue && s.level === '車路') add(thin, span);
    if (s.drawnKm) {
      // 只畫看得見的那幾截，中間的當作長滿草
      const km = s.pts.map((_, i) => length(s.pts.slice(0, i + 1)) / 4), near = (want: number) => from + km.reduce((b, k, i) => (abs(k - want) < abs(km[b]! - want) ? i : b), 0);
      let gone = 0; for (const [a, b] of [...s.drawnKm, [s.km, s.km]]) { if (a! - gone > 0.3) bare.push([near(gone), near(a!)]); gone = b!; }
    }
  }
  return { road: { id, sections: run.map(q => q.id), name: run[0]!.name.replace(/（.*）/, ''), pts, ...(thin.length ? { thin } : {}), ...(trail.length ? { trail } : {}), ...(bare.length ? { bare } : {}) }, at };
}

/** 這幾種牌子說的是某一條河、某一面岩壁，搬到別處字就不對了。離路太遠只報告，不動 */
const FIXED = /^(bank|cleft|school|border)-/;

export function lay(s: Survey, was: Realm = former(), prior?: Prior): Laying {
  const see: string[] = [], told: string[] = [], stop: string[] = [], by = new Map(s.roads.map((q) => [q.id, q]));
  // 兩頭對齊路口，接在同一個路口的路才會共用同一點
  for (const q of s.roads) { q.pts[0] = s.nodes[q.from]!; q.pts[q.pts.length - 1] = s.nodes[q.to]!; }
  for (const q of s.roads) { const bad = badKey(q); if (bad) stop.push(`路「${q.name}」（${q.id}）${bad}`); }
  // ── 路 ──
  const sea = (q: Segment) => q.kind === '航線', key = (q: Segment) => `${sea(q) ? 'sea' : q.road}/${q.openStory?.id ?? ''}/${q.openStory?.when ?? ''}`;
  const walkable = s.roads.filter((q) => q.openKey !== 'NEVER' && q.kind !== '渡口'), taken = new Set<string>(), roads: LaidRoad[] = [], where = new Map<string, { road: number; span: Span }>(), openings: Record<string, { story: string; when: 'during' | 'after'; volume: number }> = {};
  const put = (run: readonly Segment[], id: string, avenue = false) => {
    const { road, at } = weld(run, id, avenue);
    for (const [seg, span] of at) { taken.add(seg); where.set(seg, { road: roads.length, span }); }
    roads.push(road);
    const { openStory } = run[0]!;
    if (openStory) openings[id] = { story: openStory.id, when: openStory.when, volume: volumeOf(openStory.id) };
  };
  s.avenues.forEach((a, i) => {
    const mine = a.segments.filter((id) => !taken.has(id)).map((id) => by.get(id)!), runs = chain(mine);
    if (runs.length !== 1) stop.push(`${a.name}去掉和別條共用的，剩下 ${runs.length} 截，接不成一條`);
    if (a.segments.some((id) => by.get(id)!.openKey !== 'START')) stop.push(`${a.name}有一段一開始沒有打開，五境大道要一直走得通`);
    // 從長明城那一頭走到塔
    const run = runs[0]!, order = a.segments.indexOf(run[0]!.id) <= a.segments.indexOf(run.at(-1)!.id);
    put(order ? run : chain(run.map((q) => ({ ...q, from: q.to, to: q.from, pts: q.pts.slice().reverse() })).reverse())[0]!, kingdom.regions[i]!.id, true);
  });
  const others = new Map<string, Segment[]>();
  for (const q of walkable) if (!taken.has(q.id)) others.set(key(q), [...(others.get(key(q)) ?? []), q]);
  const coast = s.existingRoads.find((e) => e.line === was.shore)!.newRoads[0]!, mist = s.existingRoads.find((e) => e.line === was.roadIds.indexOf('mist-road'))!.newRoads[0]!;
  const runs = [...others.values()].flatMap(chain).sort((a, b) => Number(b.some((q) => q.id === coast)) - Number(a.some((q) => q.id === coast))), used = new Set(roads.map((q) => q.id));
  for (const run of runs) {
    let id = run.some((q) => q.id === mist) ? 'mist-road' : sea(run[0]!) ? run[0]!.id : run[0]!.road;
    for (let n = 2, base = id; used.has(id); n++) id = `${base}-${n}`;
    used.add(id); put(run, id);
  }
  const ways = s.avenues.map((a) => {
    const out: [number, number, number][] = []; let here = '長明城';
    for (const id of a.segments) {
      const q = by.get(id)!, { road, span } = where.get(id)!, same = far(roads[road]!.pts[span[0]]!, s.nodes[here]!) < 0.1, [from, to] = same ? span : [span[1], span[0]], last = out.at(-1);
      if (last && last[0] === road && last[2] === from) last[2] = to; else out.push([road, from, to]);
      here = q.from === here ? q.to : q.from;
    }
    return out;
  });
  for (const [i, q] of roads.entries()) told.push(`路 ${i} ${q.id}「${q.name}」${(length(q.pts) / 4).toFixed(1)} 公里，${openings[q.id] ? `等〈${openings[q.id]!.story}〉${openings[q.id]!.when === 'after' ? '讀完' : '讀到'}` : '一開始就開'}`);
  // ── 封住的舊路與攔路的繩子 ──
  const old = s.roads.filter((q) => q.openKey === 'NEVER').map((q) => {
    if (q.openStory) openings[q.id] = { story: q.openStory.id, when: q.openStory.when, volume: volumeOf(q.openStory.id) };
    return { id: q.id, name: q.name, pts: q.pts.map(neat) };
  });
  const towns = [...was.k.regions.flatMap((q) => q.stops), ...was.k.villages, was.k.center, was.k.practice, was.k.finale, ...(was.k.later ?? [])].map((q) => q.at as unknown as P);
  const barriers = s.barriers.map(({ name, at, road }) => {
    const seg = by.get(road)!, line = foot(seg.pts, at).gone > length(seg.pts) / 2 ? seg.pts.slice().reverse() : seg.pts; let gone = foot(line, at).gone;
    // 規劃的位置常在城門口或岔口上。沿著封住的路往裡挪，不要攔到城門和別條路
    while (gone < length(line) - 1 && (towns.some((t) => far(t, along(line, gone).at) < 7.2) || roads.some((q, i) => i !== where.get(road)?.road && foot(q.pts, along(line, gone).at).d < 2.6))) gone += 0.25;
    const spot = along(line, gone), until = where.get(road);
    if (far(spot.at, at) > 0.5) told.push(`「${name}」往路裡挪 ${(far(spot.at, at) / 4).toFixed(1)} 公里，才不會攔到城門或岔口`);
    return { name, at: neat(spot.at), angle: round(spot.angle * 1000) / 1000, ...(until ? { until: roads[until.road]!.id } : {}) };
  });
  // ── 路口故事與小站 ──
  const spots: { mouth: P; at: P }[] = [];
  const order = (q: Place) => was.k.regions.findIndex((w) => w.name === q.region) * 10 + q.fork!;
  /** 離這裡最近、那個年級已經打開的路。接到比故事晚開的路上，孩子讀到那個年級時就看不到那個故事 */
  const beside = (p: Pt, grade: number) => {
    const all = roads.map((w) => ({ ...foot(w.pts, p), id: w.id, name: w.name, from: openings[w.id]?.volume ?? 2 })), first = (list: typeof all) => list.reduce((a, b) => (b.d < a.d ? b : a)), any = first(all);
    return any.from <= grade ? { hit: any, late: null } : { hit: first(all.filter((q) => q.from <= grade)), late: any };
  };
  for (const q of [...s.forks].sort((a, b) => order(a) - order(b))) {
    const { hit, late } = beside(q.mouth!, q.grade ?? 7);
    if (late) told.push(`故事〈${q.title}〉（${q.id}）是 ${q.grade} 年級的，旁邊的「${late.name}」（${late.id}）${late.from} 年級才開，岔口改接到「${hit.name}」（${hit.id}）${say(hit.at)}`);
    if (hit.d > 1) see.push(`故事〈${q.title}〉（${q.id}）的岔口離最近的路 ${(hit.d / 4).toFixed(1)} 公里`);
    spots[order(q)] = { mouth: neat(hit.at), at: q.at };
    if (q.doubt) see.push(`故事〈${q.title}〉（${q.id}）${say(q.at)}：${q.doubt}`);
  }
  if (spots.filter(Boolean).length !== was.spots.length) see.push(`路口故事只有 ${spots.filter(Boolean).length} 個，應該有 ${was.spots.length} 個`);
  const moved: Record<string, P> = {};
  for (const q of s.stations) { const from = was.stations.find((w) => w.id === q.id); if (!from) see.push(`小站「${q.name}」（${q.id}）遊戲裡沒有`); else if (!from.isle) {
    const { hit, late } = beside(q.at, from.grade);
    moved[q.id] = late && late.d < 12 ? neat(hit.at) : q.at;
    if (late && late.d < 12) (hit.d > 12 ? see : told).push(`小站「${q.name}」（${q.id}）是 ${from.grade} 年級的，旁邊的「${late.name}」（${late.id}）${late.from} 年級才開，改放在 ${(hit.d / 4).toFixed(1)} 公里外的「${hit.name}」（${hit.id}）旁 ${say(hit.at)}`);
    if (q.doubt) see.push(`小站「${q.name}」${say(q.at)}：${q.doubt}`); } }
  told.push(`路口故事 ${spots.length} 個、陸上小站 ${Object.keys(moved).length} 個照新位置放`);
  // ── 橋與涵洞。水面照遊戲裡畫得出來的算 ──
  const bridges: Laid['bridges'][number][] = [], culverts: Laid['culverts'][number][] = [], wet = roads.map((q) => fords(was, q.pts)), free = new Set(wet.flat());
  const pick = (seg: string, at: Pt, reach: number) => { const i = where.get(seg)?.road; return i === undefined ? undefined : wet[i]!.filter((w) => free.has(w) && far(w.at, at) < reach).sort((a, b) => far(a.at, at) - far(b.at, at))[0]; };
  // 近的先挑：兩座橋靠得很近時，不能互相搶
  const queue = s.bridges.filter((b) => where.has(b.road)).map((b) => ({ b, w: pick(b.road, b.at, 6) })).sort((a, b) => (a.w ? far(a.w.at, a.b.at) : 99) - (b.w ? far(b.w.at, b.b.at) : 99));
  const names = new Set(s.bridges.filter((b) => b.status === '沿用舊代號').map((b) => b.id));
  for (const { b } of queue) {
    const w = pick(b.road, b.at, 6), label = `橋「${b.name ?? b.id}」（${b.id}）${say(b.at)}`;
    if (!w) { see.push(`${label}：遊戲裡這一段路沒有過水，橋先不放（規劃說過${b.river}）${names.has(b.id) ? '。這是舊橋，代號要留著' : ''}`); continue; }
    free.delete(w);
    // 橋址要落在水心旁邊，引擎才認得是哪一條水
    const mid = centre(was, w);
    bridges.push({ id: b.id, at: neat(mid), material: newGates.get(b.id)?.material ?? (b.build === 'ford' || (/石/.test(b.type) && !/木/.test(b.type.split('（')[0]!)) ? 'stone' : 'wood') });
  }
  // 支流畫得比小溪寬，涵洞不夠用：沒排到橋的要補
  for (const w of [...free].filter((q) => q.kind === 'feeder')) see.push(`${say(w.at)} 路過一條支流（畫面上寬約 ${(w.wide * 250).toFixed(0)} 公尺），規劃沒有橋，先當涵洞鋪過去，要補一座橋`);
  for (const c of s.culverts) { const w = pick(c.road, c.at, 4); if (w && w.kind !== 'river') { free.delete(w); culverts.push({ at: neat(w.at), angle: round(w.angle * 1000) / 1000 }); } }
  for (const w of [...free].filter((q) => q.kind !== 'river')) { free.delete(w); culverts.push({ at: neat(w.at), angle: round(w.angle * 1000) / 1000 }); told.push(`${say(w.at)} 路過一條小水，規劃沒列，補一個涵洞`); }
  for (const w of free) see.push(was.rivers.near(...w.at, 0.9) ? `${say(w.at)} 路直接踩過大河，規劃沒有橋` : `${say(w.at)} 路擦過大河的源頭，水面會被路蓋掉一角，那裡沒有橋`);
  told.push(`橋 ${bridges.length} 座（規劃 ${s.bridges.length}），其中舊代號 ${bridges.filter((b) => names.has(b.id)).length}／${names.size}；涵洞 ${culverts.length} 個（規劃 ${s.culverts.length}）`);
  const stones = new Set(s.bridges.filter(b => b.build === 'ford').map(b => b.id));
  told.push(`新橋喚名 ${bridges.filter(b => newGates.has(b.id)).length} 座，踏石直接通行 ${bridges.filter(b => stones.has(b.id)).length} 處`);
  const fresh = bridges.filter((b) => !names.has(b.id) && !newGates.has(b.id) && !stones.has(b.id)); if (fresh.length) see.push(`${fresh.length} 座新橋還沒有正式名字和橋名詩，先做成直接走過去：${fresh.map((b) => b.id).join('、')}`);

  const draft: Laid = { roads, ways, shore: where.get(coast)!.road, spots, bridges, culverts, old, barriers, stations: moved, marks: {} };
  // 岔口落在橋面上的，沿路挪到近的橋頭：橋兩邊有欄杆，走不下去
  const trial = future(draft);
  for (const q of spots) {
    if (!onBridge(trial, q.mouth[0] * SCALE, q.mouth[1] * SCALE)) continue;
    const line = roads.map((w) => w.pts).reduce((a, b) => (foot(b, q.mouth).d < foot(a, q.mouth).d ? b : a)), f = foot(line, q.mouth).gone, was0 = q.mouth;
    const ends = [1, -1].map((k) => { let g = 0; while (g < 20) { const p = along(line, f + k * g).at; if (!onBridge(trial, p[0] * SCALE, p[1] * SCALE)) break; g += 0.25; } return along(line, f + k * (g + 0.6)).at; }).sort((a, b) => far(a, q.at) - far(b, q.at));
    q.mouth = neat(ends[0]!); see.push(`路口故事 ${say(q.at)} 的岔口 ${say(was0)} 落在橋面上，挪到橋頭 ${say(q.mouth)}`);
  }
  // 白霧到國一才退。六年級以前就要走的路，被霧蓋住的那一截過不去
  const misty = future(draft).retreat(0);
  roads.forEach((q, i) => {
    const line = misty.roads.lines[i]!, lost = line.filter((p) => misty.ground(...p) === '?'), old1 = was.retreat(0).roads.lines[was.roadIds.indexOf(q.id)];
    if (lost.length && (openings[q.id]?.volume ?? 2) < 7 && q.id !== 'mist-road') see.push(`路「${q.name}」（${q.id}）從 ${say(lost[0]!)} 到 ${say(lost.at(-1)!)} 約 ${(length(line.slice(line.indexOf(lost[0]!), line.indexOf(lost.at(-1)!) + 1)) / 4).toFixed(1)} 公里在白霧裡，國一以前走不過去${old1 && !old1.some((p) => was.ground(...p) === '?') ? '。現在的路沒有碰到霧' : ''}`);
  });
  was.retreat(4);
  // ── 舊存檔 ──
  const stretches: Stretch[] = [], retired = new Map<number, [number, number][]>();
  for (const q of s.oldSaves.stretches) {
    const line = was.roads.lines[q.line]!, [a, b] = [foot(line, q.fromAt), foot(line, q.toAt)];
    if (max(a.d, b.d) > 1.5) see.push(`舊存檔：第 ${q.line} 條路要拿掉的那一段對不上現在的路`);
    const [from, to] = [min(a.gone, b.gone), max(a.gone, b.gone)]; retired.set(q.line, [...(retired.get(q.line) ?? []), [from, to]]);
    stretches.push({ was: thinOut(between(line, from, to)), to: neat(q.sendAt) });
  }
  const shifts: { line: number; from: number; to: number; now: P[] }[] = [];
  for (const e of s.existingRoads) if (e.newRoads.length) {
    const line = was.roads.lines[e.line]!, total = length(line), cut = (retired.get(e.line) ?? []).sort((a, b) => a[0] - b[0]);
    for (const run of chain(e.newRoads.filter((id) => by.has(id)).map((id) => by.get(id)!))) {
      let now = run.flatMap((q, i) => q.pts.slice(i ? 1 : 0));
      if (foot(line, now[0]!).gone > foot(line, now.at(-1)!).gone) now = now.slice().reverse();
      // 兩條線都經過的城鎮和小站當樁，樁和樁之間照比例換
      const posts = [...was.stops.map((q) => q.at), ...was.stations.filter((q) => !q.isle).map((q) => [...q.at] as P)].map((p) => ({ a: foot(line, p), b: foot(now, moved[was.stations.find((q) => q.at[0] === p[0] && q.at[1] === p[1])?.id ?? ''] ?? p) })).filter(({ a, b }) => a.d < 1.5 && b.d < 1.5).map(({ a, b }) => [a.gone, b.gone] as const);
      const start = foot(line, now[0]!), end = foot(line, now.at(-1)!), stakes = [[start.gone, 0] as const, ...posts, [end.gone, length(now)] as const].sort((a, b) => a[0] - b[0]).filter((p, i, all) => !i || (p[0] - all[i - 1]![0] > 4 && p[1] > all[i - 1]![1]));
      if (stakes[0]![0] < 12) stakes[0] = [0, 0];
      const last = stakes.at(-1)!; if (total - last[0] < 24 && !cut.length) stakes[stakes.length - 1] = [total, length(now)];
      for (let i = 1; i < stakes.length; i++) {
        const [a, b] = [stakes[i - 1]!, stakes[i]!];
        if (cut.some(([u, v]) => min(v, b[0]) - max(u, a[0]) > 2)) continue;
        shifts.push({ line: e.line, from: a[0], to: b[0], now: between(now, a[1], b[1]) });
      }
    }
  }
  for (const q of shifts) stretches.push({ was: thinOut(between(was.roads.lines[q.line]!, q.from, q.to)), now: thinOut(q.now) });
  was.roads.lines.forEach((line, i) => { let lost = 0; for (let g = 0; g < length(line); g += 4) if (![...shifts.filter((q) => q.line === i).map((q) => [q.from, q.to] as const), ...(retired.get(i) ?? [])].some(([a, b]) => g >= a - 2 && g <= b + 2)) lost++; if (lost > 2) see.push(`舊存檔：第 ${i} 條路（${was.roadIds[i]}）有 ${lost} 公里沒寫搬去哪裡，會就近挪到新的路上`); });
  told.push(`舊存檔：拿掉的 ${s.oldSaves.stretches.length} 截送到指定的地方，${shifts.length} 截照比例換到新線`);
  // ── 路邊見聞與痕跡 ──
  const marks = place(s, was, draft, shifts, see, told);
  // ── 路牌、渡口 ──
  for (const q of s.signs) see.push(`路牌「${q.name}」${say(q.at)}（${q.place}）：還沒有圖，也還沒接到地圖上`);
  for (const q of s.roads.filter((w) => w.kind === '渡口')) see.push(`「${q.name}」（${q.id}）沒有鋪成路：一鋪就能走過水面。灰渡過河照原本的渡口`);
  const net = new Bun.CryptoHasher('sha256').update(JSON.stringify([roads, spots, moved])).digest('hex').slice(0, 8);
  const laid: Laid = { ...draft, marks }, moves: Relaying[] = [{ from: '', net: `road-${net}`, stretches }];
  if (prior && prior.net !== moves[0]!.net) {
    const again = restitch(prior.realm, future(laid)); moves.push({ from: prior.net, net: moves[0]!.net, stretches: again });
    told.push(`已經鋪過 ${prior.net}：那一版的存檔另外算 ${again.filter((q) => q.to || q.now).length} 截，從那一版的路換過來`);
  }
  return { laid, openings, moves, stop, see, told };
}
/** 上一次鋪的換到這一次：路沒有動的留在原地；改走新線的照走了幾成換；拿掉的送到最近還在的那一頭 */
export function restitch(from: Realm, to: Realm): Stretch[] {
  const near = (p: Pt) => { for (const reach of [1, 12, 60, 400]) { const hit = to.roads.near(...p, reach); if (hit) return hit; } return null; }, out: Stretch[] = [], kept: P[][] = [];
  for (const line of from.roads.lines) {
    let run: P[] = [], stay: P[] = [];
    const close = () => {
      if (run.length > 1) {
        const [a, b] = [near(run[0]!), near(run.at(-1)!)], same = a && b && a.d < 1 && b.d < 1 && a.line === b.line ? to.roads.lines[a.line]! : null, f = same && foot(same, run[0]!).gone, g = same && foot(same, run.at(-1)!).gone;
        const now = same ? between(same, min(f!, g!), max(f!, g!)) : null;
        // 兩頭都接在同一條新路上才照比例換；繞了一大圈的不是改線，是拿掉
        if (now && length(now) > 1 && length(now) < length(run) * 3) out.push({ was: thinOut(run), now: thinOut(f! < g! ? now : now.reverse()) });
        else {
          const half = length(run) / 2, ends = [a, b].map((h) => (h && h.d < 1 ? neat(h.at) : null)), other = ends[0] ?? ends[1] ?? neat(near(along(run, half).at)?.at ?? to.k.center.at as unknown as Pt);
          out.push({ was: thinOut(between(run, 0, half)), to: ends[0] ?? other }, { was: thinOut(between(run, half, length(run))), to: ends[1] ?? other });
        }
      }
      run = [];
    };
    line.forEach((p, i) => {
      const on = (to.roads.near(...p, 1)?.d ?? 9) < 0.6;
      if (!on) { if (!run.length && i) run.push([...line[i - 1]!] as P); run.push([...p] as P); if (stay.length > 1) kept.push(stay); stay = []; return; }
      if (run.length) { run.push([...p] as P); close(); }
      stay.push([...p] as P);
    });
    close(); if (stay.length > 1) kept.push(stay);
  }
  // 留著的路從拿掉的旁邊經過時，也要寫出來，站在上面的人才不會被當成站在拿掉的那條
  const gone = out.map((q) => q.was);
  for (const line of kept) {
    let part: P[] = [];
    for (const p of [...line, null]) {
      if (p && gone.some((w) => foot(w, p).d < 5)) { part.push(p); continue; }
      if (part.length > 1) out.push({ was: thinOut(part) });
      part = [];
    }
  }
  return out;
}
/** 水心：從涉水處往兩旁找離水中線最近的路點 */
function centre(r: Realm, w: { at: P; angle: number; kind: string; wide: number }): P {
  let best = w.at, d = Infinity;
  for (let k = -w.wide / 2 - 0.5; k <= w.wide / 2 + 0.5; k += 0.02) { const p: P = [w.at[0] + cos(w.angle) * k, w.at[1] + sin(w.angle) * k], e = (w.kind === 'river' ? r.rivers : w.kind === 'feeder' ? feeders : channels).near(...p, 4)?.d ?? 9; if (e < d) { d = e; best = p; } }
  return best;
}

/** 路邊的東西跟著路搬。指定的照指定；原本就在路旁的貼到新路上；路改遠了的照走了幾成換 */
function place(s: Survey, was: Realm, draft: Laid, shifts: readonly { line: number; from: number; to: number; now: P[] }[], see: string[], told: string[]): Record<string, { at: Pt; art?: Pt }> {
  const r = future(draft).retreat(4), out: Record<string, { at: Pt; art?: Pt }> = {}, fixed = new Map([...s.moveSights, ...s.moveTraces].map((q) => [q.id, q.to]));
  const things = [...pagesBefore.map((w) => ({ id: w.id, name: w.name, at: w.at as Pt, art: w.art as Pt | undefined, tall: w.tall ?? 1.9, region: w.region })), ...tracesBefore.map((t) => ({ id: t.id, name: t.name ?? t.id, at: t.at as Pt, art: undefined, tall: 1, region: '' }))];
  const busy: { at: Pt; r: number }[] = [...r.stops.map((q) => ({ at: q.at, r: 9 })), ...r.stations.map((q) => ({ at: q.at as Pt, r: 9 })), ...r.spots.flatMap((q) => [{ at: q.at, r: 5.2 }, { at: q.mouth, r: 4.2 }]), ...r.barriers.map((q) => ({ at: q.at, r: 4 }))];
  /** 圖放得下：不壓路、不泡水、不進岩壁 */
  const fits = (at: Pt, tall: number, sea = false): boolean => {
    if (sea) return !r.isLand(...at) && r.verge(...at, 3) > 0.3;
    const h = tall * 32 / 48, half = h * 0.6;
    return [-half, 0, half].every((dx) => [0, -h / 2, -h].every((dy) => r.verge(at[0] + dx, at[1] + dy, 3) > 0.05 && r.dryLand(at[0] + dx, at[1] + dy, 0.3) && !r.crag(at[0] + dx, at[1] + dy)));
  };
  let snug = 0, shifted = 0, tight = 0; const alone: string[] = [];
  for (const w of things) {
    const before = was.roads.near(...w.at, 3), order = fixed.get(w.id);
    if (FIXED.test(w.id) || (!before && !order)) {
      const [a, b] = [was.roads.near(...w.at, 60)?.d ?? 60, r.roads.near(...w.at, 60)?.d ?? 60];
      if (b > a + 3) see.push(`見聞「${w.name}」（${w.id}）${say(w.at)} 說的是那個地方，沒有搬；離路從 ${(a / 4).toFixed(1)} 變成 ${(b / 4).toFixed(1)} 公里`);
      else if (before && before.d < 0.8 && b > 0.8) alone.push(`${w.name}（${w.id}）`);
      busy.push({ at: w.at, r: 4 }); continue;
    }
    // 拿掉的橫路：跟著併進去的那條
    const follow = s.follow?.[w.region]; let want: { at: P; angle: number } | undefined, how = '';
    if (order) { const h = r.roads.near(...order, 3); want = { at: h ? [...h.at] as P : order, angle: h?.angle ?? 0 }; how = '照規劃指定'; }
    else if (follow && s.roads.some((q) => q.id === follow.road)) {
      const line = s.roads.find((q) => q.id === follow.road)!.pts, group = things.filter((q) => q.region === w.region), i = group.indexOf(w), post = follow.near && r.stations.find((q) => q.name === follow.near);
      want = along(line, post ? foot(line, post.at as unknown as P).gone + [-26, 14, 28][i]! : (length(line) * (i + 1)) / (group.length + 1)); how = `原本的橫路拿掉了，改立在${s.roads.find((q) => q.id === follow.road)!.name}旁`;
      see.push(`見聞「${w.name}」（${w.id}）：${how} ${say(want.at)}，是程式挑的，字和地方合不合要人看`);
    } else {
      const h = r.roads.near(...w.at, 2.5);
      if (h) { want = { at: [...h.at] as P, angle: h.angle }; snug++; }
      else {
        const f = foot(was.roads.lines[before!.line]!, w.at).gone, q = shifts.filter((k) => k.line === before!.line && f >= k.from - 1 && f <= k.to + 1)[0];
        if (q) { want = along(q.now, (length(q.now) * (f - q.from)) / (q.to - q.from)); shifted++; }
        else { const h2 = r.roads.near(...w.at, 60); if (h2) want = { at: [...h2.at] as P, angle: h2.angle }; see.push(`見聞「${w.name}」（${w.id}）${say(w.at)} 旁邊的路拿掉了，規劃沒說搬去哪裡，先放到最近的路上${want ? say(want.at) : ''}`); }
      }
    }
    if (!want) continue;
    // 圖離路多遠、在哪一邊：照原本的，放不下再換邊、換遠近，最後沿路挪
    const base = w.art ?? w.at, own = foot(was.roads.lines[before?.line ?? 0]!, w.at), side = Math.sign((base[0] - own.at[0]) * -sin(own.angle) + (base[1] - own.at[1]) * cos(own.angle)) || 1, gap = w.art ? max(1.6, min(3.3, far(w.art, w.at))) : max(1, min(2.2, before?.d ?? 1.7));
    let done: { at: P; art: P } | undefined;
    // 航線旁的船和浮標本來就在水上
    const slack = w.art ? 1 : 0.62, sea = !was.isLand(...w.at);
    search: for (const step of [0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6, -6, 8, -8, 10, -10, 13, -13]) {
      const h = r.roads.near(want.at[0] + cos(want.angle) * step, want.at[1] + sin(want.angle) * step, 2.5);
      if (!h || r.ground(...h.at) !== '=' || r.verge(...h.at, 1) > 0) continue;
      for (const g of [gap, gap + 0.5, gap - 0.4, 3.3]) for (const k of [side, -side]) for (const lean of [0, 0.5, -0.5]) {
        const a = h.angle + (k * Math.PI) / 2 + lean, art: P = [h.at[0] + cos(a) * g, h.at[1] + sin(a) * g];
        if (g > 3.4 || busy.some((q) => far(q.at, h.at) < q.r * slack || far(q.at, art) < q.r * slack * 0.9) || !(sea ? fits(art, w.tall, true) : w.art ? fits(art, w.tall) : r.dryLand(...art, 0.3) && r.verge(...art, 3) > 0.05 && !r.crag(...art))) continue;
        done = { at: [...h.at] as P, art }; break search;
      }
    }
    if (!done) { tight++; see.push(`${w.art ? '見聞' : '痕跡'}「${w.name}」（${w.id}）${say(want.at)} 附近放不下，先照算出來的位置放`); const a = want.angle + (side * Math.PI) / 2; done = { at: want.at, art: [want.at[0] + cos(a) * gap, want.at[1] + sin(a) * gap] }; }
    busy.push({ at: done.at, r: 5 });
    out[w.id] = w.art ? { at: neat(done.at), art: neat(done.art) } : { at: neat(done.art) };
    if (how && order) told.push(`「${w.name}」${how}搬到 ${say(done.at)}`);
  }
  if (alone.length) see.push(`這幾塊說的是那個地方，沒有搬，但是新的路離它遠了一點：${alone.join('、')}`);
  told.push(`路邊見聞與痕跡搬 ${Object.keys(out).length} 件：${snug} 件貼到旁邊的新路，${shifted} 件照走了幾成換，${fixed.size} 件照指定，${tight} 件放不下`);
  return out;
}
export { fords, foot, future, say, wetness };

// ── 指令 ──
const ROOT = resolve(import.meta.dir, '..'), MAPS = 'src/content/maps/';
/** 放回去用的原檔放在 git 自己的資料夾：不會進提交，清 dist 也不會跟著不見 */
const KEEP = resolve(ROOT, String(Bun.spawnSync(['git', 'rev-parse', '--git-path', 'laid-before'], { cwd: ROOT }).stdout).trim() || '.laid-before');
const FILES = ['laid', 'openings', 'moves', 'crags'].map((n) => `${MAPS}kingdom-${n}.json`), PICTURES = ['assets/maps/kingdom.webp', 'assets/maps/kingdom-height.webp'];
const run = (...cmd: string[]) => { const t0 = performance.now(), { exitCode, stdout, stderr } = Bun.spawnSync(cmd, { cwd: ROOT }); if (exitCode) throw Error(`${cmd.join(' ')} 失敗：\n${stdout}${stderr}`); console.log(`  ${cmd.slice(0, 3).join(' ')}：${((performance.now() - t0) / 1000).toFixed(1)} 秒  ${String(stdout).trim().split('\n').at(-1) ?? ''}`); };

const laidNow = (root: string): Laid | undefined => laidIn(JSON.parse(readFileSync(join(root, FILES[0]!), 'utf8')) as object);
const git = (root: string, ...args: string[]) => Bun.spawnSync(['git', ...args], { cwd: root });
/** 沒有鋪過回傳空的；鋪著、但是原檔不見了就報錯，說怎麼用 git 拿回來 */
export function undo(root = ROOT, keep = KEEP): string[] {
  if (!existsSync(join(keep, 'files.json'))) {
    if (!laidNow(root)) return [];
    const all = [...FILES, ...PICTURES], old = git(root, 'show', `HEAD:${FILES[0]}`), inHead = !old.exitCode && !!laidIn(JSON.parse(String(old.stdout)) as object);
    const back = inHead ? `鋪好的路已經提交了。先找是哪一筆：\n  git log --oneline -- ${FILES[0]}\n再拿那一筆的前一筆：\n  git checkout <那一筆>^ -- ${all.join(' ')}` : `從上一筆提交拿回來（這幾個檔沒提交的改動會不見）：\n  git checkout HEAD -- ${all.join(' ')}`;
    throw Error(`路還鋪著，但是備份不見了（${keep}）。\n${back}`);
  }
  const files = JSON.parse(readFileSync(join(keep, 'files.json'), 'utf8')) as string[];
  files.forEach((f, i) => writeFileSync(join(root, f), readFileSync(join(keep, String(i)))));
  rmSync(keep, { recursive: true }); return files;
}
/** 先留一份原本的，再寫。規劃不完整就一個檔都不碰 */
export function write(l: Laying, root = ROOT, keep = KEEP, also: readonly string[] = []): void {
  if (l.stop.length) throw Error(`規劃還不能鋪：\n- ${l.stop.join('\n- ')}`);
  if (existsSync(keep)) {
    // 上一次鋪的已經提交、出版，那份備份就用不到了；還沒提交的要先還原，不然會拿鋪好的當原本的
    if (git(root, 'diff', '--quiet', 'HEAD', '--', ...FILES).exitCode) throw Error('上一次鋪的還在，先跑 --undo');
    rmSync(keep, { recursive: true });
  }
  const files = [...FILES, ...also], json = (v: unknown) => JSON.stringify(v) + '\n';
  mkdirSync(keep, { recursive: true });
  files.forEach((f, i) => writeFileSync(join(keep, String(i)), readFileSync(join(root, f))));
  writeFileSync(join(keep, 'files.json'), JSON.stringify(files));
  const moves = JSON.parse(readFileSync(join(root, FILES[2]!), 'utf8')) as Relaying[];
  writeFileSync(join(root, FILES[0]!), json(l.laid)); writeFileSync(join(root, FILES[1]!), JSON.stringify(l.openings, null, 1) + '\n'); writeFileSync(join(root, FILES[2]!), json([...moves.filter((m) => m.from && m.from !== l.moves[0]!.net), ...l.moves.slice().reverse()]));
}
function paint(): void {
  for (const [f, flag] of [['kingdom', []], ['kingdom-height', ['--terrain']]] as const) {
    run('bun', 'assets/map/atlas053/draw.ts', `dist/${f}.svg`, ...flag); run('bun', 'assets/map/atlas053/render.ts', `dist/${f}.svg`, `dist/${f}.png`);
    run('magick', `dist/${f}.png`, '-background', 'white', '-alpha', 'remove', '-alpha', 'off', '-resize', '2400x', '-define', 'webp:method=6', '-define', 'webp:target-size=496000', '-define', 'webp:pass=5', '-quality', '67', `assets/maps/${f}.webp`);
    for (const e of ['svg', 'png']) rmSync(join(ROOT, `dist/${f}.${e}`));
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2), dir = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out'), out = args.includes('--out') ? args[args.indexOf('--out') + 1]! : null, has = (f: string) => args.includes(f);
  if (has('--undo')) { let files: string[] = []; try { files = undo(); } catch (e) { console.error((e as Error).message); process.exit(1); } console.log(files.length ? `放回 ${files.length} 個檔：\n  ${files.join('\n  ')}` : '沒有鋪過，不用還原'); process.exit(0); }
  if (!dir) { console.error('要給規劃資料的資料夾，例如 bun scripts/lay-roads.ts <資料夾> --dry'); process.exit(1); }
  const data = survey(resolve(dir));
  if (has('--check')) { const { check } = await import('./lay-roads-check.ts'), { text, bad } = check(data); if (out) { mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'check.md'), text); } console.log(text); process.exit(bad.length ? 1 : 0); }
  const old = laidNow(ROOT), l = lay(data, former(), old && { realm: future(old), net: netOf(JSON.parse(readFileSync(join(ROOT, FILES[2]!), 'utf8')) as Relaying[]) }), text = `# 鋪路：${data.version}\n\n## 會改什麼\n\n${l.told.map((t) => `- ${t}`).join('\n')}\n\n${l.stop.length ? `## 不能鋪，規劃要先改（${l.stop.length}）\n\n${l.stop.map((t) => `- ${t}`).join('\n')}\n\n` : ''}## 搬不動、要人看的（${l.see.length}）\n\n${l.see.map((t) => `- ${t}`).join('\n')}\n`;
  if (out) { mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'dry.md'), text); }
  console.log(text);
  if (has('--apply')) {
    try { write(l, ROOT, KEEP, has('--pictures') ? PICTURES : []); } catch (e) { console.error(`沒有鋪，一個檔都沒動。${(e as Error).message}`); process.exit(1); }
    try { run('bun', 'scripts/crag-grid.ts'); if (has('--pictures')) paint(); } catch (e) { undo(); console.error(`${(e as Error).message}\n已經全部放回去`); process.exit(1); }
    console.log('鋪好了。看完跑 bun scripts/lay-roads.ts --undo 可以整個放回去');
  }
}
