/** 浮動搖桿的規則：手指按在哪裡，搖桿就從哪裡長出來。這裡只算座標，畫面與事件在 Stick.tsx */
export type Spot = readonly [number, number];
export interface Box { w: number; h: number }

/** 推到底要多遠 */
export const REACH = 46;
/** 底盤的半徑加一點空隙：畫出來的中心離邊緣至少這麼遠，底盤才不會被切掉 */
export const RIM = 64;
/** 推不到這個比例不算推，手指微微發抖時主角不會動 */
export const DEAD = 0.16;
/** 移動超過這個距離才算拖；在這以內又很快放開，就是點一下 */
export const SLOP = 8;
/** 按著不動超過這麼久（毫秒），也讓搖桿出現 */
export const BRIEF = 250;
/** 按在螢幕最邊上時，往外也至少要留這麼多像素，才不會一碰就推到底 */
const EDGE = 16;

export interface Grip { id: number; /** 按下的時刻 */ since: number; from: Spot; /** 方向從這裡量起；手指走遠了會跟上來 */ core: Spot; at: Spot; /** 已經算在推搖桿 */ live: boolean }

export const press = (id: number, at: Spot, now: number): Grip => ({ id, since: now, from: at, core: at, at, live: false });

/** 手指移動。超出半徑時，中心跟著手指走，往回推一下就能轉向 */
export function slide(g: Grip, at: Spot): Grip {
  const dx = at[0] - g.core[0], dy = at[1] - g.core[1], d = Math.hypot(dx, dy), k = d > REACH ? 1 - REACH / d : 0;
  return { ...g, at, live: g.live || Math.hypot(at[0] - g.from[0], at[1] - g.from[1]) > SLOP, core: [g.core[0] + dx * k, g.core[1] + dy * k] };
}
/** 按著不放，過一會兒也算 */
export const linger = (g: Grip, now: number): Grip => (g.live || now - g.since < BRIEF ? g : { ...g, live: true });
/** 只是點了一下地圖 */
export const tapped = (g: Grip, now: number): boolean => !g.live && now - g.since < BRIEF;

/** 去掉死區、最長為 1 的方向；鍵盤也用同一個 */
export function vector(x: number, y: number): { x: number; y: number } {
  const d = Math.hypot(x, y);
  return d < DEAD ? { x: 0, y: 0 } : d > 1 ? { x: x / d, y: y / d } : { x, y };
}
/** 推了多少。按下的位置靠邊時，往那一邊的路比較短，就用比較短的距離當作推到底 */
export function push(g: Grip, { w, h }: Box): { x: number; y: number } {
  if (!g.live) return { x: 0, y: 0 };
  const part = (d: number, from: number, full: number) => d / Math.min(REACH, Math.max(EDGE, d < 0 ? from : full - from));
  const v = vector(part(g.at[0] - g.core[0], g.core[0], w), part(g.at[1] - g.core[1], g.core[1], h));
  // 拇指直推時容許約六度誤差，再漸進接回斜走；不干涉鍵盤、點地或帶路。
  if (!v.y || Math.abs(v.x) >= Math.abs(v.y) * .25) return v;
  const k = Math.max(0, (Math.abs(v.x / v.y) - .1) / .15);
  return { x: k ? v.x * k : 0, y: v.y };
}
const tuck = (v: number, full: number) => (full < RIM * 2 ? full / 2 : Math.min(Math.max(v, RIM), full - RIM));
/** 底盤畫在哪裡：靠近邊緣時往內推。只影響畫面，不會讓主角自己走起來 */
export const hub = (g: Grip, { w, h }: Box): Spot => [tuck(g.core[0], w), tuck(g.core[1], h)];
