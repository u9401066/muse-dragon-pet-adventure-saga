/** 失名者在視野裡才借圖。獨立於戰鬥預載，切換安心顯示時可直接歸還。 */
import type Phaser from 'phaser';
import { roamSheets } from '../../../assets/map/roam/sheet.ts';
import { loadImage } from './figures.ts';

type Textures = Phaser.Textures.TextureManager;
type Loan = { users: number; ready: Promise<string | null> };
const stacks = new WeakMap<Textures, Map<string, Loan>>();
// 最多三張，每張最多 144 萬像素。名額不足時沿用戰鬥縮圖。
export function borrowWalk(textures: Textures, id: string, load = loadImage) {
  const sheet = roamSheets.get(id);
  if (!sheet) return;
  let stack = stacks.get(textures);
  if (!stack) stacks.set(textures, stack = new Map());
  const key = 'roam-steps-' + id;
  let loan = stack.get(key);
  if (!loan) {
    if (stack.size >= 3) return;
    const ready = load(sheet.url).then(image => {
      if (stack.get(key) !== loan || image.width !== sheet.w * 6 || image.height !== sheet.h * 3) return null;
      const texture = textures.addSpriteSheet(key, image, { frameWidth: sheet.w, frameHeight: sheet.h, endFrame: 17 });
      return texture ? key : null;
    }).catch(() => null);
    stack.set(key, loan = { users: 0, ready });
  }
  loan.users++;
  let active = true;
  return { sheet, ready: loan.ready, release() {
    if (!active) return;
    active = false;
    if (--loan.users) return;
    stack.delete(key);
    if (textures.exists(key)) textures.remove(key);
  } };
}

export class Footfall {
  private phase = 0;
  private row = 0;
  flip = false;
  frame = 0;
  constructor(private x: number, private y: number, private cycle: number) {}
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
