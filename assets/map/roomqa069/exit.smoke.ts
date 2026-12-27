import { expect, test } from 'bun:test';
import { zoneSchema } from '../../../src/content/schema.ts';
import town from '../../../src/content/maps/millstone.json';
import { gatesOf, roomZone, step, TILE } from '../../../src/engine/map.ts';
import { leaving } from './exit.ts';

test('學舍朝南直走，低幀率也能跨過出門門檻，左右擦過門口不會被送出', () => {
  const zone = zoneSchema.parse(town), map = roomZone(zone, 'schoolroom');
  const g = gatesOf(zone, 'schoolroom')[0]!;
  for (const dt of [16, 33, 50]) {
    const d = dt * 136 / 1000;
    let y = (map.spawn[1] + .5) * TILE;
    expect(leaving(g, g.x, y, y)).toBe(false);
    for (let i = 0; i < 120; i++) {
      const next = step(map, g.x, y, 0, d);
      if (leaving(g, g.x, next.y, y + d)) break;
      y = next.y;
    }
    const next = step(map, g.x, y, 0, d);
    expect(leaving(g, g.x, next.y, y + d)).toBe(true);
    expect(leaving(g, g.x + TILE, next.y, y + d)).toBe(false);
    if (dt === 50) {
      expect(next.y).toBe(y);
      expect(y).toBeLessThanOrEqual(g.y + 6);
      expect(leaving(g, g.x, y, y)).toBe(false);
    }
  }
});
