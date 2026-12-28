/**
 * 全遊戲共用的天氣。同一個時間、同一個地方，誰來問都是同一個答案（docs/sky.md「天氣」）。
 * 純函式：不讀時鐘、不抽亂數、不碰畫面。先看故事寫了什麼，沒寫的才照地形算。
 */
import type { Quest, StoryWeather, Zone } from '../content/schema.ts';
import shape from '../content/maps/kingdom-shape.json';
import kingdom from '../content/maps/kingdom.json';
import table from '../content/story-weather.json';
import type { SaveData } from '../save/types.ts';
import { annualRain, habitatElevation } from './landform/ecology.ts';
import { streams } from './landform/river.ts';
import { channels, feeders } from './landform/streams.ts';
import { watercourses } from './landform/wind.ts';
import { latLon } from './map.ts';
import { passed } from './quest.ts';
import { sample, type Pt, type Shape } from './realm.ts';

const { abs, cos, floor, hypot, max, min, PI, sin } = Math;
const clamp = (v: number) => max(0, min(1, v));
const smooth = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };

export type Term = 'first' | 'winter' | 'second' | 'summer';
/** 什麼時候。由畫面從 assets/map/daylight/sun.ts 傳進來 */
export interface When { hour: number; day: number; term?: Term | undefined; /** 天色選單；固定成清晨或白天時沒有自然的雨 */ mode: string }
export interface Weather {
  /** 正在下多大、多濃，0 到 1 */
  rain: number; snow: number; fog: number; cloud: number;
  /** 地上 */
  ground: 'dry' | 'wet' | 'snow';
  /** 往哪邊吹，force 0 是沒有風 */
  wind: { dx: number; dy: number; force: number };
  /** 故事指定的水：漲、乾河床不來水、乾河床來水、上游來的洪水、潮位高 */
  water?: Water;
  /** 時間停住：水、浪、風、聲音都不動 */
  still: boolean;
  /** 是哪一條決定的，除錯用 */
  why: string;
}
export type Water = NonNullable<StoryWeather['water']>;
/** 現在生效的一筆故事天氣。陣列由弱到強排好，後面的蓋過前面的 */
export type Pin = Omit<StoryWeather, 'from' | 'until' | 'kind'>;

const RAIN = { none: 0, light: .4, some: .75, heavy: .95 };
const FOG = { none: 0, thin: .35, thick: .85 };
/** 故事範圍的邊緣，從有到沒有要走幾個單位 */
const EDGE = 3;

// ── 河流 ──────────────────────────────────────────────

/** 離河多遠還淋得到雨：FULL 以內一樣大，到 REACH 就沒有了（1 單位是 0.25 公里） */
const REACH = 9, FULL = 5;
interface Basin { x: number; y: number; /** 年雨量換算的潮溼程度 */ wet: number; path: readonly Pt[] }
interface Bed { x: number; y: number; basin: Basin; /** 0 河源、1 河口 */ down: number }
const cellOf = (x: number, y: number) => floor(x / REACH) * 4096 + floor(y / REACH);

