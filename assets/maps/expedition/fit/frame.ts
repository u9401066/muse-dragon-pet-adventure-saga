/** 使用畫面像素規畫鏡頭，世界座標的身高、門高與步速都不變。 */
import { lens } from '../scale.ts';

export type View = { width: number; height: number; ceiling?: number; floor?: number };

export function roadFrame(view: View, distance: number, tower: number, depth: number) {
  const { width, height } = view;
  const cap = view.ceiling ?? 130, base = view.floor ?? height - (height <= 710 ? 230 : 285);
  const room = Math.max(100, base - cap);
  const natural = lens(width, height);
  // 進站前平順拉遠。保留下坡及旅伴隊尾的空間，遠離驛站時恢復平常的倍率。
  const t = Math.max(0, Math.min(1, (670 - distance - Math.abs(depth) * 2.3) / 460));
  const atStation = t * t * (3 - 2 * t);
  const limit = Math.max(.4, (room - 12) / (tower + 76 + 59));
  const toward = Math.min(1, Math.abs(depth) / 190);
  const stationZoom = natural + (Math.min(natural, limit) - natural) * atStation;
  const zoom = stationZoom + (Math.max(.4, Math.min(stationZoom, (room - 48) / 210)) - stationZoom) * toward;
  const low = base - 59 * zoom - 4;
  const road = Math.min(low, cap + room * .64);
  const branch = Math.min(base - 32 * zoom, cap + 46 + 174 * zoom);
  const feet = Math.max(road + (low - road) * atStation, road + (branch - road) * toward);
  return { zoom, feet, cap, base };
}
