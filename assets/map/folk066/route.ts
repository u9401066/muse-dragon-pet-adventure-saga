import { step, TILE } from '../../../src/engine/map.ts';
import type { Zone } from '../../../src/content/schema.ts';

export type Stop = {x: number; y: number; bend?: boolean};

/** 三角巡路最後一段若切到障礙，回程走剛剛的轉角，經過不停留。
 * 只在放置人物時試走，每次不超過四分之一格，使用跟引擎一樣的腳框。 */
export function patrol(zone: Zone, foot: Stop, path?: readonly (readonly [number, number])[]): Stop[] {
  const stops = [foot, ...(path ?? []).map(([c,r]) => ({x:(c+.5)*TILE,y:(r+.5)*TILE}))];
  if (stops.length !== 3) return stops;
  const corner = stops[1]!, end = stops[2]!;
  if ((end.x !== corner.x && end.y !== corner.y) || (foot.x !== corner.x && foot.y !== corner.y)) return stops;
  const ex = foot.x-end.x, ey = foot.y-end.y;
  if (!ex || !ey) return stops;
  const n = Math.ceil(Math.hypot(ex,ey)/(TILE/4));
  for (let i=1; i<=n; i++) {
    const x = end.x + ex*i/n, y = end.y + ey*i/n;
    const q = step(zone,x-ex/n,y-ey/n,ex/n,ey/n);
    if (Math.abs(q.x-x) + Math.abs(q.y-y) > .001) return [...stops, {...corner, bend:true}];
  }
  return stops;
}
