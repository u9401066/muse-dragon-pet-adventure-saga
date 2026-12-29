/** 去不在路上的地方，或從那裡回到路上：中間沿著大道走，兩頭穿過原野。原本的「沿路走」只到得了路邊（realm.ts 的 route） */
import { beyondRail } from './bridges.ts';
import { bearing } from './map.ts';
import { paceOf, type Pt, type Realm } from './realm.ts';

const { ceil, floor, hypot, max, min } = Math;
/** 一格幾單位；離終點多近就算到了（練習要走到 2 單位以內）；離得這麼近就先試著直接走過去 */
const STEP = 0.6, NEAR = 1.1, CLOSE = 24;
/** 最多找幾格。直接走過去的那一次少找一點，找不到就早點改走大道 */
const MOST = 25000, SHORT = 3000;
/** 路斷掉時要繞過整片白霧或一圈岩壁，找得遠一點 */
const WILD = 90000;
/** 夾在兩條溪中間，要繞很遠才回得到大路：細格子找不到，再用兩倍寬的格子找遠一點 */
const WIDE = STEP * 2, FAR = 60000;
/** 帶回大路要走這麼遠，就先跟孩子說一聲 */
const LONG = 40;
/** 看幾格停一下，讓畫面先動（KingdomScene.ts 每一格畫面接著算一點） */
const BREATH = 24;
/** 離路多遠才要另外找路。路面和城鎮照原本的走法 */
export const offRoad = (r: Realm, [x, y]: Pt): boolean => r.verge(x, y, 2) > 0.6 && !r.stops.some((s) => hypot(s.at[0] - x, s.at[1] - y) < 5);