/** 河源決定整條河的雨勢；一條河下雨，沿岸都在下。第一次問的時候整理一次 */
let land: { beds: Map<number, Bed[]>; basins: Map<string, Basin>; paths: (readonly Pt[])[] } | null = null;
function lay() {
  const beds = new Map<number, Bed[]>(), basins = new Map<string, Basin>();
  const paths: (readonly Pt[])[] = [...watercourses(shape as unknown as Shape).rivers.slice(0, streams.length), ...channels.lines, ...feeders.lines];
  for (const path of paths) {
    const basin = sourceOf(path);
    basins.set(path[0]!.join(), basin);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!, b = path[i]!, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, key = cellOf(x, y);
      // 雨勢沿著河分段變小，段落和畫河面的 32 點一段相同（assets/map/kingdom048/segments.ts）
      const first = 1 + 32 * floor((i - 1) / 32), end = min(path.length, first + 32);
      const list = beds.get(key), bed = { x, y, basin, down: (first + end - 2) / 2 / (path.length - 1) };
      if (list) list.push(bed); else beds.set(key, [bed]);
    }
  }
  return { beds, basins, paths };
}
const sourceOf = (path: readonly Pt[]): Basin => { const [x, y] = path[0]!; return { x, y, wet: clamp((annualRain(x, y) - 650) / 1000), path }; };
/** 在不在乾河床的上游。故事說不來水，這些河就不能下雨。只有那幾幕要問，用到才找，開地圖時不必等 */
let upstream: Set<readonly Pt[]> | null = null;
const above = ({ path }: Basin) => (upstream ??= headwaters((land ??= lay()).paths, shape.oldRiver[0] as unknown as Pt)).has(path);
/** 乾河床接在哪條河上，那條河在接口以上收了哪些溪，再往上收了哪些 */
function headwaters(paths: readonly (readonly Pt[])[], mouth: Pt): Set<readonly Pt[]> {
  const out = new Set<readonly Pt[]>();
  const join = (path: readonly Pt[], [x, y]: Pt) => { let at = 0, d = Infinity; path.forEach(([u, v], i) => { const e = (u - x) ** 2 + (v - y) ** 2; if (e < d) { d = e; at = i; } }); return { at, d: Math.sqrt(d) }; };
  const climb = (end: Pt) => {
    for (const path of paths) {
      if (out.has(path)) continue;
      const { at, d } = join(path, end);
      if (d > 2) continue;
      out.add(path);
      for (const arm of paths) if (!out.has(arm)) { const hit = join(path, arm.at(-1)!); if (hit.d < 2 && hit.at <= at) climb(arm.at(-1)!); }
    }
  };
  climb(mouth);
  return out;
}

function bedNear(x: number, y: number): (Bed & { d: number }) | null {
  const { beds } = (land ??= lay());
  let best: Bed | null = null, d = REACH;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const bed of beds.get(cellOf(x + i * REACH, y + j * REACH)) ?? []) {
    const e = hypot(bed.x - x, bed.y - y);
    if (e < d) { d = e; best = bed; }
  }
  return best && { ...best, d };
}

// ── 自然的天氣 ────────────────────────────────────────

/** 洛恩的美術參數。參考臺灣短陡溪流，盛夏常見午後陣雨；冬天不下雨，要下由故事指定 */
const SEASONS: Record<Term, { chance: number; seed: number }> = { first: { chance: .48, seed: 840 }, second: { chance: .55, seed: 843 }, summer: { chance: .76, seed: 846 }, winter: { chance: 0, seed: 849 } };
/** 固定天色（清晨、白天……）時天氣也固定，沒有自然的雨、雪和霧 */
const moves = (t: When) => t.mode === 'auto' || t.mode === 'real';

/** 這條河今天的陣雨：下了幾個鐘點（還沒下是負的）、多大。今天不下就是 null */
function shower(t: When, { x, y, wet }: Basin): { age: number; strength: number } | null {
  const { chance, seed } = SEASONS[t.term ?? 'first'];
  if (!chance || t.hour < 12 || t.hour > 19 || !moves(t)) return null;
  const key = seed + t.day * 13;
  if (sample(x, y, key) >= chance * (.76 + .48 * wet)) return null;
  return { age: t.hour - (12.35 + 3.25 * sample(x, y, key + 1)), strength: .32 + .68 * sample(x, y, key + 2) };
}
const falling = (s: { age: number; strength: number } | null, down: number) => (s ? s.strength * smooth(s.age / .16) * smooth((.78 - s.age) / .22) * (1 - .7 * down) : 0);

/** 年均溫。和 landform/climate.ts 同一條式子，海拔改查一公里一格的表 */
const warmth = (x: number, y: number, z: number) => 13 - (latLon({ geo: kingdom.geo, center: { ...kingdom.center, at: kingdom.center.at as [number, number] } }, [x, y]).lat - 42) * .75 - z * .006;

