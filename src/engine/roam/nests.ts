/** 住處：每天沿著路排好，野地一格一格抽。同一個種子永遠排在同一個地方 */
import type { Dice } from './dice.ts';
import type { Land, Pt, Shuns } from './land.ts';
import { TUNE } from './tune.ts';

export interface Road { id: string; pts: readonly Pt[] }
export interface Nest {
  key: string; home: Pt; habitat: string;
  /** 家在水面上 */ wet: boolean;
  /** 背風 */ lee: boolean;
  /** 同一條路上的前一個、後一個；野地的沒有 */ before: Nest | null; after: Nest | null;
}
const { abs, atan2, ceil, cos, floor, hypot, log, sin, sqrt } = Math;
const between = ([lo, hi]: readonly [number, number], roll: number) => lo + (hi - lo) * roll;

export class Nests {
  /** 排好的，照格子放 */
  private cells = new Map<string, Nest[]>();
  private wild = new Map<string, Nest | null>();
  private looks = 0;
  private work: Generator<void>;
  /** 整張圖的路都排完了 */
  done = false;
  readonly all: Nest[] = [];

  constructor(private land: Land, private shuns: Shuns, private dice: Dice, roads: readonly Road[]) { this.work = this.lay(roads); }

  /** 往下排一點。budget 是最多查幾次地面；載入畫面可以給 Infinity 一次排完 */
  advance(budget: number): void {
    this.looks = 0;
    while (!this.done && this.looks < budget) if (this.work.next().done) this.done = true;
  }
  /** reach 以內可能有的住處：每格都會叫，只看碰得到的那幾格 */
  around(x: number, y: number, reach: number, visit: (nest: Nest) => void): void {
    const { cell } = TUNE.wild;
    for (let i = floor((x - reach) / cell); i <= floor((x + reach) / cell); i++) for (let j = floor((y - reach) / cell); j <= floor((y + reach) / cell); j++) {
      const key = `${i},${j}`;
      this.cells.get(key)?.forEach(visit);
      // 路旁的先排完，野地的才知道要離誰遠一點；不然結果會跟孩子先走到哪裡有關
      if (!this.done) continue;
      let nest = this.wild.get(key);
      if (nest === undefined) this.wild.set(key, (nest = this.settle(i, j)));
      if (nest) visit(nest);
    }
  }

  private look(x: number, y: number) { this.looks++; return this.land.at(x, y); }
  private roomy(x: number, y: number): boolean {
    const { cell } = TUNE.wild, { gap } = TUNE.nest, reach = ceil(gap / cell), c = floor(x / cell), r = floor(y / cell);
    for (let i = c - reach; i <= c + reach; i++) for (let j = r - reach; j <= r + reach; j++) for (const n of this.cells.get(`${i},${j}`) ?? []) if (hypot(n.home[0] - x, n.home[1] - y) < gap) return false;
    return true;
  }
  /** 從家走得到路邊嗎：中間沒有牆、沒有換成水，也沒有別條路 */
  private open(home: Pt, road: Pt): boolean {
    const wet = this.look(...road).wet, d = hypot(home[0] - road[0], home[1] - road[1]), n = ceil(d / 0.5);
    for (let i = 0; i <= n; i++) {
      const f = this.look(home[0] + ((road[0] - home[0]) * i) / n, home[1] + ((road[1] - home[1]) * i) / n);
      if (f.wet !== wet || (!wet && !f.pace) || (i === 0 && f.road)) return false;
    }
    return true;
  }
  private nest(key: string, home: Pt, before: Nest | null): Nest {
    return { key, home, before, after: null, habitat: this.land.habitat(...home), wet: this.land.at(...home).wet, lee: this.land.lee?.(...home) ?? true };
  }
  private *lay(roads: readonly Road[]): Generator<void> {
    const { dice } = this, { nest: N, kid } = TUNE;
    for (const { id, pts } of roads) {
      let n = 0, last: Nest | null = null, walked = 0;
      const draw = () => N.rest + N.spread * sqrt(-2 * log(1 - dice(id, n, 'gap')));
      let need = draw() * dice(id, 'first');
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!, b = pts[i]!, d = hypot(b[0] - a[0], b[1] - a[1]), steps = ceil(d / N.sample), angle = atan2(b[1] - a[1], b[0] - a[0]);
        for (let s = 1; s <= steps; s++) {
          const at: Pt = [a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps], { pace } = this.look(...at);
          if (!pace) { yield; continue; }
          walked += d / steps / (kid * pace);
          if (walked >= need && !this.shuns.refuge(...at)) {
            const home = this.beside(id, n, at, angle);
            if (home) {
              const next = this.nest(`${id}:${n}`, home, last);
              if (last) last.after = next;
              last = next;
              this.all.push(last);
              const key = `${floor(home[0] / TUNE.wild.cell)},${floor(home[1] / TUNE.wild.cell)}`, had = this.cells.get(key);
              if (had) had.push(last); else this.cells.set(key, [last]);
              n++; walked = 0; need = draw();
            }
          }
          yield;
        }
      }
    }
  }
  /** 路旁找一個家：左右、遠近、偏一點，最多試 tries 次 */
  private beside(id: string, n: number, at: Pt, angle: number): Pt | null {
    const { dice } = this, { nest: N } = TUNE, high = this.land.backdrop?.(...at) ?? false;
    for (let k = 0; k < N.tries; k++) {
      const side = dice(id, n, k, 'side') < 0.5 ? 1 : -1, off = between(abs(cos(angle)) > 0.7 ? N.wide : N.close, dice(id, n, k, 'off')), turn = angle + (dice(id, n, k, 'lean') - 0.5) * 1.2;
      const home: Pt = [at[0] - sin(turn) * side * off, at[1] + cos(turn) * side * off];
      // 上方是遠山的路段，從上面來會像站在天上
      if (high && home[1] < at[1] - 1) continue;
      if (!this.shuns.taken(...home) && this.roomy(...home) && this.open(home, at)) return home;
    }
    return null;
  }
  /** 離開道路的野地：一格最多一個，只住陸上 */
  private settle(i: number, j: number): Nest | null {
    const { dice } = this, W = TUNE.wild, key = `wild:${i},${j}`, room = W.cell - W.inset * 2;
    if (dice(key, 'any') >= W.chance) return null;
    for (let k = 0; k < W.tries; k++) {
      const x = i * W.cell + W.inset + room * dice(key, k, 'x'), y = j * W.cell + W.inset + room * dice(key, k, 'y');
      if (this.shuns.taken(x, y) || !this.roomy(x, y)) continue;
      const free = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([a, b]) => { const f = this.land.at(x + a!, y + b!); return f.pace > 0 && !f.wet && !f.road; });
      if (free) return this.nest(key, [x, y], null);
    }
    return null;
  }
}
