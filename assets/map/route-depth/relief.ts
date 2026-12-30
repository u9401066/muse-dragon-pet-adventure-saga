import { routeWeight } from '../../maps/route-land/route.ts';
import { habitatElevation } from '../../../src/engine/landform/ecology.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import { SCALE, type Realm } from '../../../src/engine/realm.ts';

// 示範路段保留原投影，其餘地區依兩公里內的地勢高差增加起伏。
// 以分段格點快取，避免在每幀處理完整高程模型。
export function reliefWeight(r:Realm,x:number,y:number){
  const u=x/SCALE, v=y/SCALE;
  const dx=habitatElevation(u+4,v)-habitatElevation(u-4,v);
  const dy=habitatElevation(u,v+4)-habitatElevation(u,v-4);
  return Math.max(routeWeight(r,x,y), Math.min(1,(Math.hypot(dx,dy)-40)/130));
}
const step = 64;
const smooth = (x: number) => x * x * (3 - 2 * x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** 只改投影。相鄰圖塊在東西兩側共用高度，南北兩邊平順回到原高。
 * 道路與人物共用分段直線，最大落差小於半格，橋、碼頭、城門前留平地。 */
export class Relief {
  private shade?: HTMLCanvasElement;
  private samples = new Map<number, number>();
  constructor(private realm: Realm, private tile: number, private weight: (r: Realm, x: number, y: number) => number, private density = 1) {}

  private height(x: number, y: number) {
    if (y % this.tile === 0) return 0;
    const key = x + y * 131072;
    const old = this.samples.get(key);
    if (old !== undefined) return old;
    const r = this.realm, a = x / SCALE, b = y / SCALE;
    let factor = this.weight(r, x, y);
    // 水岸、聚落和地標的腳底必須和互動點齊平。
    if (factor && (!r.dryLand(a, b, 2) || inCreek(a,b,1.8) ||
        r.stops.some(s => Math.abs(a - s.at[0]) < 10 && Math.abs(b - s.at[1]) < 8) ||
        r.stations.some(s => Math.abs(a - s.at[0]) < 7 && Math.abs(b - s.at[1]) < 6) ||
        r.spots.some(s => Math.abs(a - s.at[0]) < 4 && Math.abs(b - s.at[1]) < 4))) factor = 0;
    const ridge = Math.sin(y * Math.PI / this.tile) ** 2;
    // 車道保留原有起伏。兩旁的坡頂與排水淺溝隨地勢交替，草木共用地面高度。
    const verge = factor ? r.verge(a, b, 6) : 0;
    const bank = verge > 0 && verge < 6
      ? Math.sin(verge * Math.PI / 6) ** 2 * (1 + 5 * Math.sin(x / 112 - y / 171)) : 0;
    const rise = factor ? habitatElevation(a,b) - .25 * (habitatElevation(a-4,b) + habitatElevation(a+4,b)
      + habitatElevation(a,b-4) + habitatElevation(a,b+4)) : 0;
    const h = factor * ridge * Math.max(0,Math.min(21, 12 + 5 * Math.tanh(rise/50) + 3 * Math.cos(x / 101 - y / 198) + bank));
    if (this.samples.size >= 4096) this.samples.clear();
    this.samples.set(key, h);
    return h;
  }
  private row(x: number, y: number) {
    const left = Math.floor(x / step) * step;
    return mix(this.height(left, y), this.height(left + step, y), smooth((x - left) / step));
  }
  lift = (x: number, y: number) => {
    const top = Math.floor(y / step) * step;
    return mix(this.row(x, top), this.row(x, top + step), (y - top) / step);
  };

  /** 建立圖塊時按高度一次製版。合併投影相同的直條，無起伏時沿用原底圖。 */
  project(source: HTMLCanvasElement, i: number, j: number) {
    // 高程仍用世界座標查詢。直條兩端在同一張像素格上取整，避免相鄰列留下縫隙。
    const size = this.tile, scale = this.density, pad = (source.width - size * scale) / 2;
    const rows = step * scale;
    const x = i * size, y = j * size;
    // 路彎有時只擦過圖塊邊緣，中心和四角都在範圍外。
    let flat = true;
    for (let v = step; flat && v < size; v += step)
      for (let u = 0; u <= size; u += step) if (this.height(x + u, y + v)) { flat = false; break; }
    if (flat) return source;
    let g: CanvasRenderingContext2D | undefined;
    for (let v = 0; v < size; v += step) {
      let start = 0, top = 0, bottom = 0;
      for (let u = 0; u <= size; u += 4) {
        const a = Math.round(this.row(x + u + 2, y + v) * scale), b = Math.round(this.row(x + u + 2, y + v + step) * scale);
        if (!u || a !== top || b !== bottom || u === size) {
          if ((top || bottom) && u > start) {
            if (!g) {
              const el = document.createElement('canvas');
              el.width = source.width; el.height = source.height;
              g = el.getContext('2d', { alpha: false })!;
              g.drawImage(source, 0, 0);
            }
            const left = start ? start * scale + pad : 0, width = (u === size ? source.width : u * scale + pad) - left;
            const row = v * scale + pad;
            g.drawImage(source, left, row, width, rows, left, row - top, width, rows + top - bottom);
          }
          start = u; top = a; bottom = b;
        }
      }
    }
    if (!g) return source;
    // 一塊地只算九乘九的坡度。相鄰圖塊共用邊緣的取樣點，向光坡留暖色，背坡帶冷色。
    const count = size / step + 1;
    if (!this.shade) {
      this.shade = document.createElement('canvas');
      this.shade.width = this.shade.height = count;
    }
    const ink = this.shade.getContext('2d')!;
    ink.clearRect(0, 0, count, count);
    for (let j = 1; j < count - 1; j++) for (let i = 0; i < count; i++) {
      const a = x + i * step, b = y + j * step;
      if (!this.height(a, b)) continue;
      const slope = this.height(a, b + step) - this.height(a, b - step)
        + .36 * (this.height(a + step, b) - this.height(a - step, b));
      ink.fillStyle = slope > 0 ? '#ffe3a6' : '#342331';
      ink.globalAlpha = Math.min(.16, Math.abs(slope) * .009);
      ink.fillRect(i, j, 1, 1);
    }
    g.drawImage(this.shade, pad - rows/2, pad - rows/2, count * rows, count * rows);
    return g.canvas;
  }
}