/** 四周圍了幾面（16 面）：往外 2 到 8 公里，有沒有高出 100 公尺的地 */
const bowls = new Map<number, number>();
function bowl(x: number, y: number): number {
  const u = floor(x / 4), v = floor(y / 4), key = u * 4096 + v, old = bowls.get(key);
  if (old !== undefined) return old;
  const a = u * 4 + 2, b = v * 4 + 2, z = habitatElevation(a, b);
  let n = 0;
  if (abs(habitatElevation(a + 4, b) - z) < 40 && abs(habitatElevation(a, b + 4) - z) < 40)
    for (let i = 0; i < 16; i++) for (let r = 8; r <= 32; r += 8) if (habitatElevation(a + r * cos(i * PI / 8), b + r * sin(i * PI / 8)) > z + 100) { n++; break; }
  if (bowls.size > 512) bowls.clear();
  bowls.set(key, n);
  return n;
}

/** 白天往山上吹，晚上往山下吹，早晚各停一下；再加上長年的西風 */
function breeze(t: When, x: number, y: number): Weather['wind'] {
  const up = moves(t) ? sin((t.hour - 7) * PI / 12) : 0, e = 6;
  const slope = (d: number) => max(-1, min(1, d / 600));
  const dx = .22 + .5 * up * slope(habitatElevation(x + e, y) - habitatElevation(x - e, y)), dy = .5 * up * slope(habitatElevation(x, y + e) - habitatElevation(x, y - e));
  const force = hypot(dx, dy);
  return force < .02 ? { dx: 0, dy: 0, force: 0 } : { dx: dx / force, dy: dy / force, force: min(1, force) };
}

/** 沒有故事的時候。迎風的程度用年雨量代替，離海遠近還沒有資料，所以海霧和海陸風先不算 */
function nature(t: When, x: number, y: number, bed: ReturnType<typeof bedNear>): Weather {
  const near = bed ? min(1, (REACH - bed.d) / (REACH - FULL)) : 0, today = bed && shower(t, bed.basin), rain = bed ? falling(today, bed.down) * near : 0;
  const z = habitatElevation(x, y), warm = warmth(x, y, z), wet = annualRain(x, y), winter = t.term === 'winter';
  let snow = 0, fog = 0, why = rain > 0 ? 'shower' : '';
  if (moves(t)) {
    // 雪：冬天，而且夠冷才下。全國同一天一起冷
    if (winter && warm < 9 && sample(t.day, 7, 851) < .4) { snow = (.35 + .5 * sample(t.day, 8, 851)) * smooth((9 - warm) / 3); why ||= 'snow'; }
    // 山腰的雲霧：下午兩點到六點，迎風的山坡
    fog = .7 * smooth((t.hour - 14) / 1.2) * smooth((18 - t.hour) / 1.2) * smooth((warm - 1) / 1.5) * smooth((9.5 - warm) / 1.5) * smooth((wet / 1180 - 1.1) / .15);
    // 盆地的晨霧：昨天沒下雨、有水氣，天亮前後最濃，九點半散
    if (t.hour < 9.5 && t.term !== 'summer' && (wet > 700 || bed)) {
      const last = bed && shower({ ...t, hour: 19, day: t.day - 1 }, bed.basin);
      if (!last) fog = max(fog, .75 * smooth(t.hour / 4) * smooth((9.5 - t.hour) / 2.5) * smooth((bowl(x, y) - 10) / 3));
    }
    if (fog > .05) why ||= 'mist';
  }
  return {
    rain, snow, fog, cloud: clamp(max(rain * 1.5, snow > 0 ? .8 : 0, fog * .5)), wind: breeze(t, x, y), still: false, why: why || 'clear',
    ground: winter && warm < 7 ? 'snow' : near > 0 && today && today.age > .05 && today.age < 2 ? 'wet' : 'dry',
  };
}

// ── 故事 ──────────────────────────────────────────────

/** 這一筆在這裡有多少作用：範圍裡是 1，往外 EDGE 單位慢慢變成 0 */
function cover(p: Pin, x: number, y: number): number {
  let w = 0;
  for (const { at, r } of p.where) w = max(w, clamp((r + EDGE - hypot(at[0] - x, at[1] - y)) / EDGE));
  return w;
}
const mix = (a: number, b: number, w: number) => a + (b - a) * w;
/** 只下在路口東邊的雨 */
const falls = (p: Pin, x: number) => RAIN[p.rain!] * (p.eastOnly ? smooth((x - p.where[0]!.at[0] + .5) / 2) : 1);

