/**
 * 大地圖的圖章：Codex 交一張透明 WebP 到 assets/maps/stamps/<代號>.webp，重畫全圖時就會換掉程式畫的符號。
 * 尺寸單位是地圖單位（1 單位＝0.25 公里）；圖檔每單位 8 像素。錨點一律在畫布底邊正中央。
 * 位置、路線、可走範圍都由 draw-kingdom.ts 決定，換圖不會改變地形。
 */
import { existsSync, readFileSync } from 'node:fs';

/** 代號 → [寬, 高]（地圖單位） */
export const STAMPS: Record<string, readonly [number, number]> = {
  'mountain-1': [110, 130], 'mountain-2': [110, 130], 'mountain-3': [90, 104], 'mountain-4': [90, 104], 'mountain-5': [64, 70], 'mountain-6': [64, 70],
  'hill-1': [56, 30], 'hill-2': [56, 30], 'hill-3': [56, 30],
  'oak-1': [30, 34], 'oak-2': [30, 34], 'oak-3': [30, 34], 'pine-1': [24, 36], 'pine-2': [24, 36],
  'ruin-1': [40, 36], 'ruin-2': [40, 36], 'grass-1': [32, 20], 'grass-2': [32, 20],
  castle: [132, 115], practice: [64, 48],
  'north-store': [80, 60], 'millstone': [80, 60], 'seven-wells': [80, 60], 'silent-granary': [80, 60], 'scale-tower': [56, 84],
  'crossroads-inn': [90, 60], 'parchment-mill': [80, 60], 'sealed-library': [90, 72], 'book-tower': [56, 84],
  'chime-watch': [72, 76], 'cloud-pasture': [80, 66], 'thunder-cliff': [80, 72], 'star-tower': [56, 84],
  'east-post': [72, 76], 'old-ferry': [84, 60], 'east-bridge': [100, 48], 'road-tower': [56, 84],
  'three-lamps-harbor': [96, 72], 'evening-bell': [88, 80], 'turnback-reef': [110, 72], 'tide-tower': [56, 84],
  'glass-lake': [80, 52], knights: [80, 52], 'lantern-street': [80, 52],
  'ship-1': [84, 88], 'ship-2': [84, 88], serpent: [190, 74], 'cloud-1': [130, 56],
  compass: [190, 190], title: [560, 120],
};

const url = (id: string) => new URL(`../../assets/maps/stamps/${id}.webp`, import.meta.url);
const used = new Set<string>();
/** 有圖就回傳 SVG，沒有就回傳 null，由程式畫的符號頂著 */
export function stamp(id: string, x: number, y: number, w?: number): string | null {
  const size = STAMPS[id];
  if (!size) throw new Error(`沒有登記的圖章：${id}`);
  // 同一組還沒畫齊時，先借用第一張，免得兩種畫風混在一起
  if (!existsSync(url(id))) { const first = id.replace(/-\d$/, '-1'); return first !== id && existsSync(url(first)) ? stamp(first, x, y, w) : null; }
  used.add(id);
  return `<use href="#stamp-${id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((w ?? size[0]) / size[0]).toFixed(3)})"/>`;
}
/** 依固定順序輪流選變體，不動用亂數，地形才不會跟著變 */
export const variant = (base: string, count: number, i: number): string => `${base}-${(i * 7 + (i >> 2)) % count + 1}`;
export const stampDefs = (): string => [...used].map((id) => {
  const [w, h] = STAMPS[id]!;
  return `<image id="stamp-${id}" x="${-w / 2}" y="${-h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet" href="data:image/webp;base64,${readFileSync(url(id)).toString('base64')}"/>`;
}).join('');
