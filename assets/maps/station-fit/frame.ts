import { PER_METER } from '../../map/scale.ts';
import { lens } from '../expedition/scale.ts';
import type { Gate, Point } from '../../../src/engine/walls.ts';
import { stops } from './measure.ts';

const ease = (t: number) => t * t * (3 - 2 * t);
export const widthOf = (id: string) => (stops[id]?.width ?? 8) * PER_METER;

/** 小站原有的取景框。換上較密的原畫時，沿用舊寬高比計算地基，整數取樣的尾差不改變腳底、牆面與鏡頭。 */
export const stationFrames: Readonly<Record<string, readonly [number, number]>> = {
  'st-thousand-steps': [576, 612], 'st-switchback': [512, 512],
  'st-oldest-tree': [640, 606], 'st-covered-walk': [704, 581],
  'st-gold-lily-slope': [576, 295], 'st-lights-out-hill': [512, 273],
  'st-banyan-market': [768, 465], 'st-hundred-ponds': [576, 382],
  'st-melon-sandbar': [512, 583], 'st-moon-gullies': [640, 467],
  'st-oyster-racks': [640, 349], 'st-hanging-pencils': [576, 324],
};

/** 小站停靠點在路上。取景同時保留隊伍、主景和路邊住民，靠近時緩緩拉遠。 */
export function framing(x: number, y: number, w: number, h: number, gate?: Gate) {
  const base = lens(w, h);
  if (!gate) return { zoom: base, dx: 0, dy: 24 };
  const { at, width, height } = gate;
  const d = Math.hypot(x - at.x, y - at.y);
  const f = ease(Math.max(0, Math.min(1, (440 - d) / 334)));
  const left = Math.min(gate.x - width / 2 - 14, x - 60);
  const right = Math.max(gate.x + width / 2 + 14, x + 60);
  const top = Math.min(gate.y - height - 42, y - 75);
  const bottom = Math.max(gate.y + 63, y + 30);
  const head = Math.min(158, h * .21), foot = Math.min(253, h * .32);
  const fit = Math.min(base, (w - 20) / (right - left), (h - head - foot) / (bottom - top));
  const zoom = base + (Math.max(Math.min(.44, base), fit) - base) * f;
  const dx = x - (left + right) / 2;
  const dy = y - (top + bottom) / 2 + (head - foot) / (2 * zoom);
  return { zoom, dx: f * dx, dy: 24 + f * (dy - 24) };
}

/** 先挑住民的站位，再分左右放兩件小物。檢查整個底座是否踩到水或擋到旅隊。 */
export function arrange(at: Point, gate: Point, width: number, widths: number[], dry: (x: number, y: number) => boolean) {
  const used: (Point & { radius: number })[] = [];
  const span = Math.max(78, width * .39);
  for (const [i, w] of widths.entries()) {
    const radius = w / 2;
    let best = Infinity, seat = { x: gate.x, y: gate.y, radius };
    for (const offset of [0, -.22, .22, -.55, .55, -.8, .8, -1, 1, -1.1, 1.1]) {
      const x = gate.x + span * offset;
      for (const dy of [15, 29, 4, 45]) {
        const y = gate.y + dy;
        const penalty = (Math.abs(x - at.x) < 65 + radius && Math.abs(y - at.y) < 70 ? 90 : 0)
          + (used.some(p => Math.abs(p.x - x) < p.radius + radius + 10) ? 70 : 0)
          + (dry(x, y) ? 0 : 300) + (dry(x - radius, y) && dry(x + radius, y) ? 0 : 110)
          + Math.abs(offset - [0, -.92, .92][i]!) * 10 + Math.abs(dy - 15) / 12;
        if (penalty < best) { best = penalty; seat = { x, y, radius }; }
      }
    }
    used.push(seat);
  }
  return used;
}
