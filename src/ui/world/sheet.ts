/** 立牌的圖在背景解開再搬進顯示卡。以前只等圖下載完，搬的那一刻才在主執行緒解，進鎮會卡好幾秒。
 * 點陣圖（ImageBitmap）不理會 WebGL 的上下翻轉與預乘設定，所以解的時候就先翻好；開場拿一張小圖兩種載法比對，
 * 有一點不同就整場沿用原本的載法。網址加 ?decode=old 也會退回去，方便對照。 */
import type Phaser from 'phaser';
import { thin } from '../../../assets/map/route-depth/thin.ts';
import { crop } from '../../../assets/map/town048/stream.ts';
import { steady } from '../../../assets/runtime/steady.ts';
import { urlOf } from '../bundle.ts';
import { loadImage } from './figures.ts';

const FLIPPED: ImageBitmapOptions = { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' };
let sure: Promise<boolean> = Promise.resolve(false);
/** 解好、還沒搬進顯示卡的點陣圖。跟著原圖一起回收 */
const waiting = new WeakMap<HTMLImageElement, ImageBitmap>();

/** 讀完同一包再換下一包，小快取才不會反覆擠掉還要讀的圖。
 * 只改進佇列的順序。普通網址與單檔版都照舊，組內也保留第一張出現的順序。 */
export function townOrder(items: string[], source: (item: string) => string): string[] {
  if (!items.some(item => source(item).startsWith('pack:'))) return items;
  const batches = new Map<string, string[]>();
  for (const item of items) {
    const url = source(item);
    const key = url.startsWith('pack:') ? url.slice(0, url.indexOf('/')) : url;
    const group = batches.get(key);
    if (group) group.push(item);
    else batches.set(key, [item]);
  }
  return [...batches.values()].flat();
}

function townLimit(): number {
  const memory = typeof navigator === 'undefined' ? undefined : (navigator as { deviceMemory?: number }).deviceMemory;
  return ((memory ?? 0) > 4 ? 8 : 4) * 1024 * 1024;
}

/** 開場先抓長明城，進城時就把檔案交出去。只留壓縮檔，不在動畫中途解圖。
 * 手機沒有回報容量時也用小額度。放不下的圖照常交給瀏覽器快取。 */
export class TownFiles {
  private readonly held = new Map<string, Blob>();
  private readonly loading = new Map<string, { job: Promise<Blob>; keep: boolean }>();
  private bytes = 0;
  constructor(private readonly limit = townLimit()) {}

  /** 先抓到的大屋頂不該擠掉後面的幾十張小圖。額度滿了才找最大的一張換掉。 */
  private store(src: string, blob: Blob): void {
    if (blob.size > this.limit) return;
    if (this.bytes + blob.size > this.limit) {
      let largest: string | undefined, size = blob.size;
      for (const [url, file] of this.held) {
        if (file.size > size) { largest = url; size = file.size; }
      }
      if (!largest) return;
      this.held.delete(largest);
      this.bytes -= size;
    }
    this.held.set(src, blob);
    this.bytes += blob.size;
  }

  private read(src: string, keep: boolean): Promise<Blob> {
    const file = this.held.get(src);
    if (file) {
      if (!keep) { this.held.delete(src); this.bytes -= file.size; }
      return Promise.resolve(file);
    }
    const active = this.loading.get(src);
    if (active) {
      if (!keep) active.keep = false;
      return active.job;
    }
    const entry = { job: steady(src, keep ? { priority: 'low' } : undefined), keep };
    this.loading.set(src, entry);
    entry.job = entry.job.then((blob) => {
      if (entry.keep) this.store(src, blob);
      return blob;
    }).finally(() => this.loading.delete(src));
    return entry.job;
  }

  async keep(url: string): Promise<void> {
    // 圖包由 MediaCache 持有，單檔版已內嵌，都不用再複製。
    if (url.startsWith('pack:')) await urlOf(url);
    else if (!/^(data|blob):/.test(url)) await this.read(url, true);
  }
  has(src: string): boolean { return this.held.has(src) || this.loading.has(src); }
  take(src: string): Promise<Blob> { return this.read(src, false); }
  clear(): void {
    this.held.clear();
    this.bytes = 0;
    // 不打斷還有人在等的下載，過時的圖晚到也不留下。
    for (const entry of this.loading.values()) entry.keep = false;
  }
}

/** 兩種搬法各搬一次，讀回來逐點比。測試圖四個角顏色不同，也有半透明 */
async function probe(renderer: Phaser.Renderer.WebGL.WebGLRenderer): Promise<boolean> {
  const { gl } = renderer, el = document.createElement('canvas'); el.width = el.height = 4;
  const g = el.getContext('2d')!;
  for (const [i, c] of ['#ff0000', '#00ff0080', '#0000ff40', '#ffffff', '#ffc06080', '#204060'].entries()) { g.fillStyle = c; g.fillRect((i % 2) * 2, [0, 1, 3][i >> 1]!, 2, 1); }
  const blob = await new Promise<Blob | null>((ok) => el.toBlob(ok, 'image/png'));
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  try {
    const plain = await loadImage(url), bitmap = await createImageBitmap(blob, FLIPPED);
    const read = (source: TexImageSource): Uint8Array => {
      const texture = renderer.createTextureFromSource(source as HTMLImageElement, 4, 4, 0, true)!, frame = gl.createFramebuffer(), out = new Uint8Array(64);
      const before = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture.webGLTexture, 0);
      gl.readPixels(0, 0, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, out);
      gl.bindFramebuffer(gl.FRAMEBUFFER, before); gl.deleteFramebuffer(frame); renderer.deleteTexture(texture);
      return out;
    };
    const a = read(plain), b = read(bitmap); bitmap.close();
    return a.some((v) => v > 0) && a.every((v, i) => Math.abs(v - b[i]!) <= 2);
  } finally { URL.revokeObjectURL(url); }
}
/** 遊戲開好以後叫一次。沒有 WebGL 時維持原本的載法 */
export function ready(game: Phaser.Game): void {
  const old = typeof createImageBitmap !== 'function' || !('gl' in game.renderer) || new URLSearchParams(window.location.search).get('decode') === 'old';
  if (!old) sure = probe(game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).catch(() => false);
}

