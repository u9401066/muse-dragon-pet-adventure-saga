import type { Growth } from '../../../src/ui/world/land.ts';

// 鏡頭最靠近時，原圖仍保有一個 CSS 像素至少對一個來源像素。
export const nativeSpan = (requested: number, source: number) => Math.min(requested, source / 1.28);
export const lowPlant = (key: string) => ['rock-a','rock-b','reed','fern','tea'].includes(key);

type Feature = { x:number; y:number; width?:number; gate?:{ width:number }; sheet?:unknown; resident?:boolean; tall?:number|null };
/** 路燈、痕跡、住民與路尾的物件不能被樹冠蓋住。屋後留出自然交疊的樹梢。 */
export function obscures(g: Growth, f: Feature) {
  const dx = Math.abs(g.x-f.x);
  if (dx > g.w/2 + (f.gate?.width ?? f.width ?? 128)/2 + 10) return false;
  const h = f.gate ? 62 : f.sheet || f.resident ? 14 : 24;
  return g.y >= f.y - 12 && g.y - g.h < f.y + h;
}
