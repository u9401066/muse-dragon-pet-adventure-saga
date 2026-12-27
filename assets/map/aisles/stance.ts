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