/** 停住的地方。水面每一格都要問，所以只看這一欄 */
export const stillAt = (story: readonly Pin[], x: number, y: number): boolean => { for (const p of story) if (p.still && cover(p, x, y) === 1) return true; return false; };

/** 故事說地上有雪：範圍裡是 1，往外慢慢變成 0 */
export const lyingAt = (story: readonly Pin[], x: number, y: number): number => { let w = 0; for (const p of story) if (p.lying) w = max(w, cover(p, x, y)); return w; };

export function weatherAt(t: When, x: number, y: number, story: readonly Pin[]): Weather {
  const bed = bedNear(x, y), w = nature(t, x, y, bed);
  for (const p of story) {
    const c = cover(p, x, y);
    // 故事說乾河床不來水：上游整條河都不下雨，水才真的不會來
    if (p.water === 'low' && bed && above(bed.basin)) { w.rain = 0; if (w.ground === 'wet') w.ground = 'dry'; if (w.why === 'shower') w.why = `${p.id}（上游）`; }
    if (!c) continue;
    if (p.rain) {
      const rain = falls(p, x);
      w.rain = mix(w.rain, rain, c); w.cloud = mix(w.cloud, rain ? clamp(.6 + rain * .4) : 0, c);
      if (c >= .5) w.ground = rain > .05 ? 'wet' : w.ground === 'wet' ? 'dry' : w.ground;
    }
    if (p.snow !== undefined) { w.snow = mix(w.snow, p.snow ? .7 : 0, c); if (p.snow) w.cloud = mix(w.cloud, .8, c); }
    if (p.fog) w.fog = mix(w.fog, FOG[p.fog] * (p.fogHours ? smooth((t.hour - p.fogHours[0]) / .8) * smooth((p.fogHours[1] - t.hour) / .8) : 1), c);
    if (p.wind || p.still) {
      const { dx, dy, force } = w.wind, [u, v] = p.blow ?? (force ? [dx, dy] : [1, 0]);
      w.wind = { dx: c >= .5 ? u : dx, dy: c >= .5 ? v : dy, force: mix(force, p.wind === 'strong' && !p.still ? .95 : 0, c) };
    }
    if (p.water && c >= .5) w.water = p.water;
    if (c >= .5) w.why = p.id;
  }
  // 故事說地上有雪，下一場雨也還在
  if (lyingAt(story, x, y) >= .5) w.ground = 'snow';
  w.still = stillAt(story, x, y);
  if (w.still) { w.rain = w.snow = w.fog = 0; w.wind = { ...w.wind, force: 0 }; }
  return w;
}

/** 換天氣的途中，一份故事天氣占幾成。最後一份是要換成的那一份，加起來是 1 */
export interface Layer { story: readonly Pin[]; w: number }
/** 換天氣的途中：舊的慢慢退、新的慢慢來。停住不等，新的一說停就停 */
export function weatherMix(t: When, x: number, y: number, layers: readonly Layer[]): Weather {
  const now = weatherAt(t, x, y, layers.at(-1)!.story);
  if (layers.length < 2 || now.still) return now;
  const all = layers.map(({ story, w }) => ({ w, is: weatherAt(t, x, y, story) })), sum = (of: (is: Weather) => number) => all.reduce((n, { w, is }) => n + w * of(is), 0);
  // 地上的水和溼不能只有一半，照占得最多的那一份
  const main = all.reduce((a, b) => (b.w >= a.w ? b : a)).is, dx = sum((is) => is.wind.dx * is.wind.force), dy = sum((is) => is.wind.dy * is.wind.force), d = hypot(dx, dy);
  return { ...main, rain: sum((is) => is.rain), snow: sum((is) => is.snow), fog: sum((is) => is.fog), cloud: sum((is) => is.cloud), still: false,
    wind: { ...(d > .02 ? { dx: dx / d, dy: dy / d } : { dx: main.wind.dx, dy: main.wind.dy }), force: sum((is) => is.wind.force) } };
}

