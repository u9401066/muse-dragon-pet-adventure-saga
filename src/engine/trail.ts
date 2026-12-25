/** 跟著線索走：腳印與聲音（純函式，不碰畫面；寫法見 docs/story-format.md） */
import type { Trail } from '../content/schema.ts';
import { TILE } from './map.ts';

export interface Print { x: number; y: number; /** 前進的方向（弧度） */ turn: number; /** 左腳 -1、右腳 1 */ foot: -1 | 1 }

/** 沿著折線每隔一段留下一個腳印，左右交替 */
export function printsAlong(way: readonly (readonly [number, number])[], gap = 30): Print[] {
  const out: Print[] = [], at = (p: readonly [number, number]) => [(p[0] + 0.5) * TILE, (p[1] + 0.5) * TILE] as const;
  let left = 0, foot: -1 | 1 = -1;
  for (let i = 1; i < way.length; i++) {
    const [ax, ay] = at(way[i - 1]!), [bx, by] = at(way[i]!), len = Math.hypot(bx - ax, by - ay), turn = Math.atan2(by - ay, bx - ax);
    let d = left;
    for (; d <= len; d += gap) {
      const k = len ? d / len : 0;
      out.push({ x: ax + (bx - ax) * k - Math.sin(turn) * foot * 6, y: ay + (by - ay) * k + Math.cos(turn) * foot * 6, turn, foot });
      foot = foot === 1 ? -1 : 1;
    }
    left = d - len;
  }
  return out;
}

/** 看得多清楚：腳邊最清楚，三格半以外看不見。sight 為裝備的眼力加成 */
export function clarity(distance: number, sight = 0): number {
  const near = TILE * 1.2, far = TILE * 3.5 * (1 + sight);
  return Math.max(0, Math.min(1, (far - distance) / (far - near)));
}
/** 聽得多大聲：整張小地圖都聽得到一點，越近越清楚 */
export const loudness = (distance: number): number => Math.max(0.12, 1 - distance / (TILE * 14)) ** 1.6;

/** 走到這條線索的盡頭了 */
export const atEnd = (t: Pick<Trail, 'way'>, x: number, y: number): boolean => { const [c, r] = t.way.at(-1)!; return Math.hypot(x - (c + 0.5) * TILE, y - (r + 0.5) * TILE) < TILE * 1.1; };
