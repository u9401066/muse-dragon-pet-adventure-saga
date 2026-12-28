/** 積雪的樹石和花草：沒有另外的圖，直接在原畫上撒雪。照得到光的葉面和樹冠上緣變白，葉縫、樹幹和岩壁的影子留著，筆觸還是原來的筆觸。 */
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { towns } from '../millstone/scenery.ts';

type Picture = HTMLImageElement | HTMLCanvasElement;
/** all 整張撒；plot 是貼在地上的草皮和菜圃，只撒在草和苔上；foot 是房子，只撒屋腳的蕨和苔 */
type How = 'all' | 'plot' | 'foot';
const done = new WeakMap<Picture, HTMLCanvasElement>();
/** 原畫裡已經有雪的 */
const WHITE = new Set(['fir-snow', 'snow-rock', 'camphor']);
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** 這座城的哪些圖要撒雪：樹和岩石。草叢太小，撒了只剩一團白 */
function sorts(town: string): string[] {
  const art = towns[town];
  return art ? [...new Set<string | undefined>([...art.trees, ...art.ledges ?? [], art.rock, 'marble', 'tea', 'fern'])].filter((id): id is string => !!id && !WHITE.has(id)) : [];
}
export const frosty = (town: string, key: string): boolean => sorts(town).includes(key);

/** 進城以前先撒好，一張一張來。慢的手機一張要四十毫秒，擠在一起會停住一下。houses 是城裡的房子用哪些圖 */
export function* powder(zone: Zone, textures: Phaser.Textures.TextureManager, houses: Iterable<string>): Generator<void> {
  if (zone.ground !== 'snow') return;
  for (const [keys, how] of [[sorts(zone.id).map((id) => 'town-' + id), 'all'], [new Set(houses), 'foot']] as const) for (const key of keys) if (textures.exists(key)) { frosted(textures.get(key).getSourceImage() as HTMLImageElement, how); yield; }
}

export function frosted(img: Picture, how: How = 'all'): HTMLCanvasElement {
  const old = done.get(img); if (old) return old;
  const { width: w, height: h } = img, el = document.createElement('canvas'), blur = document.createElement('canvas');
  el.width = w; el.height = h; blur.width = Math.ceil(w / 11); blur.height = Math.ceil(h / 11);
  const g = el.getContext('2d', { willReadFrequently: true })!, soft = blur.getContext('2d')!;
  // 先縮小再放大，得到附近的平均明暗。比附近亮的是葉面，暗的是葉縫
  soft.imageSmoothingQuality = 'high'; soft.drawImage(img, 0, 0, blur.width, blur.height);
  g.drawImage(blur, 0, 0, w, h);
  const mean = g.getImageData(0, 0, w, h).data;
  g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
  const all = g.getImageData(0, 0, w, h), px = all.data, clear = new Uint8Array(w * h);
  for (let i = 0; i < clear.length; i++) clear[i] = 255 - px[i * 4 + 3]!;
  for (let y = 0, i = 0; y < h; y++) {
    const v = y / h, low = how === 'foot' ? clamp((v - .62) * 6) : how === 'plot' || v < .5 ? 1 : 1 - (v - .5) * 1.5;
    if (!low) { i += w; continue; }
    for (let x = 0; x < w; x++, i++) {
      const k = i * 4, a = px[k + 3]!;
      if (!a) continue;
      const r = px[k]!, q = px[k + 1]!, b = px[k + 2]!, lum = (r * .3 + q * .59 + b * .11) / 255, near = (mean[k]! * .3 + mean[k + 1]! * .59 + mean[k + 2]! * .11) / 255, big = Math.max(r, q, b, 1);
      let snow: number;
      if (how === 'all') {
        const top = y < 7 ? 1 : Math.max(0, clear[i - 7 * w]! + a - 255) / 255, gray = (big - Math.min(r, q, b)) / big;
        // 樹頂粉紅的花也蓋住，下雪天不開花
        snow = clamp(((lum - near) * 3.2 + (near - .2) * 1.5 + .12) * Math.min(1, .38 + Math.max(0, gray - .12) * 4) + top * .5 + (v < .55 ? clamp((r - q) / big * 4 - .8) * .8 : 0)) * low * .92;
      } else {
        const green = clamp((q - r * .9) / big * 9) * clamp((q - b) / big * 4 - (how === 'plot' ? .4 : .85));
        snow = green * clamp((lum - near) * 3 + (how === 'plot' ? 1.05 : .62)) * low;
      }
      const white = Math.min(1.02, .74 + .55 * lum);
      px[k] = r + (Math.min(255, 236 * white) - r) * snow; px[k + 1] = q + (Math.min(255, 242 * white) - q) * snow; px[k + 2] = b + (Math.min(255, 250 * white) - b) * snow;
    }
  }
  g.putImageData(all, 0, 0);
  done.set(img, el);
  return el;
}