type Spot = { c: number; d: number; g: number; f: number; back: Spot | null };
const key = (c: number, d: number): number => (c + 4096) * 8192 + d + 4096;
/** 從 from 往 aim 的方向一格一格找，走到 there 說可以的地方；回傳轉彎的地方。wet 是要不要走航線，shut 是另外不能踩的地方 */
function* seek(r: Realm, from: Pt, aim: Pt, wet: boolean, most: number, there: (x: number, y: number) => boolean, shut?: (x: number, y: number) => boolean, size = STEP): Generator<void, Pt[] | null> {
  const pace = (x: number, y: number): number => { const g = r.ground(x, y); return (g === 'b' && !wet) || shut?.(x, y) ? 0 : paceOf(g); };
  const at = (c: number, d: number): Pt => [from[0] + c * size, from[1] + d * size], paces = new Map<number, number>(), done = new Set<number>();
  const free = (c: number, d: number): number => { const k = key(c, d); let p = paces.get(k); if (p === undefined) paces.set(k, p = pace(...at(c, d))); return p; };
  // 貼著水邊和山壁走容易卡住，算遠一點
  const cost = (c: number, d: number): number => { const p = free(c, d); return !p ? 0 : free(c + 1, d) && free(c - 1, d) && free(c, d + 1) && free(c, d - 1) ? 1 / p : 3 / p; };
  /** 小溪比一格還窄：兩格中間也要踩得到地 */
  const dry = (a: Spot, b: Spot) => { const [x, y] = at(a.c, a.d), [p, q] = at(b.c, b.d); return (size > STEP ? [0.5, 0.25, 0.75, 0.125, 0.375, 0.625, 0.875] : [0.5, 0.25, 0.75]).every((k) => pace(x + (p - x) * k, y + (q - y) * k) > 0); };
  // 小根堆積：格子多的時候才不會越找越慢
  const heap: Spot[] = [];
  const push = (s: Spot) => { let i = heap.push(s) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up]!.f <= s.f) break; heap[i] = heap[up]!; i = up; } heap[i] = s; };
  const pop = (): Spot => {
    const out = heap[0]!, last = heap.pop()!;
    if (heap.length) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1]!.f < heap[k]!.f) k++; if (heap[k]!.f >= last.f) break; heap[i] = heap[k]!; i = k; } heap[i] = last; }
    return out;
  };
  push({ c: 0, d: 0, g: 0, f: 0, back: null });
  for (let n = 0, turn = 1; heap.length && n < most; turn++) {
    if (turn % (size > STEP ? BREATH / 3 : BREATH) === 0) yield;
    const s = pop(), { c, d, g } = s, k = key(c, d);
    // 兩格中間踩不踩得到地，輪到這一格才查：大半的格子查一次就夠
    if (done.has(k) || (s.back && !dry(s.back, s))) continue;
    done.add(k);
    if (there(...at(c, d))) return yield* straighten(s, at, pace, size > STEP ? 28 : AHEAD);
    n++;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const u = c + a, v = d + b;
      if (done.has(key(u, v))) continue;
      const w = cost(u, v);
      // 斜走時兩邊都要過得去，不擦過水角
      if (!w || (a && b && (!free(u, d) || !free(c, v)))) continue;
      const next = g + hypot(a, b) * size * w, [x, y] = at(u, v);
      push({ c: u, d: v, g: next, f: next + hypot(aim[0] - x, aim[1] - y), back: s });
    }
  }
  return null;
}
/** 一次最多拉直幾格長，太遠的多半看不過去；寬格子少看幾格，一次才不會問太多地形 */
const AHEAD = 60;
type Pace = (x: number, y: number) => number;
/** 從 a 直直走到 b，左右各讓一點，中間都踩得到地嗎 */
function clear(pace: Pace, a: Pt, b: Pt): boolean {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]], d = hypot(dx, dy) || 1, [px, py] = [(-dy / d) * 0.3, (dx / d) * 0.3];
  const walk = (gap: number, sides: readonly number[]) => { const n = max(1, ceil(d / gap)); for (let i = 0; i <= n; i++) { const x = a[0] + (dx * i) / n, y = a[1] + (dy * i) / n; if (!sides.every((k) => pace(x + px * k, y + py * k))) return false; } return true; };
  // 先大步看過去，看得到再一小步一小步查
  return walk(1.5, [0]) && walk(0.12, [0, 1, -1]);
}
/** 一格一格的鋸齒拉直：看得過去就直走 */
function* straighten(end: Spot, at: (c: number, d: number) => Pt, pace: Pace, ahead: number): Generator<void, Pt[]> {
  const pts: Pt[] = [];
  for (let s: Spot | null = end; s; s = s.back) pts.push(at(s.c, s.d));
  pts.reverse();
  const out: Pt[] = [pts[0]!];
  // 看不過去就縮短三成再看，不必一格一格試
  for (let i = 0; i < pts.length - 1;) { let j = min(i + ahead, pts.length - 1); while (j > i + 1 && !clear(pace, pts[i]!, pts[j]!)) { yield; j = i + max(1, floor((j - i) * 0.7)); } yield; out.push(pts[j]!); i = j; }
  return out;
}
/** 走到牠旁邊就好，不必踩到牠身上 */
function beside(way: Pt[], to: Pt): Pt[] {
  const last = way.at(-2);
  if (!last) return way;
  const [dx, dy] = [to[0] - last[0], to[1] - last[1]], d = hypot(dx, dy);
  return d <= NEAR ? way.slice(0, -1) : [...way.slice(0, -1), [to[0] - (dx / d) * NEAR, to[1] - (dy / d) * NEAR]];
}

/** far：先繞一大段才回得到大路，有多遠（單位）。gate：大路在哪裡，帶不到時指給孩子看。 */
export interface Way { path: Pt[]; whole: boolean; far?: number; gate?: Pt }
/**
 * 起點或終點不在路上時怎麼走。離得近就直接穿過去；遠的先走到路上，沿著大道到離那裡最近的路口，再走進去。
 * whole 是 false 表示四周隔著水或山壁，只能帶到最近的路邊；連路都到不了就是空的。
 * 手機一口氣算完會停住一兩秒，所以算一點就停一下，叫的人一格畫面接著算一點
 */
