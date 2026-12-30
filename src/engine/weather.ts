/**
 * 全遊戲共用的天氣。同一個時間、同一個地方，誰來問都是同一個答案（docs/sky.md「天氣」）。
 * 純函式：不讀時鐘、不抽亂數、不碰畫面。先看故事寫了什麼，沒寫的才照地形算。
 */
import type { Quest, StoryWeather, Zone } from '../content/schema.ts';
import shape from '../content/maps/kingdom-shape.json';
import kingdom from '../content/maps/kingdom.json';
import table from '../content/story-weather.json';
import type { SaveData } from '../save/types.ts';
import { annualRain, habitatElevation, weatherTerrain } from './landform/ecology.ts';
import { streams } from './landform/river.ts';
import { snowCover } from './landform/snow.ts';
import { channels, feeders } from './landform/streams.ts';
import { watercourses } from './landform/wind.ts';
import { latLon } from './map.ts';
import { passed } from './quest.ts';
import { sample, type Pt, type Shape } from './realm.ts';

const { cos, floor, hypot, max, min, PI, sin } = Math;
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
interface Bed { x: number; y: number; basin: Basin; /** 0 河源、1 河口 */ down: number; /** 四條大河。早上會冒水氣，小溪不夠 */ big: boolean }
const cellOf = (x: number, y: number) => floor(x / REACH) * 4096 + floor(y / REACH);

