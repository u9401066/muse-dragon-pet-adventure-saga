import { islandPeak, lakeIsland } from '../../engine/landform/island.ts';
import { SCALE, sample } from '../../engine/realm.ts';
import type { Art } from './land.ts';

const cx = islandPeak[0] * SCALE, cy = islandPeak[1] * SCALE;
const coast = lakeIsland.map(([x, y]) => [x * SCALE - cx, y * SCALE - cy] as const);

// 島頂為原點，單位為世界像素。依樹腳與岩腳從後往前畫，東南灣留出看得見的水面。
const scenery = [
  ['rock-b', 42, -56, 19], ['rock-a', 76, -37, 29], ['reed', 88, -30, 24],
  ['reed', -87, -19, 28], ['crag', -49, -9, 69], ['rain-tree', 57, -5, 83],
  ['camphor', -6, 2, 127], ['fern', 80, 6, 25], ['rock-b', 93, 8, 16],
  ['rock-b', -97, 4, 20], ['fern-tree', -69, 15, 72], ['crag', 18, 22, 59], ['fern', -41, 26, 27],
  ['rock-a', -80, 31, 20], ['lily', -54, 34, 23], ['fern', 38, 38, 27],
  ['reed', -2, 46, 32], ['rock-b', -18, 51, 23], ['lily', 20, 52, 21],
  ['reed', -69, 55, 29], ['fern', -48, 56, 23], ['rock-a', 19, 66, 18],
] as const;

/** 島上會畫進地磚的東西；裡面有的樹在別處是立牌，鋪這裡以前也要等到 */
export const islandArt: ReadonlySet<string> = new Set(scenery.map(([key]) => key));

/** 只在鋪地磚時畫。含樹冠、淺灘及磚邊留白，跨磚部分用同一組位置和筆觸。 */
export function paintIsland(g: CanvasRenderingContext2D, X: number, Y: number, tile: number, art: Art) {
  const reach = 160;
  if (cx + reach < X || cx - reach > X + tile || cy + reach < Y || cy - reach > Y + tile) return;
  g.save();
  g.translate(cx, cy);
  const path = new Path2D();
  coast.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y));
  path.closePath();

  // 水下岩棚、碎浪與露出水面的石壁。
  const stroke = (width: number, color: string) => {
    g.lineWidth = width; g.strokeStyle = color; g.stroke(path);
  };
  function wash(color: string) {
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    fill.addColorStop(0, color);
    fill.addColorStop(1, color.slice(0, 7) + '00');
    return (x: number, y: number, w: number, h: number) => {
      g.save(); g.translate(x, y); g.scale(w, h);
      g.fillStyle = fill; g.fillRect(-1, -1, 2, 2); g.restore();
    };
  }
  const shelf = wash('#9de8c88a'), shade = wash('#192c26cc');
  coast.forEach(([x, y], i) => {
    shelf(x, y, 33 + 16 * sample(i, 74, 8), 24 + 17 * sample(i, 74, 9));
    g.fillStyle = '#eafff6a6';
    g.fillRect(x * 1.13 - 6, y * 1.15, 5 + 13 * sample(i, 74, 10), 1);
  });
  stroke(11, '#d4f5df50');
  stroke(6, '#fffce987');
  stroke(3, '#34423c');
  g.fillStyle = '#514c38'; g.fill(path);
  g.translate(0, -6);
  const grass = art['ground-grass'];
  g.fillStyle = (grass?.naturalWidth && g.createPattern(grass, 'repeat')) || '#80904e';
  g.fill(path);
  const light = g.createLinearGradient(-55, -70, 20, 72);
  light.addColorStop(0, '#f5d87273'); light.addColorStop(1, '#183d2f99');
  g.fillStyle = light; g.fill(path);
  stroke(6, '#938256bb');
  stroke(2, '#c6b489aa');
  g.translate(0, 6);

  function stamp(key: string, x: number, y: number, h: number) {
    const img = art[key];
    if (!img?.naturalWidth || !img.naturalHeight) return;
    const w = h * img.naturalWidth / img.naturalHeight;
    shade(x + w * .09, y - h * .08, w * .6, h * .23);
    g.drawImage(img, x - w / 2, y - h, w, h);
  }
  // 依岸線段號撒石，留幾段芒草灘。
  coast.forEach(([x, y], i) => {
    const [a, b] = coast.at(i - 1)!;
    if (sample(i, 74, 1) < .24) return;
    stamp(i % 2 ? 'rock-a' : 'rock-b', x, y + 3, 10 + 11 * sample(i, 74, 2));
    stamp('rock-b', (a + x) / 2, (b + y) / 2 + 4, 6 + 8 * sample(i, 74, 3));
    for (let k = 0; k < 4; k++) {
      const size = 3 + 6 * sample(i, k, 4);
      stamp('rock-a', x + 30 * sample(i, k, 5) - 15, y + 19 * sample(i, k, 6) - 5, size);
    }
  });
  for (const [key, x, y, h] of scenery) stamp(key, x, y, h);
  g.restore();
}
