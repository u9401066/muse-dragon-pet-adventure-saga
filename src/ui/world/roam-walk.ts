/** 兩套步態共用下載名額，讀取步幅不下載圖。 */
import type Phaser from 'phaser';
import { motionSheets } from '../../../assets/map/field-motion/sheet.ts';
import { roamSheets } from '../../../assets/map/roam/sheet.ts';
import { loadImage } from './figures.ts';
import { trail } from './frame-trail.ts';

type Textures = Phaser.Textures.TextureManager;
type Loan = { users: number; ready: Promise<string | null>; pixels: number; cancel?: () => void };
const stacks = new WeakMap<Textures, Map<string, Loan>>();

/** 下載錯開仍可能同時完成。等地表先畫，挑比較空的一格掛一張。 */
export class SheetQueue {
  private waiting = new Set<() => void>();
  private next = 0;
  private skipped = 0;
  get pending() { return this.waiting.size; }
  stage(loan: Loan, mount: () => string | null): Promise<string | null> {
    return new Promise(resolve => {
      const run = () => {
        delete loan.cancel;
        this.waiting.delete(run);
        try { resolve(mount()); } catch { resolve(null); }
      };
      loan.cancel = () => {
        this.waiting.delete(run);
        delete loan.cancel;
        if (!this.pending) this.skipped = 0;
        resolve(null);
      };
      this.waiting.add(run);
    });
  }
  step(time: number, busy: boolean) {
    if (!this.pending || time < this.next || (busy && ++this.skipped <= 3)) return;
    this.skipped = 0;
    this.next = time + 100;
    this.waiting.values().next().value?.();
  }
}

export function sheetUsage(textures: Textures) {
  const stack = stacks.get(textures);
  let bytes = 0, users = 0;
  if (stack) for (const loan of stack.values()) { bytes += 4 * loan.pixels; users += loan.users; }
  return { sheets: stack?.size ?? 0, users, bytes };
}
// 舊版步態只在原畫失敗時借用。
export function borrowWalk(textures: Textures, id: string, load = loadImage) {
  const sheet = roamSheets.get(id);
  if (!sheet) return;
  return borrow(textures, 'roam-steps-' + id, sheet, 6, load);
}
export function borrowMotion(textures: Textures, id: string, load = loadImage, queue?: SheetQueue) {
  const sheet = motionSheets.get(id);
  if (!sheet) return;
  return borrow(textures, 'map-motion-' + id, sheet, 8, load, queue);
}
// 已在下載的也計入。每個遊戲最多三張，解碼後像素合計不超過 12 MiB RGBA。
function borrow<T extends { url: string; w: number; h: number }>(textures: Textures, key: string, sheet: T, columns: number, load: typeof loadImage, queue?: SheetQueue) {
  let stack = stacks.get(textures);
  if (!stack) stacks.set(textures, stack = new Map());
  let loan = stack.get(key);
  if (!loan) {
    if (stack.size >= 3) return;
    const pixels = sheet.w * sheet.h * columns * 3;
    let total = pixels;
    for (const live of stack.values()) total += live.pixels;
    if (total > 3 * 1024 * 1024) return;
    const requested = trail ? performance.now() : 0;
    const ready = load(sheet.url).then(async image => {
      trail?.note('fetch', requested);
      if (stack.get(key) !== loan || image.width !== sheet.w * columns || image.height !== sheet.h * 3) return null;
      if (queue && image.decode) {
        const start = trail ? performance.now() : 0;
        // onload 後先交給瀏覽器解碼。舊裝置若不支援，沿用已載入的原圖。
        try { await image.decode(); } catch { if (!image.complete || !image.naturalWidth) return null; }
        trail?.note('decode', start);
        if (stack.get(key) !== loan) return null;
      }
      const mount = () => {
        if (stack.get(key) !== loan) return null;
        const start = trail ? performance.now() : 0;
        const texture = textures.addSpriteSheet(key, image, { frameWidth: sheet.w, frameHeight: sheet.h, endFrame: columns * 3 - 1 });
        trail?.note('mount', start);
        return texture ? key : null;
      };
      return queue ? queue.stage(loan!, mount) : mount();
    }).catch(() => null);
    stack.set(key, loan = { users: 0, ready, pixels });
  }
  loan.users++;
  let active = true;
  return { sheet, ready: loan.ready, release() {
    if (!active) return;
    active = false;
    if (--loan.users) return;
    const start = trail ? performance.now() : 0;
    loan.cancel?.();
    stack.delete(key);
    if (textures.exists(key)) textures.remove(key);
    trail?.note('release', start);
  } };
}

export class Footfall {
  private phase = 0;
  private row = 0;
  flip = false;
  frame = 0;
  constructor(private x: number, private y: number, private cycle: number) {}
  static forBody(id: string, x: number, y: number) {
    return new Footfall(x, y, roamSheets.get(id)?.cycle ?? .62);
  }
  /** 一個週期左右腳各落地一次。跳躍只有一次起落，前後各留一小段著地。 */
  get stride() { return Math.sin(this.phase * 2 * Math.PI); }
  get poseFrame() { return this.row * 8 + Math.floor(this.phase * 8); }
  mirror(right: boolean) { return this.row === 0 && (right ? this.flip : !this.flip); }
  get jump() { return Math.max(0, 1 - ((this.phase - .5) / .4) ** 2); }
  /** 一步跟著走過的距離。斜走時讓方向留點餘裕，停住或切開選單不會原地踏步。 */
  advance(x: number, y: number, moving: boolean, face: number, down: number) {
    const dx = x - this.x, dy = y - this.y, distance = Math.hypot(dx, dy);
    this.x = x; this.y = y;
    if (moving && distance > .00001) {
      face = dx; down = dy;
      if (distance < 1) this.phase = (this.phase + distance / this.cycle) % 1;
    } else if (!moving) this.phase = 0;
    if (Math.abs(face) + Math.abs(down) > .0001) {
      this.row = Math.abs(down) > Math.abs(face) * (this.row ? .82 : 1.2) ? down > 0 ? 1 : 2 : 0;
      this.flip = !this.row && face < 0;
    }
    this.frame = this.row * 6 + Math.floor(this.phase * 6);
  }
}
