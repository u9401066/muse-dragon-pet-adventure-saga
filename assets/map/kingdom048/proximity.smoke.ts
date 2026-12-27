import { expect, test } from 'bun:test';
import { HALF, Lines, Realm } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';

test('查最近道路時仍採嚴格半徑，等距時保留原順序，也接受重疊端點', () => {
  const paths = new Lines([[[0, 0], [12, 0]], [[0, 2], [12, 2]], [[16, 1], [16, 1]]]);
  expect(paths.near(6, 1, 1)).toBeNull();
  expect(paths.near(6, 1, 1.01)).toMatchObject({ d: 1, line: 0, at: [6, 0] });
  expect(paths.near(16, 1, .001)).toMatchObject({ d: 0, line: 2 });
  expect(paths.near(19, 5, 5)).toBeNull();
  expect(paths.near(19, 5, 5.01)).toMatchObject({ d: 5, line: 2 });
});

test('縮小道路搜尋半徑後，王國的路肩、山腳、渡口與城鎮邊界和原判定相同', () => {
  const map = realm();
  // 同一份地形，僅將 ground 所用半徑還原為 5，避免另造城鎮或改到共用狀態。
  const previous = Object.create(map) as Realm;
  previous.verge = (x, y) => map.verge(x, y, 5);
  let count = 0;
  const check = (x: number, y: number) => {
    count++;
    const ground = map.ground(x, y);
    expect(ground).toBe(previous.ground(x, y));
    if (ground === '.' || ground === 't') expect(map.verge(x, y, 1)).toBeGreaterThan(.1);
  };
  for (const [lines, half] of [[map.roads, HALF.road], [map.trails, HALF.trail], [map.rivers, HALF.river]] as const) {
    for (const line of lines.lines) for (let i = 0; i < line.length; i += 13) {
      const [x, y] = line[i]!;
      for (const delta of [0, .11999, .12, .12001, 2.4, 2.40001]) check(x + half + delta, y);
    }
  }
  for (const {at: [x,y]} of [...map.stops, ...map.stations]) {
    for (const radius of [2.6, 5, 9]) for (const d of [-.00001, 0, .00001]) check(x, y + radius + d);
  }
  expect(count).toBeGreaterThan(3000);
});
