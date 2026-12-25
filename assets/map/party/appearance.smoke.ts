import { expect, test } from 'bun:test';
import { bareSlots } from '../../../src/save/types.ts';
import { makeRack, mapSuit, signature, type Company, type Dress } from './appearance.ts';
import { suits } from './suits.ts';

const first: Dress = {stage:'juvenile',look:'silver',gear:bareSlots()};
test('希爾薇的旅衣、雨盔、整套穿戴和卸下，沿用戰鬥判定', () => {
  const gear = bareSlots();
  expect(mapSuit(gear)).toBe('sylvie');
  gear.armor = 'wayfarer-quilted-coat';
  expect(mapSuit(gear)).toBe('road-3-coat');
  gear.helm = 'rain-brim-helm';
  expect(mapSuit(gear)).toBe('road-3');
  gear.armor = null;
  expect(mapSuit(gear)).toBe('road-3-helm');
  for (const set of Object.values(suits)) expect(new Set(set).size).toBe(3);
  expect(signature({...first,gear})).not.toBe(signature(first));
  expect(signature({...first,look:'flame'})).not.toBe(signature(first));
  expect(signature({...first,stage:'young'})).not.toBe(signature(first));
});
test('後選的穿戴優先，切存檔時不會被慢回應覆蓋', async () => {
  let release!: (v:Company) => void;
  const early = new Promise<Company>(r=>{release=r;});
  const rack = makeRack(async input => input === first ? early : {stage: input.stage} as Company);
  const old = rack.change(first);
  await rack.change({...first,stage:'adult'});
  release({stage:'juvenile'} as Company);
  await old;
  expect(rack.current?.stage).toBe('adult');
  const late = rack.change(first);
  await rack.change(null);
  await late;
  expect(rack.current).toBeUndefined();
});
