import { routeTo, step, TILE } from '../../../src/engine/map.ts';
import type { Zone } from '../../../src/content/schema.ts';

export type Stop = {x: number; y: number; bend?: boolean};

/** 用跟鎮民一樣的腳框試走，每步不超過四分之一格。 */
function clear(zone: Zone, from: Stop, to: Stop) {
  const dx = to.x-from.x, dy = to.y-from.y;
  const n = Math.ceil(Math.hypot(dx,dy)/(TILE/4));
  for (let i=1; i<=n; i++) {
    const x = from.x + dx*i/n, y = from.y + dy*i/n;
    const q = step(zone,x-dx/n,y-dy/n,dx/n,dy/n);
    if (Math.abs(q.x-x) + Math.abs(q.y-y) > .001) return false;
  }
  return true;
}

/** 支線居民和任務物件可能占住去程或回程。只在放置人物、街景更新時找路。
 * 直走得過就保留斜線；需要繞路時只記轉角，經過轉角不停步。 */
export function patrol(zone: Zone, foot: Stop, path?: readonly (readonly [number, number])[]): Stop[] {
  const stops = [foot];
  if (!path?.length) return stops;
  const points = path.map(([c,r]) => ({x:(c+.5)*TILE,y:(r+.5)*TILE}));
  for (const to of [...points,foot]) {
    const from = stops[stops.length-1]!;
    if (!clear(zone,from,to)) {
      const way = routeTo(zone,from.x,from.y,[[Math.floor(to.x/TILE), Math.floor(to.y/TILE)]]);
      if (!way.length) continue; // 終點被佔用，暫時略過這一站。
      for (let i=1; i<way.length-1; i++) {
        const [px,py] = way[i-1]!, [nx,ny] = way[i+1]!;
        if (px === nx || py === ny) continue;
        const [x,y] = way[i]!;
        stops.push({x,y,bend:true});
      }
    }
    if (to !== foot) stops.push(to);
  }
  return stops;
}

/** 交任務後留在原位，從看得到的最近一段接回新路線。 */
export function resumePatrol(zone: Zone, here: Stop, stops: Stop[]) {
  let best = 0, distance = Infinity;
  for (const [i,s] of stops.entries()) {
    const d = Math.hypot(here.x-s.x,here.y-s.y);
    if (d < distance && clear(zone,here,s)) { best = i; distance = d; }
  }
  return best;
}
