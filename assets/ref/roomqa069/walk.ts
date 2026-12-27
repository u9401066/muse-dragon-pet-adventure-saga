/** 不啟動 Phaser。依 ZoneScene.guideTo、movement、closest 逐步走至按鈕出現。 */
import type { Zone, ZoneObject } from '../../../src/content/schema.ts';
import { approach, atGate, isBlocked, nearest, routeTo, standTiles, step, TILE, type Gate } from '../../../src/engine/map.ts';
import { besideChest, cornerStep } from '../../maps/turns/step.ts';
import { stance } from '../../map/aisles/stance.ts';
import { leaving } from '../../map/roomqa069/exit.ts';

export type Point = [number, number];
export const center = ([x, y]: Point): Point => [(x + .5) * TILE, (y + .5) * TILE];
const cell = (v: number) => Math.floor(v / TILE);
const speed = 136;

/** 四隻角各自查格，連續檢查路上和停步時的腳框。 */
export function clear(map: Zone, [x, y]: Point) {
  return [x - 11, x + 11].every(a => [y - 5.5, y + 5.5].every(b => !isBlocked(map, cell(a), cell(b))));
}

export function walk(map: Zone, gates: Gate[], start: Point, goal: Gate | ZoneObject,
  targets: Set<string>, visit: (p: Point) => void, dt = 50): Point {
  const closest = (x: number, y: number) => besideChest(
    nearest(map.objects, gates, x, y, targets, o => !!o.buried,
      o => o.kind === 'npc' || o.kind === 'foe' ? { x: (o.at[0] + .5) * TILE, y: (o.at[1] + .5) * TILE } : undefined),
    map, x, y, targets, []);
  const selected = (x: number, y: number) => closest(x, y) === goal;
  const route = (spots: Point[]) => routeTo(map, ...start, spots);
  let path: Point[];
  if (goal.kind === 'gate') {
    const { tile, end } = approach(map, goal);
    path = route([tile]);
    if (path.length && goal.edge) path.push(end);
  } else {
    const spots = standTiles(goal).filter(p => !isBlocked(map, ...p));
    path = route(spots.filter(p => selected(...center(p))));
    if (!path.length) {
      path = route(spots.filter(p => stance(p, selected)));
      const end = path.at(-1);
      if (end) path.push(stance([cell(end[0]), cell(end[1])], selected)!);
      else path = route(spots);
    }
  }
  if (!path.length) throw Error('沒有路徑');
  if (!clear(map, start)) throw Error('起步腳框碰撞');
  let [x, y] = start, tick = 0;
  for (const [tx, ty] of path) {
    while (Math.hypot(tx - x, ty - y) > .01) {
      const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy);
      const k = Math.min(1, speed * dt / 1000 / d);
      const p = step(map, x, y, dx * k, dy * k);
      if (Math.hypot(tx - p.x, ty - p.y) >= d || !clear(map, [p.x, p.y])) throw Error('腳框卡在 [' + [x, y] + ']');
      x = p.x; y = p.y;
      visit([x, y]);
      tick += dt;
      if (tick >= 100) {
        if (selected(x, y)) return [x, y];
        tick = 0;
      }
    }
  }
  if (!selected(x, y)) throw Error('抵達後按鈕指向 ' + (closest(x, y)?.id ?? '空白'));
  return [x, y];
}

/** 到室內門格後，推搖桿往下也要能越過自動出門的門檻。 */
export function leave(map: Zone, gate: Gate, start: Point, dt: number, legacy = false) {
  let [x, y] = start;
  for (let n = 0; n < 1000 / dt; n++) {
    const aim = y + speed * dt / 1000;
    const p = cornerStep(map, x, y, 0, speed * dt / 1000);
    if (!clear(map, [p.x, p.y])) return false;
    x = p.x; y = p.y;
    if (legacy ? atGate(gate, x, y) && y > gate.y + 6 : leaving(gate, x, y, aim)) return true;
    if (aim > y) return false;
  }
  return false;
}