export function* wayfinding(r: Realm, from: Pt, to: Pt): Generator<void, Way> {
  // 橋只能從兩頭上去，從旁邊碰到欄杆會停住
  const rail = (x: number, y: number) => beyondRail(r, x, y);
  const wet = r.ground(...to) === 'b', away = offRoad(r, to), near = away && hypot(to[0] - from[0], to[1] - from[1]) < CLOSE && r.verge(...from, 1) > 0.3, onRoad = (x: number, y: number) => r.verge(x, y, 1) < 0.3;
  const straight = near ? yield* seek(r, from, to, wet, SHORT, (x, y) => hypot(x - to[0], y - to[1]) <= NEAR, rail) : null;
  if (straight) return { path: straight, whole: true };
  let road = r.route(from, to), start = from, lead: Pt[] = [], far: number | undefined;
  const found = (path: Pt[], whole: boolean): Way => ({ path: [...lead, ...path], whole, ...(far && { far, gate: start }) });
  const along = (way: Pt[]) => way.filter((_, i) => i % 2 === 0 || i === way.length - 1);
  if (!road.length) return yield* across(r, from, to);
  yield;
  // 站在原野上，直直走向最近的路會被小溪擋住：先繞到路上。繞不過去就不帶，免得一直撞著水邊走
  const foot = (x: number, y: number) => paceOf(r.ground(x, y));
  if (offRoad(r, from) && foot(...from) && !clear(foot, from, road[0]!)) {
    const gate = road[0]!, boat = r.ground(...gate) === 'b';
    const back = (yield* seek(r, from, gate, boat, MOST, onRoad, rail)) ?? (yield* seek(r, from, gate, boat, FAR, onRoad, rail, WIDE));
    if (!back) return { path: [], whole: false, gate };
    lead = back; const long = back.reduce((sum, p, i) => i ? sum + hypot(p[0] - back[i - 1]![0], p[1] - back[i - 1]![1]) : 0, 0); if (long > LONG) far = long; start = back.at(-1)!; road = r.route(start, to); yield;
  }
  if (!away) return found([...along(road), to], true);
  const out = yield* seek(r, to, road.at(-1)!, wet, MOST, onRoad, rail), stop = found(along(road), false);
  if (!out) return stop;
  yield;
  const gate = out.at(-1)!, way = r.route(start, gate);
  return way.length ? found([...along(way), ...beside(out.reverse(), to)], true) : stop;
}
/** 離大路遠的時候要跟孩子說的話：先說大路在哪一邊，再帶他走；真的帶不到，也指給他看 */
export function wayHint(geo: Realm['k']['geo'], from: Pt, way: Way): string | null {
  if (!way.path.length) return way.gate ? `大路在${bearing(geo, from, way.gate).dir}邊，可是中間隔著水或山壁。往那邊找找看，再按「沿路走」。` : '從這裡走不過去。先自己找到大路，再按「沿路走」。';
  return way.far && way.gate ? `這裡離大路很遠。大路在${bearing(geo, from, way.gate).dir}邊，要繞過水邊，先帶你走回去。` : null;
}
/**
 * 沿著路走不到：路被白霧蓋住一截、還沒打開，或山谷裡沒有路。先沿著路走到斷掉的地方，穿過原野到對面那條路，再照平常帶。
 * 終點那裡沒有路，就從終點往外找，再倒過來走
 */
function* across(r: Realm, from: Pt, to: Pt): Generator<void, Way> {
  const none: Way = { path: [], whole: false }, here = r.part(from), goal = r.part(to);
  // 橋只能從兩頭上去，繞遠路時常會經過橋邊
  const hop = (a: Pt, aim: Pt | null, part: number) => (aim ? seek(r, a, aim, false, WILD, (x, y) => r.verge(x, y, 1) < 0.3 && r.part([x, y]) === part, (x, y) => beyondRail(r, x, y)) : null);
  if (goal < 0) {
    const work = here < 0 ? null : hop(to, r.closest(to, here), here), out = work && (yield* work);
    if (!out) return none;
    const rest = yield* wayfinding(r, from, out.at(-1)!);
    return rest.whole ? { ...rest, path: [...rest.path, ...out.reverse(), to] } : none;
  }
  const near = here < 0 ? null : r.gap(here, goal);
  // 斷掉的地方過不去，再試從現在站的地方直接走
  for (const [start, aim] of [...(near ? [near] : []), [from, r.closest(from, goal)] as const]) {
    const lead = start === from ? null : yield* wayfinding(r, from, start), work = !lead || lead.whole ? hop(start, aim, goal) : null, walk = work && (yield* work);
    if (!walk) continue;
    const rest = yield* wayfinding(r, walk.at(-1)!, to);
    if (rest.path.length) return { ...(lead?.far && { far: lead.far, gate: lead.gate }), path: [...(lead?.path ?? []), ...walk, ...rest.path], whole: rest.whole };
  }
  return none;
}
/** 一口氣算完：測試和不急著畫的地方用 */
export function wayfoot(r: Realm, from: Pt, to: Pt): Way {
  const work = wayfinding(r, from, to);
  for (;;) { const step = work.next(); if (step.done) return step.value; }
}