/** 只在確定可用、又是一般網址時才走背景解圖；單檔試玩版的圖已經在手邊，照舊 */
async function download(from: string, files?: TownFiles): Promise<{ src: string; blob: Blob | null }> {
  const src = await urlOf(from);
  if (/^(data|blob):/.test(src)) return { src, blob: null };
  // 沒有預抓的圖維持原載入路徑，不用進第二份佇列。
  if (files?.has(src)) return { src, blob: await files.take(src) };
  return { src, blob: await sure ? await steady(src) : null };
}
const original = async (blob: Blob): Promise<HTMLImageElement> => { const url = URL.createObjectURL(blob); try { return await loadImage(url); } finally { URL.revokeObjectURL(url); } };

/** 直接貼在畫面上的圖。回傳的仍是原圖，之後要拿來畫步伐都和以前一樣。cast：影子要用的小圖有多高 */
export async function loadSheet(from: string, cast = 0, files?: TownFiles): Promise<HTMLImageElement> {
  const { src, blob } = await download(from, files);
  if (!blob) return loadImage(src);
  if (!(await sure)) return original(blob);
  const [img, bitmap, small] = await Promise.all([original(blob), createImageBitmap(blob, FLIPPED).catch(() => null),
    cast ? createImageBitmap(blob, { resizeHeight: cast, resizeQuality: 'medium' }).catch(() => null) : null]);
  // 比例或大小不對的（舊瀏覽器不認得縮小的選項）就不用，影子照舊從原圖畫
  if (small && small.height < img.height && Math.abs(small.width / small.height - img.width / img.height) < 0.02) thin.set(img, small); else small?.close();
  if (bitmap && bitmap.width === img.width && bitmap.height === img.height) waiting.set(img, bitmap); else bitmap?.close();
  return img;
}
/** 進鎮就要畫到別張畫布上的圖（地面、屋舍的影子）和要裁邊的鎮民：先解開放在畫布裡，用的時候不必再解 */
export async function loadDrawn(from: string, person = false, files?: TownFiles): Promise<HTMLCanvasElement | HTMLImageElement> {
  const { src, blob } = await download(from, files);
  if (!blob) return loadImage(src);
  if (!(await sure)) return original(blob);
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(blob);
    if (person && bitmap.width === 512 && bitmap.height === 768) {
      const whole = bitmap;
      try { bitmap = await createImageBitmap(whole, crop.x, crop.y, crop.width, crop.height); } finally { whole.close(); }
    }
    const canvas = document.createElement('canvas'), pen = canvas.getContext('bitmaprenderer');
    if (!pen) return await original(blob);
    canvas.width = bitmap.width; canvas.height = bitmap.height; pen.transferFromImageBitmap(bitmap);
    return canvas;
  } catch { return original(blob); } finally { bitmap?.close(); }
}

/** 同一張圖有好幾個名字（點燈和沒點燈的房子、大小不同的同一棵樹）時共用一份貼圖。記著最先登記的是哪一個 */
const first = new WeakMap<HTMLImageElement, { textures: Phaser.Textures.TextureManager; key: string }>();
type Source = Phaser.Textures.TextureSource;
/** 還有幾個名字在用同一份貼圖。最後一個收掉才真的還給顯示卡 */
const users = new WeakMap<object, { count: number }>();
function share(source: Source, users: { count: number }): void {
  const drop = source.destroy;
  source.destroy = function (this: Source) { if (--users.count > 0) this.glTexture = null as never; drop.call(this); };
}
function twin(textures: Phaser.Textures.TextureManager, key: string, img: HTMLImageElement): boolean {
  const one = first.get(img), old = one?.textures === textures && textures.exists(one.key) ? textures.get(one.key).source[0] : undefined;
  if (!old?.glTexture || old.image !== img) return false;
  const source = textures.addImage(key, old.glTexture as unknown as HTMLImageElement)?.source[0];
  if (!source) return false;
  source.source = img; source.image = img;
  let using = users.get(old.glTexture);
  if (!using) { users.set(old.glTexture, using = { count: 1 }); share(old, using); }
  using.count++; share(source, using);
  return true;
}

/** 登記一張圖。有解好的點陣圖就搬那一張，搬完換回原圖：手機收走繪圖資源再還回來時，Phaser 會拿原圖重搬 */
export function mount(textures: Phaser.Textures.TextureManager, key: string, img: HTMLImageElement): void {
  if (twin(textures, key, img)) return;
  const bitmap = waiting.get(img); waiting.delete(img);
  const texture = textures.addImage(key, (bitmap ?? img) as HTMLImageElement);
  if (texture) first.set(img, { textures, key });
  if (!bitmap) return;
  const source = texture?.source[0];
  if (source) { source.source = img; source.image = img; if (source.glTexture) source.glTexture.pixels = img; }
  bitmap.close();
}
