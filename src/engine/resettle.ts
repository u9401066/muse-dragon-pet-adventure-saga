/**
 * 路重鋪以後，停在大地圖上的舊存檔要站在哪裡。資料是 content/maps/kingdom-moves.json，由鋪路的工具寫。
 * 只管大地圖。人在城鎮裡時，存的是那張小地圖的像素，不可以拿來換算。
 */
import { onBridge } from './bridges.ts';
import { length, paceOf, SCALE, type Pt, type Realm } from './realm.ts';

/** 舊路的一截：to 是整截拿掉、全部送到這一點；now 是改走新線，照走了幾成換過去；兩個都沒寫的還在原地 */
export interface Stretch { was: readonly Pt[]; to?: Pt | undefined; now?: readonly Pt[] | undefined }
/**
 * 一次搬移：從 from 那份路網換到 net 這份。代號記在存檔的位置旁邊，搬過就不會再搬；from 空的是還沒重鋪過的那一份。
 * 已經出版過才又重鋪的，一次寫兩筆：最早的換到現在、上一版換到現在，兩種存檔都從自己腳下的路算起
 */
export interface Relaying { from: string; net: string; stretches: readonly Stretch[] }

/** 離舊路多近算站在路上；離城鎮多近算在門口。城鎮都沒有搬 */
const ON = 3, DOOR = 5;
const { floor, hypot, max, min } = Math;

/** 現在這份路網的代號；從來沒有重鋪過是空字串 */
export const netOf = (list: readonly Relaying[]): string => list.at(-1)?.net ?? '';

/** 折線上最近的一點：離多遠、在全長的幾成 */
function along(line: readonly Pt[], [x, y]: Pt): { d: number; f: number } {
  let d = Infinity, at = 0, gone = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1]!, u = line[i]![0] - a, v = line[i]![1] - b, long = hypot(u, v), t = max(0, min(1, ((x - a) * u + (y - b) * v) / (long * long || 1))), e = hypot(a + u * t - x, b + v * t - y);
    if (e < d) { d = e; at = gone + long * t; }
    gone += long;
  }
  return { d, f: gone ? at / gone : 0 };
}
function pointAt(line: readonly Pt[], f: number): Pt {
  let left = length(line) * f;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1]!, [u, v] = line[i]!, long = hypot(u - a, v - b);
    if (left <= long) { const t = long ? left / long : 0; return [a + (u - a) * t, b + (v - b) * t]; }
    left -= long;
  }
  return line.at(-1)!;
}

/** 漫過去時一格幾單位 */
const CELL = 0.6;
/** 走得出去嗎：不管有沒有路，朝著長明城一格一格漫過去，漫得到就算。白霧、水和岩壁都過不去 */
export function free(r: Realm, from: Pt): boolean {
  const [cx, cy] = r.k.center.at as unknown as Pt, seen = new Set([0]), lanes: [number, number][][] = [], near = (c: number, d: number) => hypot(from[0] + c * CELL - cx, from[1] + d * CELL - cy);
  const foot = (c: number, d: number) => paceOf(r.ground(from[0] + c * CELL, from[1] + d * CELL)) > 0;
  const add = (c: number, d: number) => { const k = floor(near(c, d)); (lanes[k] ??= []).push([c, d]); return k; };
  if (!foot(0, 0)) return false;
  // 先看離長明城近的那幾格，多半一路直直走過去就到了
  for (let k = add(0, 0); k < lanes.length;) {
    const at = lanes[k]?.pop();
    if (!at) { k++; continue; }
    const [c, d] = at;
    if (near(c, d) < DOOR) return true;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const id = (c + a) * 8192 + d + b;
      if (seen.has(id)) continue;
      seen.add(id);
      // 小溪比一格還窄，中間也要踩得到地
      if (foot(c + a, d + b) && foot(c + a / 2, d + b / 2)) k = min(k, add(c + a, d + b));
    }
  }
  return false;
}
/** 站在橋旁邊的水岸，直直走向最近的路會撞上欄杆：挪到同一岸的橋頭，站在路中間 */
function bridgehead(r: Realm, at: Pt): Pt {
  const over = ([x, y]: Pt) => onBridge(r, x * SCALE, y * SCALE), next = over(at) ? undefined : r.route(at, r.k.center.at as unknown as Pt)[0], b = next && hypot(next[0] - at[0], next[1] - at[1]) < DOOR && over(next);
  if (!b) return at;
  const side = (at[0] * SCALE - b.x) * b.c + (at[1] * SCALE - b.y) * b.s < 0 ? -1 : 1, out = side * (b.span / 2 / SCALE + 0.6), end = r.roads.near(b.x / SCALE + b.c * out, b.y / SCALE + b.s * out, 1);
  return end && paceOf(r.ground(...end.at)) && !over(end.at) ? end.at : at;
}
/** 站得住、也走得出去的地方。站不住就近挪；四周被水或山壁圍住，就送到最近一條走得到長明城的路上。原野上好好站著的不動 */
function firm(r: Realm, at: Pt): Pt {
  const spot = r.settle(at[0], at[1]);
  if (free(r, spot)) return bridgehead(r, spot);
  const near = r.roads.lines.flatMap((l) => (l.length ? [l.reduce((a, p) => (hypot(p[0] - at[0], p[1] - at[1]) < hypot(a[0] - at[0], a[1] - at[1]) ? p : a))] : []))
    .sort((a, b) => hypot(a[0] - at[0], a[1] - at[1]) - hypot(b[0] - at[0], b[1] - at[1]));
  for (const p of near) { const foot = r.settle(p[0], p[1]); if (free(r, foot)) return foot; }
  return r.settle(r.k.center.at[0]!, r.k.center.at[1]!);
}

/** 這個位置要搬到哪裡。沒有資料、已經是新路網的位置，或不認得的代號（比較新的版本存的），都回傳 null，一格也不動 */
export function resettle(list: readonly Relaying[], r: Realm, pos: { at: Pt; net?: string | undefined }): { at: [number, number]; net: string } | null {
  const net = netOf(list), steps: Relaying[] = [];
  // 從存檔那一份路網換起。能一次換到最新的就一次換，不行才照出版的順序一份一份換
  for (let here = pos.net ?? ''; here !== net;) {
    const next = list.filter((s) => s.from === here).at(-1);
    if (!next || steps.includes(next)) return null;
    steps.push(next); here = next.net;
  }
  if (!steps.length) return null;
  let at = pos.at;
  for (const { stretches } of steps) {
    if (r.stops.some((s) => hypot(s.at[0] - at[0], s.at[1] - at[1]) < DOOR)) break;
    let best: Stretch | undefined, d = ON, f = 0;
    for (const s of stretches) { const hit = along(s.was, at); if (hit.d < d) { best = s; ({ d, f } = hit); } }
    if (best) at = best.to ?? (best.now ? pointAt(best.now, f) : at);
  }
  const [x, y] = firm(r, at);
  return { at: [x, y], net };
}