/** 河源決定整條河的雨勢；一條河下雨，沿岸都在下。第一次問的時候整理一次 */
let land: { beds: Map<number, Bed[]>; basins: Map<string, Basin>; paths: (readonly Pt[])[] } | null = null;
function lay() {
  const beds = new Map<number, Bed[]>(), basins = new Map<string, Basin>();
  const paths: (readonly Pt[])[] = [...watercourses(shape as unknown as Shape).rivers.slice(0, streams.length), ...channels.lines, ...feeders.lines];
  for (const [n, path] of paths.entries()) {
    const basin = sourceOf(path);
    basins.set(path[0]!.join(), basin);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!, b = path[i]!, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, key = cellOf(x, y);
      // 雨勢沿著河分段變小，段落和畫河面的 32 點一段相同（assets/map/kingdom048/segments.ts）
      const first = 1 + 32 * floor((i - 1) / 32), end = min(path.length, first + 32);
      const list = beds.get(key), bed = { x, y, basin, down: (first + end - 2) / 2 / (path.length - 1), big: n < streams.length };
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

function bedNear(x: number, y: number, bigOnly = false): (Bed & { d: number }) | null {
  const { beds } = (land ??= lay());
  let best: Bed | null = null, d = REACH;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const bed of beds.get(cellOf(x + i * REACH, y + j * REACH)) ?? []) {
    if (bigOnly && !bed.big) continue;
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

/**
 * 地形怎麼變成天氣，數字都在這裡，說明在 docs/sky.md「自然的霧和風」。都是洛恩的設計值，不是實測。
 * 風力停在 .7 以下，紙做的失名者才不會因為海風躲起來（engine/roam）。
 */
const NATURE = {
  /** 山腰霧：下午，不太冷也不太熱的高度，而且迎風。lift 是迎風到幾倍開始起霧，winds 是西風、東南風各占幾成 */
  slope: { fog: .7, hours: [14, 18], warm: [1, 9.5], lift: 1.05, winds: { first: [.6, .4], winter: [1, 0], second: [.8, .2], summer: [.3, .7] } },
  /** 盆地晨霧：四周要圍得住（basin），不能在山口和山脊上（比兩公里內平均高 perch 公尺就沒有），還要有水氣（年雨量夠，或旁邊有大河） */
  basin: { fog: .75, until: 9.5, shut: .55, perch: 60, rain: 700 },
  /** 海霧：春天夜裡到早上，暖溼的空氣吹過冷的海面。還沒有海水溫度，先抽日子；秋冬的海霧由故事指定 */
  sea: { fog: .6, term: 'second', until: 10, chance: .3, km: 6, high: 80 },
  /** 海陸風：離海幾公里內有。白天吹向陸地，夜裡吹向海 */
  shore: { force: .35, km: 15, cap: .68 },
} as const;

/** 比兩公里內的平均高多少公尺。谷底是負的，山口和山脊是正的 */
function perch(x: number, y: number, z: number): number {
  let sum = 0;
  for (let i = 0; i < 8; i++) sum += habitatElevation(x + 8 * cos(i * PI / 4), y + 8 * sin(i * PI / 4));
  return z - sum / 8;
}

/** 白天往山上、往陸地吹，晚上往山下、往海上吹，早晚各停一下；再加上長年的西風 */
function breeze(t: When, x: number, y: number, inlandKm: number): Weather['wind'] {
  const up = moves(t) ? sin((t.hour - 7) * PI / 12) : 0, e = 6, { shore } = NATURE;
  const slope = (d: number) => max(-1, min(1, d / 600));
  let dx = .22 + .5 * up * slope(habitatElevation(x + e, y) - habitatElevation(x - e, y)), dy = .5 * up * slope(habitatElevation(x, y + e) - habitatElevation(x, y - e));
  let force = hypot(dx, dy);
  if (up && inlandKm < shore.km) {
    // 往哪邊離海越來越遠，那邊就是陸地。分不出方向的（海中央）就不加
    const km = (u: number, v: number) => weatherTerrain(u, v).inlandKm, a = km(x + 16, y) - km(x - 16, y), b = km(x, y + 16) - km(x, y - 16), far = hypot(a, b);
    if (far >= 1) {
      const k = shore.force * up * smooth((shore.km - inlandKm) / 10) / far, most = max(force, shore.cap);
      dx += k * a; dy += k * b; force = hypot(dx, dy);
      if (force > most) { dx *= most / force; dy *= most / force; force = most; }
    }
  }
  return force < .02 ? { dx: 0, dy: 0, force: 0 } : { dx: dx / force, dy: dy / force, force: min(1, force) };
}

/** 自然的霧：山腰、盆地、海上三種，取最濃的 */
function mist(t: When, x: number, y: number, z: number, warm: number, bed: ReturnType<typeof bedNear>, { west, sea, inlandKm, basin }: ReturnType<typeof weatherTerrain>): number {
  const { slope, basin: bowl, sea: ocean } = NATURE, term = t.term ?? 'first';
  let fog = 0;
  if (t.hour > slope.hours[0] && t.hour < slope.hours[1]) {
    const [w, s] = slope.winds[term], [cold, hot] = slope.warm;
    fog = slope.fog * smooth((t.hour - slope.hours[0]) / 1.2) * smooth((slope.hours[1] - t.hour) / 1.2) * smooth((warm - cold) / 1.5) * smooth((hot - warm) / 1.5) * smooth((west * w + sea * s - slope.lift) / .15);
  }
  // 昨天下過雨，盆地就不起霧
  if (t.hour < bowl.until && term !== 'summer' && basin > bowl.shut && (annualRain(x, y) > bowl.rain || bedNear(x, y, true)) && !(bed && shower({ ...t, hour: 19, day: t.day - 1 }, bed.basin)))
    fog = max(fog, bowl.fog * smooth(t.hour / 4) * smooth((bowl.until - t.hour) / 2.5) * smooth((basin - bowl.shut) / .2) * smooth((bowl.perch - perch(x, y, z)) / 80));
  if (term === ocean.term && t.hour < ocean.until && inlandKm < ocean.km && sample(t.day, 9, 852) < ocean.chance)
    fog = max(fog, ocean.fog * smooth(t.hour / 3) * smooth((ocean.until - t.hour) / 2.5) * smooth((ocean.km - inlandKm) / 3) * smooth((ocean.high - z) / 60));
  return fog;
}

/** 沒有故事的時候 */
function nature(t: When, x: number, y: number, z: number, bed: ReturnType<typeof bedNear>): Weather {
  const near = bed ? min(1, (REACH - bed.d) / (REACH - FULL)) : 0, today = bed && shower(t, bed.basin), rain = bed ? falling(today, bed.down) * near : 0;
  const land = weatherTerrain(x, y), warm = warmth(x, y, z);
  let snow = 0, fog = 0, why = rain > 0 ? 'shower' : '';
  if (moves(t)) {
    // 雪：冬天，而且夠冷才下。全國同一天一起冷
    if (t.term === 'winter' && warm < 9 && sample(t.day, 7, 851) < .4) { snow = (.35 + .5 * sample(t.day, 8, 851)) * smooth((9 - warm) / 3); why ||= 'snow'; }
    fog = mist(t, x, y, z, warm, bed, land);
    if (fog > .05) why ||= 'mist';
  }
  return {
    rain, snow, fog, cloud: clamp(max(rain * 1.5, snow > 0 ? .8 : 0, fog * .5)), wind: breeze(t, x, y, land.inlandKm), still: false, why: why || 'clear',
    ground: near > 0 && today && today.age > .05 && today.age < 2 ? 'wet' : 'dry',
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

/** 故事積雪：鎮中心仍全白，半雪線跟原本的天氣範圍一致。沿著坡地從深雪走到草地，
 * 背陰處、風積處的融雪帶較寬。風雨和停止時間仍用原來的三格邊緣。 */
export function lyingAt(story: readonly Pin[], x: number, y: number): number {
  let snow = 0;
  for (const pin of story) if (pin.lying) for (const { at, r } of pin.where) {
    const edge = r + EDGE / 2, d = hypot(x-at[0], y-at[1]) - edge;
    const band = min(10, edge*.62);
    if (d >= band*1.3) continue;
    if (d <= -band*1.3) return 1;
    const slope = clamp(.5 + (habitatElevation(x,y+2)-habitatElevation(x,y-2))/300);
    const drift = .09*sin(.63*x+.22*y)+.055*cos(.39*x-.74*y);
    const half = band * (1+drift+(slope-.5)*.26);
    snow = max(snow, smooth(.5 - .5*d/half));
  }
  return snow;
}

/** 山上照哪一季的雪線：故事下過今年第一場雪，就照冬天的（pinsOf 的 WHITE） */
export const snowTerm = (term: Term | undefined, story: readonly Pin[]): Term => (story.some((p) => p.id === WHITE) ? 'winter' : term ?? 'first');

export function weatherAt(t: When, x: number, y: number, story: readonly Pin[]): Weather {
  const bed = bedNear(x, y), z = habitatElevation(x, y), w = nature(t, x, y, z, bed);
  // 故事寫了好天氣，沒提到霧，地形就不可以自己起霧
  for (const p of story) if (p.rain === 'none' && !p.snow && !p.fog) w.fog *= 1 - cover(p, x, y);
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
  // 積了雪的地方，下一場雨也還在。和大地圖畫的同一份規則
  if (snowCover(x, y, z, snowTerm(t.term, story), lyingAt(story, x, y)) >= .5) w.ground = 'snow';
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

/** 不是一種天氣，是一個記號：今年的第一場雪下過了，高山白到春天 */
const WHITE = 'white-hills';
/**
 * 故事在秋天就下雪，那一刻起整座王國的高山都用冬天的雪線，直到真的冬天接手，中間不會又變綠。
 * 春夏只有主線正在下雪時才算（〈輪值表上空一格〉已經跳到冬天）；那時候補走的支線，只白故事寫的那一圈。
 */
function whitened(p: Progress, quests: readonly Quest[], zones: readonly Zone[], rows: readonly StoryWeather[]): boolean {
  const snowy = rows.filter((r) => (r.snow || r.lying) && r.from && met(r.from, p) && !late(r, p, quests, zones));
  if (!snowy.length) return false;
  if (snowy.some((r) => r.kind === 'main' && !(r.until && met(r.until, p)))) return true;
  // 走到哪一年、是不是還在秋天。和 assets/map/daylight/calendar.ts 的 storyTerm 看同樣的東西
  const read = p.flags.map((f) => /^(volume|part-(?:one|two|three)-read)-(\d)$/.exec(f)).filter((m) => !!m).map((m) => ({ grade: Number(m[2]), autumn: m[1] === 'volume' }));
  const been = [...read, ...zones.filter((z) => !z.home && p.story[z.story]).map((z) => ({ grade: z.grade, autumn: z.term === 'first' }))], year = max(3, ...been.map((b) => b.grade));
  if (been.some((b) => b.grade === year && !b.autumn)) return false;
  const told = Object.keys(p.story), gradeOf = (id: string) => quests.find((q) => q.questId === id)?.grade ?? zones.find((z) => z.story === id)?.grade;
  // 路邊故事沒有年級：排在去年的主線後面讀的，才算今年
  const last = max(-1, ...told.map((id, i) => (quests.some((q) => q.questId === id && q.thread === 'main' && q.grade < year) || zones.some((z) => z.story === id && !z.home && z.grade < year) ? i : -1)));
  return snowy.some((r) => r.from!.flat().filter((k) => !k.startsWith('flag:')).some((k) => { const id = k.split(':')[1]!, own = gradeOf(id); return own ? own === year : told.indexOf(id) > last; }));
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
  const sky: Pin[] = rows.filter((row) => (!row.from || met(row.from, p)) && !(row.until && met(row.until, p)) && (row.kind === 'daily' || !late(row, p, quests, zones)))
    .map((row, i) => ({ row, i, since: since(row), rank: lead && during(row, lead) ? 4 : KIND[row.kind] }))
    .sort((a, b) => a.rank - b.rank || a.since - b.since || a.i - b.i)
    .map(({ row: { from: _, until: __, kind: ___, ...pin } }) => pin);
  return whitened(p, quests, zones, rows) ? [{ id: WHITE, where: [] }, ...sky] : sky;
}
