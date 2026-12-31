import { HALF, SCALE, sample, type Lines } from '../../engine/realm.ts';
import { pebbleMargin } from '../../../assets/map/road051/tread.ts';

const step = 11, pad = 8, block = 5;
const reach = .3 + Math.SQRT2 * block * step / (2 * SCALE);

/** 先用外接圓排除整組離路太遠的格子。邊界也以完整五格計，涵蓋所有隨機偏移。
 * 仍然逐列、由左而右撒砂礫，確保疊色順序和鄰磚接縫與全掃一致。 */
export function pebbleGrid(lane: Lines, path: Lines, X: number, Y: number, tile: number,
  draw: (x: number, y: number, t: (n: number) => number, margin: number) => void) {
  const left = Math.floor((X-pad)/step), right = Math.floor((X+tile+pad)/step);
  const top = Math.floor((Y-pad)/step), bottom = Math.floor((Y+tile+pad)/step);
  const starts: number[] = [];
  for (let row = top; row <= bottom; row += block) {
    starts.length = 0;
    const v = (row + block/2)*step/SCALE;
    for (let col = left; col <= right; col += block) {
      const u = (col + block/2)*step/SCALE;
      if (lane.near(u,v,HALF.road + reach) || path.near(u,v,HALF.trail + reach)) starts.push(col);
    }
    for (let j = row; j < row + block && j <= bottom; j++) for (const col of starts) {
      for (let i = col; i < col + block && i <= right; i++) {
        const t = (n: number) => sample(i, j, step * 77 + n);
        const x = (i + t(1)) * step, y = (j + t(2)) * step;
        const margin = pebbleMargin(lane,path,x,y);
        if (margin <= .18) draw(x,y,t,margin);
      }
    }
  }
}
