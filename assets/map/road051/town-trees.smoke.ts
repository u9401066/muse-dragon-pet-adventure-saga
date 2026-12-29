import { expect, test } from 'bun:test';
import '../../../src/ui/packs-all.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { viewOf } from '../../../src/ui/aims.ts';
import { zones } from '../../../src/ui/content.ts';
import { spritesOf } from '../../../src/ui/sprites.ts';
import { SHEETS, spriteOf, townSheets } from '../../../src/ui/world/props.ts';
import { outcrop } from '../horizon/terrain.ts';
import { townKey } from '../millstone/scenery.ts';
import { cleared } from '../streets/index.ts';

test('城鎮林帶平日、積雪都有當地樹石，只有劇情指名才載入舊樹', () => {
  const missed: string[] = [];
  let trees = 0;
  for (const zone of zones) {
    const sprites = spritesOf(zone);
    for (const snow of [false, true]) {
      const map = cleared(snow ? { ...zone, ground: 'snow' } : zone);
      const keys = new Set(townSheets(sprites, map.ground));
      const old = (k: string) => k.startsWith('tree-') || k === 'dead-tree';
      expect(new Set([...keys].filter(old)), zone.id).toEqual(new Set(sprites.filter(old)));
      for (const [r, row] of map.rows.entries()) for (let c = 0; c < row.length; c++) {
        if (row[c] !== 'T') continue;
        if (!snow) trees++;
        const shape = outcrop(map, c, r);
        const key = shape && townKey('town-' + shape.id, map.ground === 'snow');
        if (!key || !keys.has(key) || !SHEETS[key]?.url) missed.push(`${zone.id} ${c},${r} ${map.ground} ${key}`);
      }
    }
  }
  expect(trees).toBeGreaterThan(0);
  expect(missed).toEqual([]);
});

test('石磨鎮循鞋印到山腳、東橋看柳樹，兩地都備好指名的樹圖', () => {
  const p = defaultSave().progress;
  p.story['q3-oiled-boots'] = { beat: 3, at: 'd01', ending: null, turns: [] };
  for (const [place, id] of [['millstone', 'boots-birch'], ['east-bridge', 'willow-row']] as const) {
    const zone = zones.find(z => z.id === place)!;
    const obj = viewOf(zone, p).objects.find(o => o.id === id)!;
    const key = spriteOf(obj);
    expect(key).toBe(place === 'east-bridge' ? 'tree-willow' : 'tree-birch-2');
    for (const ground of [zone.ground, 'snow']) {
      const trees = townSheets(spritesOf(zone), ground).filter(k => k.startsWith('tree-'));
      expect(trees).toEqual([key]);
    }
  }
});
