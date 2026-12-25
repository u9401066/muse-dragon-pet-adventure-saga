/** 使用目前已提交的地形格篩選位置。直線距離不代表新版步行時間。 */
import { terrainAt, paceAt } from '../../../src/engine/map.ts';
import kingdom from '../../../src/content/maps/kingdom.json';
import ground from '../../../src/content/maps/kingdom-terrain.json';
import stations from './stations.ts';
import proposals from './proposals.ts';

type Point = {name: string, at: number[]};
export const original: Point[] = [
  kingdom.center, kingdom.practice, ...kingdom.villages, ...kingdom.regions.flatMap(r => r.stops),
];
export const points = [...original, ...stations];
const dist = (a: Point, b: Point) => Math.hypot(a.at[0]! - b.at[0]!, a.at[1]! - b.at[1]!);
const keyOf = (p: Point) => p.at.map(n => Math.floor(n / ground.cell)).join(',');

/** 四方向連通。保守檢查角色可到，不跨阻擋格斜角。 */
function connected(start: Point) {
  const seen = new Set([keyOf(start)]);
  const queue = [start.at.map(n => Math.floor(n / ground.cell))];
  for (const p of queue) {
    for (const [dx, dy] of [[0,1],[0,-1],[1,0],[-1,0]] as const) {
      const x = p[0]! + dx, y = p[1]! + dy;
      if (seen.has(x + ',' + y) || !paceAt(ground, x * ground.cell, y * ground.cell)) continue;
      seen.add(x + ',' + y);
      queue.push([x, y]);
    }
  }
  return seen;
}

export function audit() {
  const connectedCells = connected(kingdom.center);
  const where = (p: Point) => ({
    name: p.name, at: p.at, terrain: terrainAt(ground, p.at[0]!, p.at[1]!),
    reachable: connectedCells.has(keyOf(p)),
  });
  const closest = (p: Point, options: Point[]) => {
    const candidates = options.filter(q => q !== p).sort((a,b) => dist(p,a) - dist(p,b));
    return {nearest: candidates[0]!.name, clearance: Number(dist(p,candidates[0]!).toFixed(1))};
  };
  return {
    existing: original.map(where),
    planned: stations.map(p => ({id: p.id, ...where(p), ...closest(p, points)})),
    proposed: proposals.map(p => {
      const [a,b] = p.between.map(name => points.find(q => q.name === name)!);
      return {id: p.id, ...where(p), ...closest(p, [...points, ...proposals]),
        between: p.between, gap: Math.round(dist(a!, b!)), split: [Math.round(dist(a!, p)), Math.round(dist(b!, p))]};
    }),
  };
}
if (import.meta.main) console.log(JSON.stringify(audit(), null, 2));
