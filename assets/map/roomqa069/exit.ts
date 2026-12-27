import { atGate, TILE, type Gate } from '../../../src/engine/map.ts';

/** 室內向下出門。維持原門檻，另接住跨不過門檻的最後一步。
 * 最下排的門在第 0.7 格；腳框下緣距腳心 5.5 像素。低幀率時
 * 一步可能比門檻到牆的 2.9 像素更大，step 會整步退回。 */
export function leaving(g: Gate, x: number, y: number, attemptedY: number) {
  if (g.to !== 'town' || !atGate(g, x, y)) return false;
  return y > g.y + 6 || (y > g.y && attemptedY + 5.5 >= g.y + .3 * TILE);
}
