import { expect, test } from 'bun:test';
import { zones } from '../../../src/ui/content.ts';
import { roomZone, TILE } from '../../../src/engine/map.ts';
import { courtyard, roomEdges } from './room.ts';

test('室內外景蓋到鏡頭四邊，門外石階對準每間屋的門', () => {
  const seen = new Set<string>();
  for (const zone of zones) for (const room of zone.rooms ?? []) {
    const map = roomZone(zone, room.id);
    const kind = courtyard(map, room.id);
    seen.add(kind);
    if (room.id.includes('cellar')) expect(kind).toBe('vault');
    if (zone.water === 'sea') {
      const ship = ['evening-bell/galley','turnback-reef/cabin'].includes(zone.id+'/'+room.id);
      expect(kind).toBe(ship ? 'deck' : 'port');
    }
    for (const [width, height] of [[320, 568], [390, 844], [480, 940], [480, 1180], [480, 375], [480, 320]] as const) {
      const b = roomEdges(map, width, height, 74, 230);
      const margin = Math.max(0, (width - b.w) / 2);
      expect(b.roof).toBe(b.upper * 2);
      expect(b.path).toBe(b.lower * 2);
      const gap = Math.max(0, height - 74 - 230 - b.h) / 2;
      expect(b.upper).toBeGreaterThanOrEqual(74 + gap + 1);
      expect(b.lower).toBeGreaterThanOrEqual(230 + gap + 1);
      expect(b.upper + b.lower + b.h).toBeGreaterThanOrEqual(height);
      expect(b.roof).toBeGreaterThanOrEqual(b.w + 2 * margin);
      expect(b.door - b.path / 2).toBeLessThanOrEqual(-margin);
      expect(b.door + b.path / 2).toBeGreaterThanOrEqual(b.w + margin);
      expect(map.rows.at(-1)![Math.floor(b.door / TILE)]).toBe('D');
    }
  }
  expect(seen.size).toBe(5);
});
