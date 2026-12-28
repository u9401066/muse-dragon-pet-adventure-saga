import { Current, type Freshet, type PaintCurrent } from './current.ts';
import { stopped } from '../daylight/weather.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import { streams } from '../../../src/engine/landform/river.ts';
import { HALF, sample, SCALE, type Realm } from '../../../src/engine/realm.ts';

type Cell = { i: number; j: number; x: number; y: number; n: number; width: number };
type View = { x: number; y: number; right: number; bottom: number };
const STEP = 58;

/** 水光落點固定，只有亮度與位移跟著時間變化。保留鏡頭附近 32 × 32 格，
 * 同一格不反覆查河道、海岸和道路。超大視窗撞到同一欄位仍會重算。 */
export class Ripples {
  private flow = new Current();
  private moving = false;
  private cells: (Cell | undefined)[] = new Array(1024);
  private stops: Realm['stops'] | undefined;
  private world: Pick<Realm, 'ground' | 'stops'> | undefined;

  draw(realm: Realm | Pick<Realm, 'ground' | 'stops'>, view: View, t: number,
       paint: (x: number, y: number, w: number, wave: number) => void, current?: PaintCurrent, freshet?: Freshet) {
    const river = current && 'rivers' in realm ? realm : undefined;
    // 白蝕退去時，Realm 會重建可抵達的城鎮清單，岸邊的可見水面也要重算。
    if (this.world !== realm || this.stops !== realm.stops || this.moving !== !!river) {
      this.flow.clear();
      this.moving = !!river;
      this.cells.fill(undefined);
      this.world = realm;
      this.stops = realm.stops;
    }
    if (river && current) this.flow.draw(river,view,t,current,freshet);
    if (freshet?.still) return;
    const left = Math.floor(view.x / STEP);
    for (let j = Math.floor(view.y / STEP); j * STEP < view.bottom; j++) {
      for (let i = left; i * STEP < view.right; i++) {
        const slot = ((j & 31) << 5) | (i & 31);
        let point = this.cells[slot];
        if (!point || point.i !== i || point.j !== j) {
          const n = sample(i, j, 5), x = (i + n) * STEP, y = (j + sample(i, j, 6)) * STEP;
          // 避免剛進場或轉向時，提早計算還沒亮起來的格子。
          if (Math.sin(t * 1.3 + n * 40) < .1) continue;
          const u=x/SCALE, v=y/SCALE, c=realm.ground(u,v);
          let width = c === '~' || c === 'b' ? 7 + 11 * sample(i, j, 7) : 0;
          // 海、湖和支線水池保留原來的橫波。流動河段只畫順流的碎浪。
          if (width && river) {
            // 退潮最遠露出 61 像素，加上橫移、弧半徑與筆寬。只在落點入快取時查一次。
            if (river.fade(u,v)>0 || river.coast.near(u,v,(61+16+width)/SCALE)) width=0;
            else if (c==='~' && river.isLand(u,v) && !river.isLake(u,v)) {
              const hit=river.rivers.near(u,v,HALF.river);
              if ((hit && hit.line<streams.length) || inCreek(u,v)) width=0;
            }
          }
          this.cells[slot] = point = { i, j, x, y, n, width };
        }
        if (!point.width) continue;
        const wave = Math.sin(t * 1.3 + point.n * 40);
        if (wave < .1 || (freshet && stopped(freshet.clock, point.x / SCALE, point.y / SCALE))) continue;
        paint(point.x + (t * 7 + point.n * 30) % 14, point.y + point.width * .5, point.width, wave);
      }
    }
  }
}
