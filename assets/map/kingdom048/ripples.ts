import { sample, SCALE, type Realm } from '../../../src/engine/realm.ts';

type Cell = { i: number; j: number; x: number; y: number; n: number; width: number };
type View = { x: number; y: number; right: number; bottom: number };
const STEP = 58;

/** 水光落點固定，只有亮度與位移跟著時間變化。保留鏡頭附近 32 × 32 格，
 * 同一格不反覆查河道、海岸和道路。超大視窗撞到同一欄位仍會重算。 */
export class Ripples {
  private cells: (Cell | undefined)[] = new Array(1024);
  private stops: Realm['stops'] | undefined;
  private world: Pick<Realm, 'ground' | 'stops'> | undefined;

  draw(realm: Pick<Realm, 'ground' | 'stops'>, view: View, t: number,
       paint: (x: number, y: number, w: number, wave: number) => void) {
    // 白蝕退去時，Realm 會重建可抵達的城鎮清單，岸邊的可見水面也要重算。
    if (this.world !== realm || this.stops !== realm.stops) {
      this.cells.fill(undefined);
      this.world = realm;
      this.stops = realm.stops;
    }
    const left = Math.floor(view.x / STEP);
    for (let j = Math.floor(view.y / STEP); j * STEP < view.bottom; j++) {
      for (let i = left; i * STEP < view.right; i++) {
        const slot = ((j & 31) << 5) | (i & 31);
        let point = this.cells[slot];
        if (!point || point.i !== i || point.j !== j) {
          const n = sample(i, j, 5), x = (i + n) * STEP, y = (j + sample(i, j, 6)) * STEP;
          // 避免剛進場或轉向時，提早計算還沒亮起來的格子。
          if (Math.sin(t * 1.3 + n * 40) < .1) continue;
          const c = realm.ground(x / SCALE, y / SCALE);
          const width = c === '~' || c === 'b' ? 7 + 11 * sample(i, j, 7) : 0;
          this.cells[slot] = point = { i, j, x, y, n, width };
        }
        if (!point.width) continue;
        const wave = Math.sin(t * 1.3 + point.n * 40);
        if (wave < .1) continue;
        paint(point.x + (t * 7 + point.n * 30) % 14, point.y + point.width * .5, point.width, wave);
      }
    }
  }
}
