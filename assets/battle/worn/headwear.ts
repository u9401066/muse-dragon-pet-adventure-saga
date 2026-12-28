import type { Mount } from './placement.ts';
import { inherits } from './templates.ts';

/** 以穿戴圖的寬高為 1，記下帽緣對準眉上的位置、容納頭部的寬度及原畫傾斜補償（弧度）。
 * 旗子、耳片、帽帶都在圖內，不可直接以整張圖的中心或寬度定位。 */
type Crown = readonly [originX: number, originY: number, head: number, tilt: number];
const plain: Crown = [.5, .64, .62, 0];
export const crowns: Readonly<Record<string, Crown>> = {
  'ask-way-cap':         [.49, .65, .59, .02],
  'look-back-helm':      [.49, .65, .60, .01],
  'tunnel-leather-helm': [.49, .77, .76, 0],
  'clanging-helm':       [.49, .69, .73, -.02],
  'queue-helm':          [.5, .72, .64, .085],
  'lanolin-felt-helm':   [.49, .74, .75, .02],
  'snow-rim-helm':       [.51, .65, .52, .03],
  'threshing-hat':       [.51, .66, .46, .07],
  'snowpass-helm':       [.49, .65, .56, .01],
  'barrel-hoop-helm':    [.5, .79, .80, -.06],
  'las-pot-helm':        [.5, .75, .76, .01],
  'map-scholar-cap':     [.5, .69, .61, .01],
  'bread-tin-helm':      [.5, .65, .55, .05],
  'night-market-cap':    [.5, .64, .53, .02],
  'red-vane-helm':       [.5, .65, .56, .01],
};

/** point 是這一格眉上、兩鬢之間的中點。width 量含髮頭寬，angle 跟著頭部傾斜。 */
export function fitHelm(id: string, point: Mount): Mount {
  const [originX, originY, head, tilt] = crowns[id] ?? crowns[inherits(id) ?? ''] ?? plain;
  return { ...point, originX, originY, width: point.width / head, angle: point.angle + tilt };
}

// 蓄力時靠近鏡頭的手臂在頭盔前。沿兩種袖口的內緣量點，以 1200 × 1024 姿勢原畫為準。
const sleeve: Readonly<Record<string, readonly [number, number][]>> = {
  'actor-sylvie-windup': [[557,100],[539,160],[532,184],[535,223],[531,249],[523,274],[518,299],[519,320],[495,370]],
  'actor-road-3-coat-windup': [[546,100],[540,158],[552,190],[560,218],[559,247],[539,300],[515,370]],
};

/** 把前臂邊界換算成帽子貼圖上的裁切範圍，套用手動微調後再算。 */
export function helmClip(pose: string, point: Mount) {
  const seam = sleeve[pose];
  if (!seam) return;
  const c = Math.cos(point.angle) / point.width, s = Math.sin(point.angle) / point.width;
  const border: [number, number][] = [...seam, [480, 600], [1000, 600], [1000, 0], [557, 0]];
  return border.map(([x, y]) => {
    const dx = x - point.x, dy = y - point.y;
    return [point.originX + c * dx + s * dy, point.originY - s * dx + c * dy] as const;
  });
}
