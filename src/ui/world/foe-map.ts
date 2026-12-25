/** 小地圖上的失名者：把戰鬥用的大圖縮小、裁掉透明邊，進到那一區才處理 */
import { PER_METER } from '../../../assets/map/scale.ts';
import type Phaser from 'phaser';
import { FOES } from '../battle-art.ts';
import { loadImage } from './figures.ts';

export { PER_METER };
const TALL = 200;
const busy = new Map<string, Promise<string | null>>();

/** 回傳可用的圖名；沒有正式圖或讀取失敗時為 null，沿用墨線圖 */
export function foeOnMap(textures: Phaser.Textures.TextureManager, id: string, pose: 'blank' | 'restored'): Promise<string | null> {
  const key = `map-${id}-${pose}`, url = FOES[id]?.[pose];
  if (textures.exists(key)) return Promise.resolve(key);
  if (!url) return Promise.resolve(null);
  let job = busy.get(key);
  if (!job) busy.set(key, (job = loadImage(url).then((img) => { textures.addCanvas(key, shrink(img)); return key; }, () => null).finally(() => busy.delete(key))));
  return job;
}

function shrink(img: HTMLImageElement): HTMLCanvasElement {
  const k = 256 / img.height, w = Math.round(img.width * k), rough = paint(w, 256, (g) => g.drawImage(img, 0, 0, w, 256));
  const { data } = rough.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, 256);
  let [x0, y0, x1, y1] = [w, 256, 0, 0];
  for (let i = 3; i < data.length; i += 4) if (data[i]! > 40) { const x = (i >> 2) % w, y = Math.floor((i >> 2) / w); x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  if (x1 <= x0 || y1 <= y0) return rough;
  const sw = x1 - x0, sh = y1 - y0, W = Math.round((sw / sh) * TALL);
  return paint(W, TALL, (g) => g.drawImage(img, x0 / k, y0 / k, sw / k, sh / k, 0, 0, W, TALL));
}
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const g = el.getContext('2d')!; g.imageSmoothingQuality = 'high'; draw(g);
  return el;
}
export const scaleOf = (meters: number): number => (meters * PER_METER) / TALL;
