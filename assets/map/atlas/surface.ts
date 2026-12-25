import type { Zone } from '../../../src/content/schema.ts';
import { groundAt, TILE } from '../../../src/engine/map.ts';
import { HALF, SCALE, type Realm } from '../../../src/engine/realm.ts';

type Surface = 'meadow' | 'forest' | 'autumn' | 'earth' | 'snow' | 'sand' | 'hard' | 'sea';

/** 只在落腳時取樣。與地面繪製同一組格線、雪線、沙地與橋面尺寸。 */
export function surface(area: Realm | Zone, x: number, y: number, ground: string): Surface {
  if ('rows' in area) {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE), tile = area.rows[r]?.[c];
    if (tile === 'B' || tile === '_') return 'hard';
    const base = groundAt(area, c, r);
    if (base === 'dirt') return 'earth';
    if (base !== 'grass') return 'hard';
    return area.ground === 'snow' ? 'snow' : 'meadow';
  }
  if (ground === 'b') return 'sea';
  const a = x / SCALE, b = y / SCALE;
  if (ground === '=') {
    for (const bridge of area.bridges) {
      const dx = x - bridge.at[0] * SCALE, dy = y - bridge.at[1] * SCALE;
      if (Math.abs(dx) + Math.abs(dy) > 190) continue;
      const u = Math.cos(bridge.angle), v = Math.sin(bridge.angle);
      if (Math.abs(u * dx + v * dy) <= HALF.river * SCALE + 50 && Math.abs(v * dx - u * dy) <= HALF.road * SCALE + 3) return 'hard';
    }
    // 城鎮、驛站周圍也算大道，石階前不揚起整片塵土。
    return area.verge(a, b) <= .12 ? 'earth' : 'hard';
  }
  const biome = area.biomeAt(a, b, .5);
  if (biome === 4) return 'sand';
  if (biome === 0) return 'snow';
  if (ground === 't' || biome === 1) return 'forest';
  return biome === 3 ? 'autumn' : 'meadow';
}
