import { HALF, Lines, SCALE, type Pt, type Realm } from '../../../src/engine/realm.ts';
import { approaches } from '../../../src/engine/creeks.ts';
import { without } from '../../../src/engine/laid.ts';
import { curvedLines, storyBend, type StoryStep } from './bends.ts';

/** 只由開發巡檢傳入。觀察鋪土與路尾兩個階段，不接管遊戲的畫筆。 */
export interface RoadProbe {
  readRoad(g:CanvasRenderingContext2D, lanes:readonly (readonly [Path2D,number])[], path:Lines):void;
  beforeBed(g:CanvasRenderingContext2D, id:number, path:readonly StoryStep[], bed:Path2D):(()=>void) | undefined;
}

/** 只把畫面用的支路收到第一個切點。封路、碼頭和沒有接圖的小路原樣保留。 */
function trailInk(r:Realm):Lines {
  const lines=r.trails.lines.slice();
  for(const q of approaches(r)){
    const start=storyBend(r,q)[0];
    if(!start)continue;
    const join:Pt=[start.x/SCALE,start.y/SCALE];
    lines[q.id]=[...lines[q.id]!.slice(0,-1),join];
  }
  return new Lines(lines);
}

type Surface = { lane: Lines; path: Lines };
const surfaces = new WeakMap<Realm, Surface>();

/** 每個世界版本都另算一次。路面、草叢和砂礫沿同一條線取樣，行走與任務仍用原路網。 */
export function roadSurface(r: Realm): Surface {
  const cached = surfaces.get(r);
  if (cached) return cached;
  const visible = r.bare.some(s => s.length)
    ? new Lines(r.roads.lines.flatMap((l, n) => r.bare[n]?.length ? without(l, r.bare[n]) : [l]))
    : r.roads;
  const surface = {
    lane: curvedLines(visible, HALF.road),
    path: curvedLines(trailInk(r), HALF.trail),
  };
  surfaces.set(r, surface);
  return surface;
}
