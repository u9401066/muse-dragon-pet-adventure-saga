import { expect, test } from 'bun:test';
import { TILE, gatesOf } from '../../../src/engine/map.ts';
import { zoneById } from '../../../src/ui/content.ts';
import { pieces } from './banks.ts';

test('示範路線的小景按整個底寬避開大路、橋、門和走動的人', () => {
  for (const [id, layout] of Object.entries(pieces)) {
    const zone = zoneById(id);
    for (const [, x, y, width] of layout) {
      const half = width / (2 * TILE);
      const gap = (u: number, v: number) => Math.hypot(Math.max(0, Math.abs(x - u) - half), y - v);
      for (let c = Math.floor(x - half); c <= Math.floor(x + half); c++) {
        const r = Math.floor(y), surface = zone.rows[r]![c]!;
        // 港邊的繫纜樁和魚簍只放在碼頭最外圈，避開通往棧橋的步道。
        if (surface === ':') expect(zone.rows[r + 1]![c]).toBe('~');
        else expect(['H', '.', 'T']).toContain(surface);
      }
      for (const gate of gatesOf(zone, null)) expect(gap(gate.x / TILE, gate.y / TILE)).toBeGreaterThan(.75);
      for (const obj of zone.objects) {
        if (obj.kind === 'building') continue;
        for (const [u,v] of [obj.at, ...(obj.path ?? [])]) expect(gap(u + .5, v + .5)).toBeGreaterThan(.75);
      }
      expect(gap(zone.spawn[0] + .5, zone.spawn[1] + .5)).toBeGreaterThan(1);
    }
  }
});
