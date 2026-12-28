import { sample } from '../../../src/engine/realm.ts';
import { paving, tile } from './mesh.ts';
import { edge, route } from './route.ts';
import type { Images, Surface } from './surface.ts';

// 沿用三維版世界座標，僅略去地勢。地塊的北南方向先縮短，少占約三分之一記憶體。
const height = tile * 2 / 3, step = 8, n = tile / step + 2;
function layer(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  return el.getContext('2d')!;
}
function fade(d: number, a: number, b: number) {
  const t = Math.min(1, Math.max(0, (d - a) / (b - a)));
  return 1 - t * t * (3 - 2 * t);
}

export function flat(canvas: HTMLCanvasElement, images: Images): Surface {
  const screen = canvas.getContext('2d', { alpha: false })!;
  const cache = new Map<string, HTMLCanvasElement>();
  const mask = layer(n, n), brush = layer(tile, height);
  const soil = mask.createImageData(n, n), stone = mask.createImageData(n, n), shade = mask.createImageData(n, n);
  const pattern = (key: string, density: number) => {
    const image = images[key]!, result = brush.createPattern(image, 'repeat')!;
    result.setTransform(new DOMMatrix().scale(256 / (density * image.width), 256 / (density * image.height)));
    return result;
  };
  const grass = pattern('grass', .69), dirt = pattern('soil', .91), cobble = pattern('stone', 1.84);

  function bake(left: number, top: number) {
    const g = layer(tile, height);
    function paint(c: CanvasRenderingContext2D, fill: CanvasPattern) {
      c.save();
      c.scale(1, height / tile);
      c.translate(-left, -top);
      c.fillStyle = fill;
      c.fillRect(left, top, tile, tile);
      c.restore();
    }
    // 兩側多取半格，避免相鄰地塊在路肩、車轍接縫處跳色。
    let road = false, apron = false;
    for (let j = 0; j < n; ++j) for (let i = 0; i < n; ++i) {
      const x = left + (i - .5) * step, y = top + (j - .5) * step, k = (j * n + i) * 4 + 3;
      const distance = edge(x, y), rough = 8 * (sample(x, y, 17) - .5);
      const wear = fade(distance + rough, 29, 49), plaza = fade(paving(x, y) + rough, -8, 9);
      if (wear) road = true;
      if (plaza) apron = true;
      soil.data[k] = wear * 255;
      stone.data[k] = plaza * 255;
      const bank = fade(Math.abs(distance + rough - 41), 0, 15);
      const rut = fade(Math.abs(distance - 17), 1, 8);
      shade.data[k] = 11 + (1 - plaza) * (bank * 51 + rut * 34 + 7 * Math.sin(x / 85 + y / 51));
    }
    const spread = (c: CanvasRenderingContext2D, pixels: ImageData) => {
      mask.putImageData(pixels, 0, 0);
      c.drawImage(mask.canvas, -step, -step * height / tile, n * step, n * step * height / tile);
    };
    function coat(fill: CanvasPattern, pixels: ImageData) {
      brush.globalCompositeOperation = 'copy';
      spread(brush, pixels);
      brush.globalCompositeOperation = 'source-in';
      paint(brush, fill);
      g.drawImage(brush.canvas, 0, 0);
    }
    paint(g, grass);
    if (road) coat(dirt, soil);
    if (apron) coat(cobble, stone);
    spread(g, shade);
    return g.canvas;
  }

  return {
    mode: 'Canvas',
    draw({ x, y, sine, zoom, w, h }) {
      const sx = canvas.width / w * zoom, sy = canvas.height / h * zoom * sine;
      const halfX = canvas.width / (2 * sx), halfY = canvas.height / (2 * sy);
      const seen = new Set<string>();
      // 共用取整後的邊界，非整數縮放也不會漏出細縫。
      const px = (i: number) => Math.round(canvas.width / 2 + (i * tile - x) * sx);
      const py = (j: number) => Math.round(canvas.height / 2 + (j * tile - y) * sy);
      for (let j = Math.floor((y - halfY) / tile); j <= Math.floor((y + halfY) / tile); ++j) {
        for (let i = Math.floor((x - halfX) / tile); i <= Math.floor((x + halfX) / tile); ++i) {
          const key = route.expansion + ':' + i + ',' + j;
          seen.add(key);
          let image = cache.get(key);
          if (!image) { image = bake(i * tile, j * tile); cache.set(key, image); }
          screen.drawImage(image, px(i), py(j), px(i + 1) - px(i), py(j + 1) - py(j));
        }
      }
      for (const [key, image] of cache) if (!seen.has(key)) { image.width = 0; cache.delete(key); }
      return { draws: seen.size, triangles: 0 };
    },
    dispose() {
      for (const image of cache.values()) image.width = 0;
      cache.clear();
      brush.canvas.width = mask.canvas.width = 0;
    },
  };
}
