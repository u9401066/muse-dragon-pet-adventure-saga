import type { Pt } from '../realm.ts';
import { lakeLevel } from './valleys.ts';

export const islandPeak: Pt = [286, 1041];
/** 只預留水下古城的勘查點。水深、遺跡範圍和故事尚未定案。 */
export const submergedCitySite: Pt = [305, 1065];

const rise = 40;
const [cx, cy] = islandPeak;
// 由北向東繞一圈。相鄰兩點與島頂圍成一片坡面，東南有小灣，西南伸出岩岬。
const shore: readonly Pt[] = [
  [0, -1.56], [.42, -1.67], [.68, -1.47], [1.22, -1.48], [1.52, -1.04],
  [2.04, -.88], [2.25, -.56], [1.95, -.28], [2.06, .08], [1.73, .35],
  [1.32, .38], [1.13, .74], [.94, .85], [.83, 1.23], [.36, 1.42],
  [-.14, 1.22], [-.68, 1.39], [-1.07, 1.22], [-1.64, 1.51], [-1.98, 1.33],
  [-1.76, .86], [-2.19, .62], [-2.05, .28], [-2.25, -.08], [-1.88, -.59],
  [-1.34, -.66], [-1.07, -1.04], [-.52, -.98], [-.32, -1.36],
];
function ring(scale: number): readonly Pt[] {
  return shore.map(([x, y]): Pt => [cx + x * scale, cy + y * scale]);
}
export const lakeIsland = ring(1);

// 以島頂為原點，沿射線量到岸邊的比例。島頂為 0，岸線為 1，岸外只需判成大於 1。
function radius(x: number, y: number) {
  const u = x - cx, v = y - cy;
  if (Math.abs(u) > 3 || Math.abs(v) > 2) return Infinity;
  let [a, b] = shore.at(-1)!;
  for (const [c, d] of shore) {
    const left = a * v - b * u, right = u * d - v * c;
    if (left >= 0 && right >= 0) return (left + right) / (a * d - b * c);
    a = c; b = d;
  }
  return Infinity;
}

export function onIsland(x: number, y: number) {
  return radius(x, y) <= 1 + 1e-10;
}

/** 只算露出湖面的高度（公尺）。島頂較平，近岸較陡。 */
export function islandRise(x: number, y: number) {
  const r = radius(x, y);
  return r >= 1 ? 0 : rise * (1 - r * r);
}

// 全圖預設每三公里才取一點，島上的等高線直接由上式反推。
export const islandContours = [40, 50, 60].map(meters => ({
  meters, points: ring(Math.sqrt(1 - (meters - lakeLevel) / rise)),
}));
