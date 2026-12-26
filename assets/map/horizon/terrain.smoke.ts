import { DRIFT, onRoute, openings, PASS, ridgeWidth, RISE, traverse } from './foothills.ts';
import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { sceneryKeys } from '../millstone/scenery.ts';
import { NORTH, SIDE, outcrop, outskirts } from './terrain.ts';
import { vistas } from './vista.ts';

test('城邊只擴畫面，原來的道路、河道與出入口仍對齊，含暑假地圖', () => {
  const zones = files.map(file => zoneSchema.parse(file));
  for (const [id, [url, focus]] of Object.entries(vistas)) {
    const zone = zones.find(z => z.id === id)!;
    expect(url).toBeTruthy();
    expect(focus).toBeGreaterThan(0);
    expect(focus).toBeLessThan(1);
    const before = JSON.stringify(zone);
    const { floor, scale } = outskirts(zone, 5);
    const size = Math.max(floor.rows.length + 5, floor.rows[0]!.length);
    expect(Math.ceil(size * TILE * scale)).toBeLessThanOrEqual(4096);
    expect(floor.rows.slice(0, NORTH).every(row => row === floor.rows[NORTH])).toBe(true);
    const loaded = new Set(sceneryKeys(zone.id));
    expect([...loaded].filter(k => k.startsWith('town-sky-'))).toEqual(['town-sky-' + id]);
    const used = new Set<string>();
    for (const [r, row] of zone.rows.entries()) {
      expect(floor.rows[r+NORTH]).toBe(row[0]!.repeat(SIDE) + row + row.at(-1)!.repeat(SIDE));
      for (const [c, tile] of [...row].entries()) {
        if (tile === '#' && zone.water === 'sea' && zone.rows[r+1]?.[c] === '~') {
          expect(outcrop(zone, c, r)?.id).toBe('basalt');
        }
        if (tile === '#' || tile === 'T') used.add('town-' + outcrop(zone, c, r)!.id);
      }
    }
    expect([...used].filter(k => !loaded.has(k))).toEqual([]);
    expect(floor.objects.map(o => [o.at[0]-SIDE, o.at[1]-NORTH])).toEqual(zone.objects.map(o => o.at));
    expect(JSON.stringify(zone)).toEqual(before);
  }
});

test('石磨鎮退霧後，糧倉後方有林帶、低岩與通向遠景的缺口', () => {
  const zone = files.map(file => zoneSchema.parse(file)).find(z => z.id === 'millstone')!;
  const ridge = Array.from({length: 16}, (_, c) => outcrop(zone, c, 1)!);
  expect(new Set(ridge.map(o => o.id)).size).toBeGreaterThanOrEqual(4);
  expect(ridge.filter(o => o.id === 'marble').length).toBeLessThan(8);
  for (const c of [10, 11]) {
    expect(ridge[c]!.id).toBe(c === 10 ? 'marble' : 'tea');
    expect(ridge[c]!.width).toBeLessThan(80);
  }
});


test('三城的中景不伸進路面，鏡頭平移與減少動態都保留北口淨寬', () => {
  const route = files.map(file => zoneSchema.parse(file)).filter(z => onRoute(z.id));
  expect(route.map(z => z.id).sort()).toEqual(['everlight', 'millstone', 'three-lamps-harbor']);
  expect(Math.max(PASS, RISE)).toBeLessThan(NORTH * TILE);
  for (const z of route) {
    const width = z.rows[0]!.length * TILE;
    const gaps = openings(z.rows[0]!);
    const apron = (ridgeWidth(z) - width) / 2;
    if (z.id === 'three-lamps-harbor') {
      expect(gaps).toEqual([{ left: 8 * TILE - DRIFT, right: 10 * TILE + DRIFT }]);
    } else expect(gaps).toEqual([]);
    expect(Math.ceil(ridgeWidth(z) * 1.5)).toBeLessThan(4096);
    for (const centre of [-100, width / 4, width / 2, width, width + 100]) {
      expect(traverse(centre,width,true)).toBe(-apron);
      const x = traverse(centre,width,false);
      expect(x).toBeLessThanOrEqual(-SIDE * TILE);
      expect(x + ridgeWidth(z)).toBeGreaterThanOrEqual(width + SIDE * TILE);
      for (const gap of gaps) {
        expect(x + apron + gap.left).toBeLessThanOrEqual(gap.left + DRIFT);
        expect(x + apron + gap.right).toBeGreaterThanOrEqual(gap.right - DRIFT);
      }
    }
  }
});

test('長明城北面岩溝和林帶交錯，坡腳都落在不可走的兩列', () => {
  const zone = files.map(file => zoneSchema.parse(file)).find(z => z.id === 'everlight')!;
  for (const r of [0,1]) {
    const row = [...zone.rows[r]!].map((_,c) => outcrop(zone,c,r)!);
    expect(new Set(row.map(shape => shape.id)).size).toBeGreaterThan(3);
    expect(row.every(s => s.y <= 2*TILE && s.y >= 0)).toBe(true);
  }
});
