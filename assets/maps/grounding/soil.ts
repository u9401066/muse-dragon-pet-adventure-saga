import { sample, SCALE, type Realm } from '../../../src/engine/realm.ts';
import type { Entrance } from '../station-fit/court.ts';
import type { Look } from '../../../src/ui/world/land-art.ts';

/** 同一個世界座標永遠取到同一個坡面。細節由左上方受光，不改行走高度。 */
export function contour(x: number, y: number) {
  const field = (span: number) => {
    const u = x / span, v = y * 1.65 / span;
    const a = Math.floor(u), b = Math.floor(v);
    const blend = (t: number) => t * t * (3 - 2 * t);
    const t = blend(u - a), s = blend(v - b);
    const row = (j: number) => sample(a, j, span) * (1 - t) + sample(a + 1, j, span) * t;
    return row(b) * (1 - s) + row(b + 1) * s;
  };
  return field(208) * 12 + field(78) * 5 + field(40) * 2.5;
}

/** 每個地塊只算一次，兩側留出插值用的重疊區。沿海先畫地再蓋水。 */
export function slopes(g: CanvasRenderingContext2D, canvas: HTMLCanvasElement, x: number, y: number, size: number) {
  const step = 16, n = size / step + 3;
  canvas.width = canvas.height = n;
  const brush = canvas.getContext('2d')!, image = brush.createImageData(n, n);
  const z = new Float32Array((n + 1) ** 2);
  for (let j = 0; j <= n; ++j) for (let i = 0; i <= n; ++i)
    z[j * (n + 1) + i] = contour(x + (i - 1) * step, y + (j - 1) * step);
  for (let j = 0; j < n; ++j) for (let i = 0; i < n; ++i) {
    const k = j * (n + 1) + i, h = z[k]!;
    const light = (z[k + 1]! + z[k + n + 1]! - 2 * h) * .42 + .05 * (h - 9.75);
    const p = (j * n + i) * 4;
    image.data[p] = light > 0 ? 255 : 39;
    image.data[p + 1] = light > 0 ? 239 : 32;
    image.data[p + 2] = light > 0 ? 180 : 27;
    image.data[p + 3] = Math.min(67, Math.abs(light) * 27);
  }
  brush.putImageData(image, 0, 0);
  g.save();
  g.imageSmoothingQuality = 'low';
  g.drawImage(canvas, x - step, y - step, n * step, n * step);
  g.restore();
}

type Wash = (x: number, y: number, a: number, b: number, color: string, alpha: number) => void;
type Stamp = (key: string, x: number, y: number, w: number, h: number, flip: boolean) => void;

/** 讓土堤收進屋腳，門前留寬，植物只長在乾岸與路外。 */
export function footing(entry: Entrance, realm: Realm, look: Look, wash: Wash, stamp: Stamp) {
  if (!entry.base) return;
  const { x, y, width } = entry.base;
  if (!realm.dryLand(x / SCALE, y / SCALE, .45)) return;
  const span = Math.min(460, width);
  const capital = entry.x === realm.k.center.at[0]*SCALE && entry.y === realm.k.center.at[1]*SCALE;
  if (capital) {
    // 山腳留一圈薄霧，石埕兩側留平整的攤位與旗座，避開規律散落的岩塊。
    wash(x,y-348,315,187,"#c7d4c5",.69);
    wash(x,y-263,309,130,"#596856",.74);
    for (const side of [-1,1]) {
      wash(x+side*119,y+10,76,29,"#98774f",.75);
      wash(x+side*115,y+14,60,23,"#bf9c6f",.52);
    }
    // 三條南向道路匯入石埕，車轍帶出的砂土蓋過草地尖角。
    for (const [dx,dy] of [[-55,117],[31,87],[-122,46],[121,46]] as const) {
      const u=entry.x+dx, v=entry.y+dy;
      wash(u,v,76,53,"#bf9666",.85);
      wash(u,v+14,53,47,"#c4a271",.62);
      for (let i=0;i<24;i++) {
        const r=sample(i,dx,7);
        wash(u+sample(i,dy,8)*98-49,v+sample(i,dy,9)*56-24,1+r*5,1+r*2,
          i%3 ? "#785834" : "#edd494",.49);
      }
    }
    // 北門正對日光，兩側城牆投影到石埕，門檻不壓上黑線。
    for (const side of [-1,1]) wash(x+side*146,y-5,149,32,'#382919',.6);
    wash(x, y+9, 58, 29, '#edc996', .66);
  } else {
    wash(x + 12, y - 4, span * .62, 41, '#382919', .55);
    wash(x, y - 2, span * .52, 15, '#281e18', .58);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const t = (k: number) => sample(Math.round(x) + i, Math.round(y) + side, k);
      const u = x + side * span * (.21 + .33 * t(1)), v = y - 6 + t(2) * 37;
      if (capital && Math.abs(u-x)<198) continue;
      if (Math.abs(u - entry.doorX) < 48 || !realm.dryLand(u / SCALE, v / SCALE, .56) || realm.verge(u / SCALE, v / SCALE, 2) < .5) continue;
      const w = 11 + 28 * t(3);
      wash(u, v, w * 1.35, w * .54, look.shade, .37);
      if (i % 3 === 0) wash(u - 4, v + 6, w, w * .25, look.light, .27);
      else stamp(look.low[Math.floor(t(4) * look.low.length)]!, u, v + 5, w, w * .76, side > 0);
    }
  }
}
