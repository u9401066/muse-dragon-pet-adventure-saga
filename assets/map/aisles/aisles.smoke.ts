import { test, expect } from 'bun:test';
import { zoneSchema, type ZoneObject } from '../../../src/content/schema.ts';
import mill from '../../../src/content/maps/millstone.json';
import granary from '../../../src/content/maps/silent-granary.json';
import { gatesOf, nearest, reachable, roomZone, routeTo, standTiles, step, TILE } from '../../../src/engine/map.ts';
import { inspect } from './check.ts';
import { stance, visibleApproach } from './stance.ts';

test('修院學舍的書架走得到，陶罐仍可能堵住兩條直路', () => {
  const town = zoneSchema.parse(mill), map = roomZone(town, 'schoolroom');
  const jar: ZoneObject = { id: 'vote-jar', kind: 'clue', sprite: 'barrel', name: '陶罐', at: [4, 3] };
  map.objects.push(jar);
  const gates = gatesOf(town, 'schoolroom');
  const shelf = map.objects.find(o => o.id === 'school-shelf')!;
  const route = () => routeTo(map, 5.5 * TILE, 3.5 * TILE, standTiles(shelf));
  const around = route();
  expect(around.length).toBeGreaterThan(0);
  expect(inspect(map, gates).some(i => i.kind === 'detour' && i.object === jar.id)).toBe(true);
  jar.at = [4, 2];
  expect(route().length).toBeLessThan(around.length);
  expect(inspect(map, gates)).toEqual([]);
  expect(step(map, 5.5 * TILE, 3.5 * TILE, -TILE, 0).x).toBe(4.5 * TILE);
});

test('西出口被佔用時，其他出口能用也要報錯', () => {
  const town = zoneSchema.parse(mill);
  town.objects.push({ id: 'slab', kind: 'clue', sprite: 'stone', name: '石板', at: [0, 10] });
  const gates = gatesOf(town, null);
  expect(inspect(town, gates).some(i => i.kind === 'gate' && i.object === 'exit-1')).toBe(true);
});

test('穀窖門口能進出，帶路到石槽則在同格挪步，腳下不碰牆', () => {
  const zone = zoneSchema.parse(granary), gates = gatesOf(zone, null);
  const slab = zone.objects.find(o => o.id === 'grain-chute')!;
  const selected = (x: number, y: number) => nearest(zone.objects, gates, x, y, new Set([slab.id])) === slab;
  const x = 4.5 * TILE, y = 13.5 * TILE;
  expect(reachable(zone).has('4,13')).toBe(true);
  expect(nearest(zone.objects, gates, x, y, new Set())?.kind).toBe('gate');
  expect(selected(x, y)).toBe(false);
  const [u,v] = stance([4,13], selected)!;
  expect(step(zone, x, y, u-x, v-y)).toEqual({x:u, y:v});
  expect(selected(u, v)).toBe(true);
});

test('帶路可繞過遮住人的屋簷，保留已到達、替代路太長和沒有出口的情況', () => {
  type Point=[number,number];
  const options:Point[]=[[2,1],[4,1]], start:Point=[72,72],end:Point=[120,72];
  const near=[start,end], better=[start,end,[168,72],[216,72] as Point] as Point[];
  for(const alt of [better,[],Array<Point>(9).fill(start)]){
    const route=(goals:Point[])=>goals.length===2?near:alt;
    expect(visibleApproach(options,route,x=>x===120)).toEqual(alt===better?better:near);
    expect(visibleApproach(options,route,()=>true)).toBe(near);
  }
  expect(visibleApproach(options,()=>[end],()=>true)).toEqual([end]);
  expect(visibleApproach([],()=>[],()=>true)).toEqual([]);
});
