/** 全圖上的地名寫在哪裡。「你在這裡」的大頭針和任務記號照這張表讓開，不蓋住字 */
import type { Pt } from '../engine/realm.ts';
import { FAR, kingdom } from './content.ts';

/** 王國座標的一塊長方形：左、上、右、下 */
export type Box = readonly [number, number, number, number];
/** 小圖照這個大小排：一格 2/3 像素，正好是打開全圖時的樣子。再縮小，小圖和挪開的距離會一起縮，排法不變 */
export const DRAWN = 2 / 3;

/** 字的中間、底線、大小和字距。印在底圖上的照 assets/map/atlas053/draw.ts，兩邊要一起改 */
type Word = readonly [x: number, y: number, size: number, space?: number];
const APART: Record<string, Word> = {
  長明城: [600, 850, 34, 6], 北倉鎮: [638, 345, 18], 騎士校場: [681, 1106, 18], 路塔: [964, 1276, 21], 星塔: [950, 437, 20], 東橋遺址: [953, 1102, 20], 衡塔: [521, 320, 21],
};
/** 等高線圖上，這三個名字寫在另一邊 */
const TOPO: Record<string, Word> = { 星塔: [973, 437, 20], 舊渡口: [816, 971, 21], 東橋遺址: [820, 1068, 21] };
const box = (name: string, [x, y, size, space = 1]: Word): Box => { const half = (name.length * (size + space)) / 2 + 2; return [x - half, y - size * .88, x + half, y + size * .16]; };

/** 白霧退開才寫上去的地名。梨坡關寫在圈的左邊，下面留給東橋遺址的記號；它和晚梨村相距只有 32 格，灰渡的字要避開河口灣 */
export const farWord = ({ at: [x, y], step }: { at: readonly number[]; step: number }): Word => (step === 1 ? [x! - 47, y! + 6, 19, 0] : [x! + 22, y! + 29, 19, 0]);
export const nameBoxes = (topo: boolean, far: readonly { name: string; at: readonly number[]; step: number }[]): Box[] => [
  ...[kingdom.center, kingdom.practice, ...kingdom.villages, ...kingdom.regions.flatMap((r) => r.stops)].map(({ name, at: [x, y] }) => box(name, (topo && TOPO[name]) || APART[name] || [x!, y! + 26, 22])),
  ...far.filter((p) => FAR.some((f) => f.name === p.name)).map((p) => box(p.name, farWord(p))),
];

type Round = { at: Pt; r: number };
/** 碰到多少。蓋住字最糟，算四倍；記號碰到別的圈還認得出來 */
const over = ([x, y]: Pt, r: number, names: readonly Box[], rounds: readonly Round[]) =>
  4 * names.reduce((sum, [l, t, rt, b]) => sum + Math.max(0, r - Math.hypot(x - Math.min(Math.max(x, l), rt), y - Math.min(Math.max(y, t), b))), 0)
  + rounds.reduce((sum, o) => sum + Math.max(0, r + o.r - Math.hypot(x - o.at[0], y - o.at[1])), 0);
/** 由前往後試，第一個完全不碰到的；都會碰到就選碰得最少的 */
function clearest<S extends {}>(spots: readonly S[], cost: (s: S) => number): S {
  let best = spots[0]!, least = Infinity;
  for (const s of spots) { const c = cost(s); if (c < least) { best = s; least = c; } if (!c) break; }
  return best;
}

/** 大頭針的圓頭：針尖到圓心、半徑（像素） */
const HEAD = 15.6, WIDE = 13;
/** 針尖永遠指著 me，圓頭往不會蓋到地名的那一邊倒。turn 是從正上方順時針幾度 */
export function pinAt(me: Pt, names: readonly Box[]): { turn: number; head: Round } {
  const head = (turn: number): Round => ({ at: [me[0] + (Math.sin(turn * Math.PI / 180) * HEAD) / DRAWN, me[1] - (Math.cos(turn * Math.PI / 180) * HEAD) / DRAWN], r: WIDE / DRAWN });
  const turn = clearest([0, 45, -45, 90, -90, 120, -120, 150, -150, 180], (t) => { const h = head(t); return over(h.at, h.r, names, []); });
  return { turn, head: head(turn) };
}

/** 城鎮的圈離地點多高（像素）。平常往上提，不壓到寫在下面的地名；那裡就有字時換一個高度 */
export const RING = 11;
export const ringLift = (at: Pt, names: readonly Box[]): number => clearest([-9, -13, -3, 0, 3], (up) => over([at[0], at[1] + up / DRAWN], RING / DRAWN, names, []));

/** 任務記號的半徑（像素），和它可以放在圈的哪一邊 */
export const MARK = 12;
const SIDES: readonly Pt[] = [[0, -29], [26, -29], [-26, -29], [27, -9], [-27, -9], [0, 21], [25, 12], [-25, 12]];
/** 每一個記號離自己的地點多遠（像素）。先放正上方，會蓋到地名、大頭針、別的圈或別的記號才換邊；旁邊最擠的地點先挑 */
export function markSides(stops: readonly { at: Pt; mark: boolean }[], names: readonly Box[], head: Round): Pt[] {
  const placed: Round[] = [head], sides = stops.map(() => SIDES[0]!), circles = stops.map(({ at }): Round => ({ at: [at[0], at[1] + ringLift(at, names) / DRAWN], r: 9 / DRAWN }));
  const room = stops.map(({ at }, i) => Math.min(...stops.map((s, j) => (i === j ? Infinity : Math.hypot(s.at[0] - at[0], s.at[1] - at[1])))));
  for (const i of stops.map((_, i) => i).filter((i) => stops[i]!.mark).sort((a, b) => room[a]! - room[b]!)) {
    const { at } = stops[i]!, rings = circles.filter((_, j) => j !== i);
    const spot = ([dx, dy]: Pt): Pt => [at[0] + dx / DRAWN, at[1] + dy / DRAWN];
    sides[i] = clearest(SIDES, (s) => over(spot(s), MARK / DRAWN, names, [...placed, ...rings]));
    placed.push({ at: spot(sides[i]!), r: MARK / DRAWN });
  }
  return sides;
}
