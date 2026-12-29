import { TILE } from '../../../src/engine/map.ts';

type Point = [number, number];

/** 格心的按鈕被門搶走時，最後一步只在同一格內找位置。
 * 腳下碰撞盒半寬 11、半高 5.5，距格邊保留 12 和 8。 */
export function stance([c, r]: Point, selected: (x: number, y: number) => boolean): Point | undefined {
  const x = (c + .5) * TILE, y = (r + .5) * TILE;
  for (const dx of [0, -12, 12]) for (const dy of [0, 16, -16]) {
    if (selected(x + dx, y + dy)) return [x + dx, y + dy];
  }
}

/** 帶路只在選好目標時算一次。最近那格被屋簷擋住，才試第二條路。
 * 最多多走六格，沒有更好的站位就交給原本的淡出。 */
export function visibleApproach(spots: Point[], route: (goals: Point[]) => Point[], obscured: (x:number,y:number)=>boolean) {
  const path=route(spots),end=path.at(-1);
  if(!end || path.length===1 || !obscured(...end))return path;
  const open=spots.filter(([c,r])=>!obscured((c+.5)*TILE,(r+.5)*TILE));
  if(!open.length)return path;
  const other=route(open);
  return other.length && other.length<=path.length+6 ? other : path;
}
