import { roadY } from '../expedition/route.ts';
import { drawWayside } from './draw.ts';
import { pictures } from './pictures.ts';

// 只供 24000 單位長路試裝。調查點在可走的路肩內，圖像立在路肩之外。
export const spots: readonly (readonly [id: string, x: number, side: number][])[] = [
  [['amber-spring', 2630, -1], ['snow-marker', 21450, -1]],
  [['winter-wings', 2240, -1], ['bamboo-frog', 19300, 1]],
  [['rain-gauge', 4740, -1], ['honey-wagon', 19240, 1]],
  [['gravel-refuge', 2260, -1], ['estuary-sketch', 21470, -1]],
  [['white-claw', 2235, 1], ['turtle-lookout', 19060, 1]],
];

export const extras = (r: number) => (spots[r] ?? []).map(([id]) => [id, pictures[id]!] as const);

export function scenery(g: CanvasRenderingContext2D, art: Record<string, HTMLImageElement>, r: number, left: number, width: number) {
  for (const [id, x, side] of spots[r] ?? []) {
    if (x < left - 70 || x > left + width + 70) continue;
    drawWayside(g, id, art[id], x, roadY(r, x) + (side < 0 ? -59 : 119));
  }
}
