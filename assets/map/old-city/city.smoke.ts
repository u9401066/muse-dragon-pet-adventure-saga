import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { objectsOf } from '../../../src/engine/map.ts';
import { bodyOf, zoneSheets, SHEETS } from '../../../src/ui/world/props.ts';
import { towns, sceneryKeys } from '../millstone/scenery.ts';
import { cityClues } from './sheets.ts';

const zones = files.map(file => zoneSchema.parse(file));
const loaded = (id: string) => {
  const zone = zones.find(zone => zone.id === id)!;
  return new Set(zoneSheets([...sceneryKeys(id), ...objectsOf(zone).map(o => bodyOf(o))]));
};

test('三座長明城共用空城堡、龍塔與街屋，其他塔沿用原圖', () => {
  for (const id of ['everlight', 'everlight-tower', 'tower-square']) {
    const keys = loaded(id);
    for (const art of ['palace', 'beacon', 'academy', 'bakery', 'candles', 'paving']) expect(keys.has('town-' + art)).toBe(true);
    const zone = zones.find(zone => zone.id === id)!;
    const houses = towns[id]!.houses;
    for (const name of Object.keys(houses)) expect(zone.objects.find(o => o.id === name)?.kind).toBe('building');
    for (const o of zone.objects.filter(o => o.name === '長明塔')) expect(houses[o.id]).toBe('beacon');
  }
  expect(loaded('road-tower').has('town-beacon')).toBe(false);
  expect(loaded('millstone').has('town-hall')).toBe(false);
});

test('大廳和遺跡按需載入，塔門畫在任務出場的地方', () => {
  const keys = loaded('everlight');
  expect(keys.has('town-hall')).toBe(true);
  for (const id of Object.keys(cityClues)) {
    expect(SHEETS[id]?.url).toBeTruthy();
    expect(keys.has(id)).toBe(id !== 'tower-door');
  }
  expect(zoneSheets(['tower-door'])).toContain('tower-door');
});
