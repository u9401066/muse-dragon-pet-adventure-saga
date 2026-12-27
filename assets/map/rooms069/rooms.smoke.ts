import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { gatesOf, isBlocked, reachable, roomZone } from '../../../src/engine/map.ts';
import { inspect } from '../aisles/check.ts';
import { furnishings, furnish } from './plan.ts';
import { rooms } from './rooms.ts';

const towns = files.map(file => zoneSchema.parse(file));
test('每間可進入的屋子有專屬清單，進出、行走和互動都保留', () => {
  const keys: string[] = [];
  for (const zone of towns) for (const room of zone.rooms ?? []) {
    keys.push(zone.id + '/' + room.id);
    const map = roomZone(zone, room.id);
    const items = furnishings(zone, room.id);
    expect(items.length).toBeGreaterThanOrEqual(2);
    const walk = furnish(map, room.id, items);
    const cells = items.flatMap(piece => piece.solid);
    expect(walk.objects).toBe(map.objects);
    expect(reachable(walk).size).toBe(reachable(map).size - cells.length);
    expect(cells.every(at => !isBlocked(map, ...at) && isBlocked(walk, ...at))).toBe(true);
    const gates = gatesOf(zone, room.id);
    expect(inspect(walk, gates)).toEqual(inspect(map, gates));
  }
  expect(Object.keys(rooms).sort()).toEqual(keys.sort());
});
test('石磨鎮糧倉的委託道具優先，棧板讓開新線索，出入口不會移動', () => {
  const zone = towns.find(z => z.id === 'millstone')!, room = 'granary-hall';
  const map = roomZone(zone, room), items = furnishings(map, room);
  expect(items.length).toBeGreaterThanOrEqual(7);
  const at = items.find(p => p.id === 'pallet')!.solid[0]!;
  const revised = { ...map, objects: [...map.objects, { id: 'late', kind: 'clue' as const, at, sprite:'basket', name:'籃子' }] };
  expect(furnishings(revised,room).flatMap(p => p.solid)).not.toContainEqual(at);
  expect(furnish(revised,room).spawn).toEqual(map.spawn);
});
