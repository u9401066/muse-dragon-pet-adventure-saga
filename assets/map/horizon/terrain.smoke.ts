import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { sceneryKeys } from '../millstone/scenery.ts';
import { NORTH, SIDE, outcrop, outskirts } from './terrain.ts';
import { vistas } from './vista.ts';

test('城邊只擴畫面，原來的道路、河道與出入口仍對齊，含暑假地圖', () => {
  const zones = files.map(file => zoneSchema.parse(file));
  for (const [id, [url, focus]] of Object.entries(vistas)) {
    const zone = zones.find(z => z.id === id)!;
    expect(url).toBeTruthy();
    expect(focus).toBeGreaterThan(0);
    expect(focus).toBeLessThan(1);
    const before = JSON.stringify(zone);
    const { floor, scale } = outskirts(zone, 5);
    const size = Math.max(floor.rows.length + 5, floor.rows[0]!.length);
    expect(Math.ceil(size * TILE * scale)).toBeLessThanOrEqual(4096);
    expect(floor.rows.slice(0, NORTH).every(row => row === floor.rows[NORTH])).toBe(true);
    const loaded = new Set(sceneryKeys(zone.id));
    expect([...loaded].filter(k => k.startsWith('town-sky-'))).toEqual(['town-sky-' + id]);
    const used = new Set<string>();
    for (const [r, row] of zone.rows.entries()) {
      expect(floor.rows[r+NORTH]).toBe(row[0]!.repeat(SIDE) + row + row.at(-1)!.repeat(SIDE));
      for (const [c, tile] of [...row].entries()) {
        if (tile === '#' && zone.water === 'sea' && zone.rows[r+1]?.[c] === '~') {
          expect(outcrop(zone, c, r)?.id).toBe('basalt');
        }
        if (tile === '#' || tile === 'T') used.add('town-' + outcrop(zone, c, r)!.id);
      }
    }
    expect([...used].filter(k => !loaded.has(k))).toEqual([]);
    expect(floor.objects.map(o => [o.at[0]-SIDE, o.at[1]-NORTH])).toEqual(zone.objects.map(o => o.at));
    expect(JSON.stringify(zone)).toEqual(before);
  }
});
