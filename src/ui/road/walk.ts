/** 長路上的走法：純函式，不碰畫面。路線、霧與腳程沿用 Codex 的試走版（assets/maps/expedition/） */
import { exploredDepths, reveal } from '../../../assets/maps/expedition/mist.ts';
import { branches, roadY, SPEED, WIDTH } from '../../../assets/maps/expedition/route.ts';
import { kingdom } from '../content.ts';
import type { RoadMark } from '../../save/types.ts';

/** 走一條長路：region 是 kingdom.json 裡第幾個大區 */
export interface Trek { region: number; x: number; /** 離開大路多遠 */ off: number; /** 走過最遠的地方 */ max: number; /** 十條岔路各走到多深 */ depths: number[]; /** 自動走去哪裡 */ target: 'ahead' | 'back' | number | null }
export type Facing = '-side' | '-back' | '';
const { abs, sign } = Math, clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(n, a));
const approach = (x: number, to: number, step: number) => x + clamp(to - x, -step, step);
/** 離大路多遠還算走在路上 */
export const SHOULDER = 36;

export const roadId = (region: number) => `road/${kingdom.regions[region]!.id}`;
/** 存檔裡的位置代號是哪一條長路；不是長路時為 -1 */
export const regionOf = (zone: string | undefined) => kingdom.regions.findIndex((r) => zone === `road/${r.id}`);
/** 大地圖上的這個地點，是哪一條長路的第幾站 */
export function stationOf(name: string): { region: number; stop: number } | null {
  const region = kingdom.regions.findIndex((r) => r.stops.some((s) => s.name === name));
  return region < 0 ? null : { region, stop: kingdom.regions[region]!.stops.findIndex((s) => s.name === name) };
}
export const stationX = (stop: number) => (WIDTH * stop) / 3;
/** 腳邊的驛站；離得遠時為 null */
export const stationAt = (x: number): number | null => { const i = Math.round((x * 3) / WIDTH); return abs(x - stationX(i)) <= 118 ? i : null; };
/** 離開長路時，回到大地圖上最近走過的那一站 */
export const lastStation = (x: number): number => clamp(Math.floor((x + 118) / stationX(1)), 0, 3);

export function trekOn(region: number, old: RoadMark | undefined, x = old?.x ?? 0, off = 0): Trek {
  const at = clamp(x, 0, WIDTH);
  return { region, x: at, off: clamp(off, -480, 480), max: Math.max(old?.max ?? 0, at), depths: exploredDepths(region, 0, old?.depths), target: null };
}
export const endOf = (t: Trek, fork: number): number => { const p = branches(t.region)[fork]!; return p.y - roadY(t.region, p.x); };
/** 旁邊的岔路；沒有時為 -1 */
export const forkNear = (t: Trek): number => branches(t.region).findIndex((p) => abs(p.x - t.x) <= 240);
export const atEnd = (t: Trek, fork: number): boolean => fork >= 0 && abs(t.off - endOf(t, fork)) < 28 && abs(t.x - branches(t.region)[fork]!.x) < 40;
/** 手札用：走過的長路，走到哪一站、十條小路看過幾條 */
export const walked = (roads: Readonly<Record<string, RoadMark>>) => kingdom.regions.flatMap((r, i) => { const m = roads[r.id]; if (!m) return []; const t = trekOn(i, m); return [{ id: r.id, name: r.name, far: r.stops[lastStation(m.max)]!.name, end: m.max >= WIDTH, forks: t.depths.filter((_, k) => seen(t, k)).length }]; });
export const seen = (t: Trek, fork: number): boolean => t.depths[fork]! >= abs(endOf(t, fork)) - 1;

/** 走一小段。手動時依搖桿方向；arrived 是剛走到盡頭的岔路 */
export function walk(t: Trek, dt: number, pad: { x: number; y: number }, boost = 0): { dist: number; face: Facing | null; flip: boolean; arrived: number | null } {
  const step = dt * SPEED * (1 + boost), x0 = t.x, d0 = t.off, fork = forkNear(t), forks = branches(t.region);
  let { x: dx, y: dy } = pad, arrived: number | null = null;
  const push = Math.min(1, Math.hypot(dx, dy));
  if (push) t.target = null;
  if (t.target === 'ahead') {
    t.off = approach(d0, 0, step); t.x = Math.min(WIDTH, x0 + step);
    if (t.x === WIDTH) t.target = null;
  } else if (t.target !== null) {
    const to = t.target, x = to === 'back' ? x0 : forks[to]!.x, end = to === 'back' ? 0 : endOf(t, to);
    if (x !== x0) t.x = approach(x0, x, step); else t.off = approach(d0, end, step);
    if (t.x === x && t.off === end) { t.target = null; if (to !== 'back') arrived = to; }
  } else if (push) {
    if (abs(dx) > 2 * abs(dy)) dy = 0; else if (abs(dy) > 2 * abs(dx)) dx = 0;
    const speed = (step * push) / Math.hypot(dx, dy), end = fork < 0 ? 0 : endOf(t, fork);
    if (abs(d0) > SHOULDER || (dy && fork >= 0 && abs(x0 - forks[fork]!.x) < 46 && dy * end > 0)) {
      if (fork < 0) t.off = approach(d0, 0, step);
      else {
        // 在小路上只能前進或折返；往旁邊推等於走回大路
        t.x = approach(x0, forks[fork]!.x, step);
        t.off = clamp(d0 + (dy || -sign(d0) * abs(dx)) * speed, Math.min(0, end), Math.max(0, end));
        if (atEnd(t, fork) && abs(d0 - end) >= 28) arrived = fork;
      }
    } else { t.x = clamp(x0 + dx * speed, 0, WIDTH); t.off = clamp(d0 + dy * speed, -SHOULDER, SHOULDER); }
  }
  t.max = Math.max(t.max, t.x);
  reveal(t.region, t.x, t.off, t.depths);
  if (atEnd(t, fork)) t.depths[fork] = abs(endOf(t, fork));
  const moved = Math.hypot(t.x - x0, t.off - d0);
  return { dist: moved, face: t.x !== x0 ? '-side' : t.off < d0 ? '-back' : t.off > d0 ? '' : null, flip: t.x < x0, arrived };
}
