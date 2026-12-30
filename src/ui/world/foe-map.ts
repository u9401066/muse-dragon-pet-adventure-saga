/** 小地圖上的失名者：把戰鬥用的大圖縮小、裁掉透明邊，進到那一區才處理 */
import { PER_METER } from '../../../assets/map/scale.ts';
import type Phaser from 'phaser';
import { FOES, gentleUrl } from '../battle-art.ts';
import { foes } from '../content.ts';
import { fixedCanvas } from '../../../assets/map/kingdom048/edge.ts';
import { steady } from '../../../assets/runtime/steady.ts';
import { urlOf } from '../bundle.ts';
import { dataUri, FOE_ART, loadImage } from './figures.ts';

export { PER_METER };
/** 圖名是哪一隻失名者、什麼樣子：straw-guard-restored。這種名字沒有登記成立牌，要用 mapBody 和 mapFigure 畫 */
export function foeOf(sprite: string) {
  const [, id, pose] = /^(.+)-(blank|restored)$/.exec(sprite) ?? [], foe = foes.find((f) => f.id === id);
  return foe && { foe, pose: pose as 'blank' | 'restored' };
}
const TALL = 200;
/** 高大的失名者需留足兩倍畫素與呼吸的 2%。其餘沿用原有的貼圖預算。 */
export function mapPixels(id: string): number {
  const body = id.replace(/^gentle-/, '');
  const meters = foes.find(f => f.id === body)?.height ?? 0;
  return Math.max(TALL, Math.ceil(meters * PER_METER * 2 * 1.02));
}
const gentleKeys = new Map<string, string>();
// 不同遊戲實例有各自的貼圖庫。舊存檔仍在下載的圖不可誤當成新實例已經載好。
const pending = new WeakMap<Phaser.Textures.TextureManager, Map<string, Promise<string | null>>>();

/** 縮圖已經在手邊就直接給圖名，進場第一格就能用，不必先擺替身 */
export function foeReady(textures: Pick<Phaser.Textures.TextureManager, 'exists'>, id: string, pose: 'blank' | 'restored'): string | null {
  const key = `map-${id}-${pose}`;
  return textures.exists(key) ? key : null;
}
/** 回傳可用的圖名；沒有正式圖或讀取失敗時為 null，沿用墨線圖 */
export function foeOnMap(textures: Phaser.Textures.TextureManager, id: string, pose: 'blank' | 'restored'): Promise<string | null> {
  // 安心版兩種狀態共用同一張縮圖，鍵名與一般版分開。
  const safe = id.startsWith('gentle-');
  const url = safe ? gentleUrl(id) : FOES[id]?.[pose];
  if (!url) return Promise.resolve(null);
  // 借同一張安心原畫的角色共用縮圖，各自的顯示高度仍依角色設定。
  const key = safe ? gentleKeys.get(url) ?? 'map-' + id : `map-${id}-${pose}`;
  if (safe) gentleKeys.set(url, key);
  if (textures.exists(key)) return Promise.resolve(key);
  let busy = pending.get(textures);
  if (!busy) pending.set(textures, busy = new Map());
  let job = busy.get(key);
  if (!job) {
    job = thumbnail(url, mapPixels(id)).then(canvas => {
      if (!textures.exists(key)) fixedCanvas(textures, key, canvas);
      return key;
    }).catch(() => null).finally(() => busy.delete(key));
    busy.set(key, job);
  }
  return job;
}

/** 讀不到正式圖時畫失名者用的墨線圖。每張一兩 MB，要用到才放進顯示卡 */
export const inkOf = (key: string): string | undefined => { const m = /^(.+)-(blank|restored)$/.exec(key); return m ? FOE_ART[m[1]!]?.[m[2] as 'blank' | 'restored'] : undefined; };
const keepers = new WeakMap<object, (key: string) => void>();
/** 搬進來的墨線圖跟著城鎮一起收，由 World 登記 */
export const keepInk = (textures: object, added: (key: string) => void): void => { keepers.set(textures, added); };
/** 備好一張墨線圖，回傳圖名；沒有畫過這一隻就是 null */
export async function inkOnMap(textures: Phaser.Textures.TextureManager, id: string, pose: 'blank' | 'restored'): Promise<string | null> {
  const key = `${id}-${pose}`, svg = inkOf(key);
  if (textures.exists(key)) return key;
  const img = svg ? await loadImage(dataUri(svg)).catch(() => null) : null;
  if (!img) return null;
  if (!textures.exists(key)) { textures.addImage(key, img); keepers.get(textures)?.(key); }
  return key;
}

/** 交給瀏覽器非同步解碼原畫，避免用小畫布找透明邊時才同步解整張戰鬥圖。
 * 封包圖與舊裝置沿用原本的讀法。若瀏覽器不支援此格式，共用同一份下載。 */
export async function thumbnail(url: string, height = TALL): Promise<HTMLCanvasElement> {
  if (typeof createImageBitmap !== 'function') return shrink(await loadImage(url), height);
  const src = await urlOf(url);
  if (/^(data|blob):/.test(src)) return shrink(await loadImage(src), height);
  const blob = await steady(src);
  const bitmap = await createImageBitmap(blob).catch(() => null);
  if (bitmap) {
    try { return shrink(bitmap, height); } finally { bitmap.close(); }
  }
  const local = URL.createObjectURL(blob);
  try { return shrink(await loadImage(local), height); } finally { URL.revokeObjectURL(local); }
}

function shrink(img: HTMLImageElement | ImageBitmap, height: number): HTMLCanvasElement {
  const k = 256 / img.height, w = Math.round(img.width * k), rough = paint(w, 256, (g) => g.drawImage(img, 0, 0, w, 256), true);
  const { data } = rough.getContext('2d')!.getImageData(0, 0, w, 256);
  let [x0, y0, x1, y1] = [w, 256, 0, 0];
  for (let i = 3; i < data.length; i += 4) if (data[i]! > 40) { const x = (i >> 2) % w, y = Math.floor((i >> 2) / w); x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  if (x1 <= x0 || y1 <= y0) return rough;
  const sw = x1 - x0, sh = y1 - y0, W = Math.round((sw / sh) * height);
  return paint(W, height, (g) => g.drawImage(img, x0 / k, y0 / k, sw / k, sh / k, 0, 0, W, height));
}
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, willReadFrequently = false): HTMLCanvasElement {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const g = el.getContext('2d', { willReadFrequently })!; g.imageSmoothingQuality = 'high'; draw(g);
  return el;
}
export const scaleOf = (meters: number, pixels = TALL): number => (meters * PER_METER) / pixels;