const heads = new WeakMap<readonly Pt[], Basin>();
/** 河源現在的樣子，給河水用：雨多大，還有這場陣雨下了多久、算多大。故事蓋住河源，自然的洪峰就跟著消失 */
export function sourceAt(t: When, path: readonly Pt[], down: number, story: readonly Pin[]): { rain: number; age: number; strength: number } {
  let basin = heads.get(path);
  if (!basin) heads.set(path, basin = (land ??= lay()).basins.get(path[0]!.join()) ?? sourceOf(path));
  const s = shower(t, basin);
  let rain = falling(s, down), free = 1;
  for (const p of story) {
    if (p.water === 'low' && above(basin)) rain = free = 0;
    const c = p.rain ? cover(p, basin.x, basin.y) : 0;
    if (c) { rain = mix(rain, falls(p, basin.x), c); free *= 1 - c; }
  }
  return { rain, age: s?.age ?? -Infinity, strength: (s?.strength ?? 0) * free };
}

// ── 存檔 → 現在生效的故事天氣 ─────────────────────────

type Progress = Pick<SaveData['progress'], 'flags' | 'story'>;
const KIND = { daily: 0, road: 1, side: 2, main: 3 };

/** 一個條件。done 整幕讀完、past 前 n 段讀完、open 第 n 段（從 0 數）讀了第一句、flag 旗標 */
export function holds(token: string, p: Progress): boolean {
  const [kind, id, n] = token.split(':') as [string, string, string?];
  if (kind === 'flag') return p.flags.includes(id);
  const s = p.story[id];
  if (!s) return false;
  if (s.ending) return true;
  return kind === 'past' ? s.beat >= Number(n) : kind === 'open' ? s.beat > Number(n) || (s.beat === Number(n) && !!s.at) : false;
}
const met = (any: readonly (readonly string[])[], p: Progress) => any.some((all) => all.every((token) => holds(token, p)));

/** 補看的那一幕不管天氣（engine/quest.ts「passed」）；重讀記在 again，本來就不看 */
function late(row: StoryWeather, p: Progress, quests: readonly Quest[], zones: readonly Zone[]): boolean {
  const ids = [...row.from ?? [], ...row.until ?? []].flat().filter((k) => !k.startsWith('flag:')).map((k) => k.split(':')[1]!);
  return ids.some((id) => !p.story[id]?.ending && (quests.some((q) => q.questId === id && q.thread === 'main') || zones.some((z) => z.story === id && !z.ward)) && passed(id, quests, zones, p));
}

/** 這一筆是不是這份劇本演到一半的天氣。整幕讀完以後才開始的，不算在讀它 */
const during = ({ from = [] }: StoryWeather, id: string) => from.flat().some((k) => { const [kind, whose] = k.split(':'); return whose === id && kind !== 'done'; });
/**
 * 進度變了才重算。由弱到強：每天的霧、路邊故事、支線、主線，最後是 lead；同一級的，後開始的比較強。
 * lead 是正在讀的，或走在路上時跟著的那份劇本（src/ui/useWeather.ts）：它現在有天氣，就蓋過主線；沒有就照原本的順序
 */
export function pinsOf(p: Progress, quests: readonly Quest[], zones: readonly Zone[], rows: readonly StoryWeather[] = table.pins as unknown as StoryWeather[], lead: string | null = null): Pin[] {
  const order = new Map(Object.keys(p.story).map((id, i) => [id, i + 1]));
  // 開始的先後：先看是哪一幕（story 照開始和讀完的順序排），再看第幾段
  const since = ({ from = [] }: StoryWeather) => max(0, ...from.flat().map((k) => { const [kind, id, n] = k.split(':'); return (order.get(id!) ?? 0) + (kind === 'done' ? .99 : (Number(n ?? 0) + (kind === 'open' ? .5 : 0)) / 100); }));
  return rows.filter((row) => (!row.from || met(row.from, p)) && !(row.until && met(row.until, p)) && (row.kind === 'daily' || !late(row, p, quests, zones)))
    .map((row, i) => ({ row, i, since: since(row), rank: lead && during(row, lead) ? 4 : KIND[row.kind] }))
    .sort((a, b) => a.rank - b.rank || a.since - b.since || a.i - b.i)
    .map(({ row: { from: _, until: __, kind: ___, ...pin } }) => pin);
}
