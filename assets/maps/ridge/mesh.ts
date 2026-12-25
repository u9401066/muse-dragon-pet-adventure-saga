import { edge, ground, gates, route } from './route.ts';

/** 長度用王國世界像素。每塊 12 公尺，位置取整，以免共邊浮點數誤差。 */
export const tile = 384, step = 16, cells = tile / step;
export const stride = 6;
export type View = { x: number; y: number; z: number; zoom: number; sine: number; cosine: number; w: number; h: number };
export const elevation = (v: View, y: number, z: number) =>
  v.h / 2 + ((y - v.y) * v.sine - (z - v.z) * v.cosine) * v.zoom;

export function indices() {
  const data = new Uint16Array(cells * cells * 6);
  let k = 0;
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    const a = j * (cells + 1) + i, b = a + cells + 1;
    data[k++] = a; data[k++] = b; data[k++] = a + 1;
    data[k++] = a + 1; data[k++] = b; data[k++] = b + 1;
  }
  return data;
}

/** 腳底與三角面使用相同的對角線，避免走在陡坡時浮離地面。 */
export function onMesh(x: number, y: number) {
  const a = Math.floor(x / step) * step, b = Math.floor(y / step) * step;
  const u = (x - a) / step, v = (y - b) / step;
  const east = ground(a + step, b), south = ground(a, b + step);
  return u + v <= 1 ? ground(a, b) * (1 - u - v) + u * east + v * south :
    ground(a + step, b + step) * (u + v - 1) + (1 - v) * east + (1 - u) * south;
}

const city = route.at(0), mill = route.at(route.length), door = gates.find(g => g.key === 'millstone')!;
const dx = door.x - 6 - mill.x, dy = door.y - mill.y;
/** 只鋪到門檻，勿讓支路跑到建築後方。 */
export function paving(x: number, y: number) {
  const t = Math.min(1, Math.max(0, ((x - mill.x) * dx + (y - mill.y) * dy) / (dx * dx + dy * dy)));
  return Math.min(Math.hypot(x - city.x, y - city.y) - 113,
    Math.hypot(x - mill.x - t * dx, y - mill.y - t * dy) - 34);
}

export function vertices(left: number, top: number) {
  const n = cells + 3, heights = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++)
    heights[j * n + i] = ground(left + step * (i - 1), top + step * (j - 1));
  const data = new Float32Array((cells + 1) ** 2 * stride);
  let k = 0;
  for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) {
    const x = left + step * i, y = top + step * j, p = (j + 1) * n + i + 1;
    const nx = (heights[p - 1]! - heights[p + 1]!) / (step * 2);
    const ny = (heights[p - n]! - heights[p + n]!) / (step * 2);
    data[k++] = x; data[k++] = y; data[k++] = heights[p]!;
    data[k++] = Math.min(160, edge(x, y));
    data[k++] = Math.min(170, Math.max(-120, paving(x, y)));
    data[k++] = (1 - nx * .82 - ny * .54) / Math.sqrt(1 + nx * nx + ny * ny);
  }
  return data;
}
