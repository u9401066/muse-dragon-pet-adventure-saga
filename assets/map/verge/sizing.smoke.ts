import { expect, test } from 'bun:test';
import { gatesOf, TILE } from '../../../src/engine/map.ts';
import { zones } from '../../../src/ui/content.ts';
import { stepPin } from './sizing.ts';

test('室內向外的任務標記留在門外，浮到最高仍不蓋住門內的隊伍', () => {
  for (const zone of zones) for (const room of zone.rooms ?? []) {
    const gate = gatesOf(zone,room.id)[0]!, [x,y] = stepPin(gate);
    expect(x).toBe((room.door[0]+.5)*TILE);
    expect(y - 38 - 8).toBeGreaterThan(room.rows.length*TILE);
    expect(y).toBeLessThanOrEqual((room.rows.length+1)*TILE);
  }
});
