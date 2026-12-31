import type { Pt } from '../../engine/realm.ts';

// 用四個半平面裁封閉多邊形。端點都在磚外的長邊也可能穿越整磚。
// 保留原來的方向，凹灣的進出邊會沿外框折回，適用於海面的奇偶規則和道路的非零規則。
function half(ring: readonly Pt[], axis: 0 | 1, cut: number, sign: number) {
  const result: Pt[] = [];
  let a = ring[ring.length - 1]!;
  let left = (a[axis] - cut) * sign;
  for (const b of ring) {
    const right = (b[axis] - cut) * sign;
    if (left * right < 0) {
      const t = left / (left - right);
      result.push(axis === 0 ? [cut, a[1] + (b[1] - a[1]) * t] : [a[0] + (b[0] - a[0]) * t, cut]);
    }
    if (right >= 0) result.push(b);
    a = b; left = right;
  }
  return result;
}

/** 先以王國座標裁到含外緣的地磚範圍，不把整座大陸送進每一塊 Canvas 的裁切遮罩。 */
export function coastRings(lines: readonly (readonly Pt[])[], x: number, y: number, size: number) {
  const rings: Pt[][] = [];
  for (const line of lines) {
    if (line.length < 3) continue;
    const west = half(line, 0, x, 1);
    if (west.length < 3) continue;
    const strip = half(west, 0, x + size, -1);
    if (strip.length < 3) continue;
    const north = half(strip, 1, y, 1);
    if (north.length < 3) continue;
    const local = half(north, 1, y + size, -1);
    if (local.length >= 3) rings.push(local);
  }
  return rings;
}
