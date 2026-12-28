/**
 * 路重鋪以後，停在大地圖上的舊存檔要站在哪裡。資料是 content/maps/kingdom-moves.json，一次重鋪一筆，由鋪路的工具寫。
 * 只管大地圖。人在城鎮裡時，存的是那張小地圖的像素，不可以拿來換算。
 */
import { wayfoot } from './foot.ts';
import { length, type Pt, type Realm } from './realm.ts';

/** 舊路的一截：to 是整截拿掉、全部送到這一點；now 是改走新線，照走了幾成換過去 */
export interface Stretch { was: readonly Pt[]; to?: Pt | undefined; now?: readonly Pt[] | undefined }
/** 一次重鋪。net 是新路網的代號，記在存檔的位置旁邊，搬過就不會再搬 */
export interface Relaying { net: string; stretches: readonly Stretch[] }

/** 離舊路多近算站在路上；離城鎮多近算在門口。城鎮都沒有搬 */
const ON = 3, DOOR = 5;
const { hypot, max, min } = Math;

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

/** 走得到長明城嗎：先走到路上，路再接得過去 */
const reaches = (r: Realm, at: Pt): boolean => wayfoot(r, at, [r.k.center.at[0], r.k.center.at[1]]).path.length > 0;
/** 站得住、也走得出去的地方。站不住就近挪；四周被水或山壁圍住，就送到最近一條接得到長明城的路上 */
function firm(r: Realm, at: Pt): Pt {
  const spot = r.settle(at[0], at[1]);
  if (reaches(r, spot)) return spot;
  const near = r.roads.lines.flatMap((l) => (l.length ? [l.reduce((a, p) => (hypot(p[0] - at[0], p[1] - at[1]) < hypot(a[0] - at[0], a[1] - at[1]) ? p : a))] : []))
    .sort((a, b) => hypot(a[0] - at[0], a[1] - at[1]) - hypot(b[0] - at[0], b[1] - at[1]));
  for (const p of near) { const foot = r.settle(p[0], p[1]); if (reaches(r, foot)) return foot; }
  return r.settle(r.k.center.at[0]!, r.k.center.at[1]!);
}

/** 這個位置要搬到哪裡。沒有資料、已經是新路網的位置，或不認得的代號（比較新的版本存的），都回傳 null，一格也不動 */
export function resettle(list: readonly Relaying[], r: Realm, pos: { at: Pt; net?: string | undefined }): { at: [number, number]; net: string } | null {
  const net = netOf(list), done = pos.net ? list.findIndex((s) => s.net === pos.net) : -1;
  if (!net || pos.net === net || (pos.net && done < 0)) return null;
  let at = pos.at;
  // 隔了好幾次重鋪才回來的，照順序一次一次換
  for (const { stretches } of list.slice(done + 1)) {
    if (r.stops.some((s) => hypot(s.at[0] - at[0], s.at[1] - at[1]) < DOOR)) break;
    let best: Stretch | undefined, d = ON, f = 0;
    for (const s of stretches) { const hit = along(s.was, at); if (hit.d < d) { best = s; ({ d, f } = hit); } }
    if (best) at = best.to ?? pointAt(best.now!, f);
  }
  const [x, y] = firm(r, at);
  return { at: [x, y], net };
}
