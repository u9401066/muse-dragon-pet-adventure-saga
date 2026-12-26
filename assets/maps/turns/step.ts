import type { Zone, ZoneObject } from '../../../src/content/schema.ts';
import { isBlocked, step, TILE, type Gate } from '../../../src/engine/map.ts';

/** 手動沿牆轉入路口。只在主軸被擋、前一格可走、鞋尖擦著內角時幫忙。
 * 先測側移再測前進，兩段都走原碰撞，修正量也算在這一步的距離內。 */
export function cornerStep(map: Zone, x: number, y: number, dx: number, dy: number) {
  const direct = step(map, x, y, dx, dy);
  const across = Math.abs(dx) > Math.abs(dy);
  const forward = across ? dx : dy, side = across ? dy : dx;
  if (!forward || Math.abs(side) > .35 * Math.abs(forward) ||
      (across ? direct.x !== x : direct.y !== y)) return direct;
  const c = Math.floor(x / TILE), r = Math.floor(y / TILE), sign = Math.sign(forward);
  if (isBlocked(map, c + (across ? sign : 0), r + (across ? 0 : sign))) return direct;
  // 角色腳框左右各 11、前後各 5.5，格邊留半像素。
  const offset = across ? y - r * TILE : x - c * TILE;
  const inset = across ? 6 : 11.5;
  const shift = Math.max(inset, Math.min(TILE - inset, offset)) - offset;
  if (!shift || Math.abs(shift) > 9) return direct;
  const nudge = (d: number) => step(map, x, y, across ? 0 : d, across ? d : 0);
  const trial = nudge(shift);
  const go = (p: typeof direct, d: number) => step(map, p.x, p.y, across ? d : 0, across ? 0 : d);
  const test = go(trial, forward);
  if (across ? test.x === x : test.y === y) return direct;
  const length = Math.hypot(dx, dy);
  if (Math.abs(shift) >= length) return nudge(Math.sign(shift) * length);
  return go(trial, sign * Math.sqrt(length * length - shift * shift));
}

/** 牆邊的寶箱不該只能在幾個像素的位置打開。門、任務及主動點選的物件優先。 */
export function besideChest(best: ZoneObject | Gate | null, map: Zone, x: number, y: number,
  targets: ReadonlySet<string>, opened: readonly string[]) {
  if (!best || (best.kind !== 'building' && best.kind !== 'clue') || targets.has(best.id)) return best;
  let choice: ZoneObject = best, reach = TILE + 1;
  for (const o of map.objects) {
    if (o.kind !== 'chest' || o.buried || opened.includes(o.id)) continue;
    const distance = Math.hypot((o.at[0]+.5)*TILE - x, (o.at[1]+.5)*TILE - y);
    if (distance < reach) { choice = o; reach = distance; }
  }
  return choice;
}
