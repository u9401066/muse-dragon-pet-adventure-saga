/** 腳下是什麼、哪裡要讓開。地形還會改，所以全部由呼叫端傳函式和清單進來，這裡不認得任何地名和座標 */
import type { Pt } from '../realm.ts';
import { TUNE } from './tune.ts';

export type { Pt };
/** 一塊地：走多快（0 是走不過去）、是不是水面、是不是路面 */
export interface Footing { pace: number; wet: boolean; road: boolean }
export interface Land {
  at(x: number, y: number): Footing;
  /** 棲地代號，要和每一種的 haunts 用同一套 */
  habitat(x: number, y: number): string;
  /** 這裡背風嗎；沒給就當作都背風 */
  lee?(x: number, y: number): boolean;
  /** 路的上方看得到遠山嗎：那一段不從上面來 */
  backdrop?(x: number, y: number): boolean;
}
/** 把王國的地面字元接進來：ground 用 realm.ground，pace 用 paceOf。每種字元只做一份，不會每格產生新物件 */
export function footing(ground: (x: number, y: number) => string, pace: (ground: string) => number): Land['at'] {
  const known = new Map<string, Footing>();
  return (x, y) => {
    const g = ground(x, y);
    let f = known.get(g);
    if (!f) known.set(g, (f = { pace: pace(g), wet: g === 'b' || g === '~', road: g === '=' }));
    return f;
  };
}

/** 要讓開的地方。前四種連追都不追進來；後三種只是不住在那裡 */
export type Shunned = keyof typeof TUNE.shun;
export interface Shun { at: Pt; kind: Shunned; /** 不照預設的半徑 */ r?: number }
const REFUGE: readonly Shunned[] = ['town', 'station', 'story', 'bridge'];

const CELL = 24;
const cellOf = (x: number, y: number): number => Math.floor(x / CELL) * 65536 + Math.floor(y / CELL);
/** 避讓的圓圈，照格子放好，查一次只看腳下那一格 */
export class Shuns {
  private cells = new Map<number, { x: number; y: number; r: number; refuge: boolean }[]>();
  constructor(list: readonly Shun[]) {
    for (const s of list) {
      const [x, y] = s.at, r = s.r ?? TUNE.shun[s.kind], wide = r + TUNE.nest.margin, item = { x, y, r, refuge: REFUGE.includes(s.kind) };
      for (let c = Math.floor((x - wide) / CELL); c <= Math.floor((x + wide) / CELL); c++) for (let d = Math.floor((y - wide) / CELL); d <= Math.floor((y + wide) / CELL); d++) {
        const k = c * 65536 + d, had = this.cells.get(k);
        if (had) had.push(item); else this.cells.set(k, [item]);
      }
    }
  }
  /** 在保護範圍裡：不追進來、不開打 */
  refuge(x: number, y: number): boolean {
    const here = this.cells.get(cellOf(x, y));
    if (here) for (const s of here) if (s.refuge && (s.x - x) ** 2 + (s.y - y) ** 2 <= s.r * s.r) return true;
    return false;
  }
  /** 不能住在這裡 */
  taken(x: number, y: number): boolean {
    const here = this.cells.get(cellOf(x, y));
    if (here) for (const s of here) if ((s.x - x) ** 2 + (s.y - y) ** 2 <= (s.r + TUNE.nest.margin) ** 2) return true;
    return false;
  }
}
