/** 只驗證現行地圖中可行走的地表和任務線索，不建立另一套尋路判定。 */
import { expect, test } from 'bun:test';
import '../../../src/ui/packs-all.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { TILE } from '../../../src/engine/map.ts';
import { realm } from '../../../src/ui/realm.ts';
import { zones } from '../../../src/ui/content.ts';
import { surface } from './surface.ts';

test('沿王國實際路線過橋時不揚塵，航行才出現船浪', () => {
  const area = realm();
  expect(area.bridges.length).toBeGreaterThan(0);
  for (const { at: [x,y] } of area.bridges) {
    expect(surface(area, x*SCALE, y*SCALE, area.ground(x,y))).toBe('hard');
  }
  const sea = area.stations.filter(s => area.ground(...s.at) === 'b');
  expect(sea.length).toBeGreaterThan(0);
  for (const { at: [x,y] } of sea) expect(surface(area, x*SCALE, y*SCALE, area.ground(x,y))).toBe('sea');
});

test('城鎮橋板與石板不留泥印，雪線內不驚起蝴蝶', () => {
  let deck = 0, snowy = 0;
  for (const z of zones) z.rows.forEach((row,r) => {
    for (let c = 0; c < row.length; c++) {
      const base = surface(z, (c+.5)*TILE, (r+.5)*TILE, '');
      if ('B_:'.includes(row[c]!)) { expect(base).toBe('hard'); deck++; }
      if (row[c] === '.' && z.ground === 'snow') { expect(base).toBe('snow'); snowy++; }
    }
  });
  expect(deck).toBeGreaterThan(0);
  expect(snowy).toBeGreaterThan(0);
});
