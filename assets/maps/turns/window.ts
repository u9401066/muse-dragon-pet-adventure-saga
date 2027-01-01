import { FIELD_TREE_HEIGHT } from '../../../src/ui/world/tree-scale.ts';

interface Rect { x: number; y: number; width: number; height: number }
interface Window { left: number; top: number; right: number; bottom: number }
export interface Extent { x: number; y: number; width?: number; gate?: { width: number; height: number } }

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const smooth = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

/** 相機仍在追趕時，保留舊視野到新視野之間的整段路。
 * 第一次進圖或讀檔跳到遠方則直接使用落點，避免跨越整座王國。 */
export function sweep(x: number, y: number, w: number, h: number, view?: Rect): Window {
  const box = { left: x - w / 2, top: y - h / 2, right: x + w / 2, bottom: y + h / 2 };
  if (view && view.width && view.height &&
      Math.abs(view.x + view.width / 2 - x) < 512 && Math.abs(view.y + view.height / 2 - y) < 512) {
    box.left = Math.min(box.left, view.x);
    box.top = Math.min(box.top, view.y);
    box.right = Math.max(box.right, view.x + view.width);
    box.bottom = Math.max(box.bottom, view.y + view.height);
  }
  return box;
}

/** 樹是從樹根往上長。下方要先備好整棵樹，兩側要算樹冠和斜照日影。
 * 只掛立牌，毋須為了路邊的一截樹枝多做一圈地板貼圖。 */
export function canopy(box: Window, span: number, tile: number, extra = 0) {
  const x = Math.max(span, FIELD_TREE_HEIGHT) + 64 + extra;
  const first = Math.floor((box.left - x) / tile), last = Math.floor((box.right + x) / tile);
  // 低角度日光下，最長的斜影也可能從上方一磚投進畫面。
  const top = Math.floor((box.top - 216 - extra) / tile), bottom = Math.floor((box.bottom + FIELD_TREE_HEIGHT + 21 + 64 + extra) / tile);
  const out: string[] = [];
  for (let j = top; j <= bottom; j++) for (let i = first; i <= last; i++) out.push(i + '/' + j);
  return out;
}

/** 圖片解碼前就能依屋頂位置預約。回頭時有一段緩衝，不會在同一條線上反覆拆裝。 */
export function nearby(box: Window, f: Extent, retained: boolean) {
  const margin = retained ? 1024 : 720;
  const half = (f.gate?.width ?? f.width ?? 144) / 2;
  return f.x + half >= box.left - margin && f.x - half <= box.right + margin &&
    f.y >= box.top - margin && f.y - (f.gate?.height ?? 192) <= box.bottom + margin;
}

/** 名牌隨屋頂露出，離開畫面也一併退去，不滯留在螢幕邊緣。 */
export function caption(view: Rect, x: number, half: number, width: number) {
  const room = Math.min(half, view.width / 2);
  const left = view.x, right = left + view.width;
  const edge = Math.min(x - left, right - x);
  const reach = Math.max(1, width * .5);
  return { x: clamp(x, left + room, right - room), alpha: smooth((edge + reach) / Math.min(88, reach)) };
}
