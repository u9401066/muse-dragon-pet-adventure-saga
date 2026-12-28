import { PER_METER } from '../../map/scale.ts';
import { sizes } from '../station-fit/sizes.ts';
import { blocks } from './streets.ts';

export interface Block {
  id: string;
  name: string;
  pack: string;
  /** 主入口中心、門檻、淨高。以下皆用同一張圖的原生像素，自左上角起算。 */
  door: [number, number, number];
  /** 門燈、爐火、窗格中心。 */
  lights: [number, number][];
  clearance: number;
}

export function layout(block: Block) {
  const key = 'relief-' + block.id, [w, h] = sizes[key]!, [x, y, high] = block.door;
  const scale = block.clearance * PER_METER / high;
  // Country 的所有建築共用 (0.5, 0.97) 腳點。取景、路徑、燈與畫面只換算一次。
  // 校場是可走進去的地表，東西向採環壁的地圖尺度，門高仍按人物換算。
  const width = block.id === 'knights' ? 558 : w * scale, height = h * scale;
  return {
    width, height, key, id: block.id,
    dx: (x / w - .5) * width, dy: (y - .97 * h) * scale,
    lamps: block.lights.map(([u, v]): [number, number] => [u / w - .5, .97 - v / h]),
  };
}

export const boroughs: Readonly<Record<string, ReturnType<typeof layout>>> =
  Object.fromEntries(blocks.map(b => [b.name, layout(b)]));
export const lampsByKey = Object.fromEntries(Object.values(boroughs).map(b => [b.key, b.lamps]));
