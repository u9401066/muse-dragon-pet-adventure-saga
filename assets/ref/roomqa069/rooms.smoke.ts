import { test, expect } from 'bun:test';
import { gatesOf, roomZone, TILE } from '../../../src/engine/map.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import town from '../../../src/content/maps/millstone.json';
import { center, leave, walk } from './walk.ts';
import { audit } from './check.ts';

test('石磨鎮初訪至回訪，磨坊側門按時開放，所有室內目標都能往返', () => {
  const { summary, errors } = audit('millstone');
  expect([...errors]).toEqual([]);
  expect(summary.房間).toBe(town.rooms.length);
  expect(summary.閉門).toBeGreaterThan(0);
  expect(summary.添置).toBeGreaterThan(0);
  expect(summary.痕跡).toBeGreaterThan(0);
  expect(summary.出門).toBe(summary.互動 + summary.室內配置);
}, 15000);

test('學舍書架查看完，能走回門口，門口封住時不能矇混過關', () => {
  const zone = zoneSchema.parse(town), map = roomZone(zone, 'schoolroom'), gates = gatesOf(zone, 'schoolroom');
  const shelf = map.objects.find(o => o.id === 'school-shelf')!, door = gates[0]!;
  const at = walk(map, gates, center(map.spawn), shelf, new Set([shelf.id]), () => {});
  const home = () => walk(map, gates, at, door, new Set(), () => {});
  expect(leave(map, door, home(), 50)).toBe(true);
  const [c, r] = [Math.floor(door.x / TILE), Math.floor(door.y / TILE)];
  const row = map.rows[r]!;
  map.rows[r] = row.slice(0, c) + '#' + row.slice(c + 1);
  expect(home).toThrow('沒有路徑');
});
