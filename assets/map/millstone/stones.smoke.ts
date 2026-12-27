import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { artPacks } from '../../../scripts/art-packs.ts';
import { stoneObject } from '../../../src/engine/stones.ts';
import { stones, zones } from '../../../src/ui/content.ts';
import { bodyOf, SHEETS, zoneSheets } from '../../../src/ui/world/props.ts';
import { sceneryKeys } from './scenery.ts';

test('每個有名字石的城鎮都預備實際立牌，原圖和備圖只取一張', () => {
  expect(stones.some(s => s.zone === 'three-lamps-harbor')).toBe(true);
  const packed = Object.values(artPacks()).flat();
  for (const s of stones) {
    const stone = stoneObject(s), key = bodyOf(stone);
    const sprites = sceneryKeys(s.zone);
    expect(zoneSheets(sprites), s.zone).toContain(key);
    expect(stone.sprite.split('|').filter(k => zoneSheets([stone.sprite]).includes(k))).toEqual([key]);
    const file = SHEETS[key]!.url;
    expect(existsSync(file)).toBe(true);
    expect(packed).toContain(file);
  }
  for (const z of zones.filter(z => !stones.some(s => s.zone === z.id))) {
    expect(sceneryKeys(z.id)).not.toContain(stoneObject(stones[0]!).sprite);
  }
});
