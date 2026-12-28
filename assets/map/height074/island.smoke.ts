import { expect, test } from 'bun:test';
import { heights } from '../../../src/engine/landform/index.ts';
import { islandContours, islandPeak, lakeIsland, submergedCitySite } from '../../../src/engine/landform/island.ts';
import { lakeLevel } from '../../../src/engine/landform/valleys.ts';
import { paceOf, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { punts } from '../banks054/stops.ts';

test('鏡湖外岸不變，扣除島面積後，等高線與行走地形相合', () => {
  const world = realm(), { elevation } = heights();
  function area(ring: readonly Pt[]) {
    const sum = ring.reduce((s, [x, y], i) => {
      const [a, b] = ring.at(i - 1)!;
      return s + a * y - b * x;
    }, 0);
    return Math.abs(sum) * world.k.geo.kmPerUnit ** 2 / 2;
  }
  const lake = area(world.rivers.lines.at(-1)!);
  expect(lake).toBeCloseTo(404.3, 1);
  expect(area(lakeIsland)).toBeCloseTo(.57, 2);
  expect(lake - area(lakeIsland)).toBeCloseTo(404, 0);
  expect(elevation(...islandPeak)).toBeCloseTo(68);
  expect(islandContours.map(c => c.meters)).toEqual([40, 50, 60]);
  for (const { meters, points } of [{ meters: lakeLevel, points: lakeIsland }, ...islandContours]) {
    for (const [i, p] of points.entries()) {
      const [a, b] = points.at(i - 1)!;
      const mid: Pt = [(p[0] + a) / 2, (p[1] + b) / 2];
      expect(elevation(...mid)).toBeCloseTo(meters, 6);
      expect(world.isLake(...mid)).toBe(false);
      expect(paceOf(world.ground(...mid))).toBe(0);
    }
  }
});

test('湖心島四周有水，沒有船路或入口，舊位置可退回道路', () => {
  const world = realm(), [x, y] = islandPeak;
  expect(world.isLand(x, y)).toBe(true);
  expect(world.ground(x, y)).toBe('^');
  expect(world.dryLand(x, y)).toBe(false);
  expect(paceOf(world.ground(...world.settle(x, y)))).toBeGreaterThan(0);
  for (const [a, b] of lakeIsland) {
    expect(world.roads.near(a, b, 8)).toBeNull();
    expect(world.trails.near(a, b, 8)).toBeNull();
    const water: Pt = [a + (a - x) * .1, b + (b - y) * .1];
    expect(world.isLake(...water)).toBe(true);
    expect(world.ground(...water)).toBe('~');
    expect(heights().elevation(...water)).toBe(lakeLevel);
  }
  for (const [a, b] of [...punts, submergedCitySite, [285, 1045] as const]) {
    expect(world.isLake(a, b)).toBe(true);
    expect(world.ground(a, b)).toBe('~');
    expect(heights().elevation(a, b)).toBeCloseTo(lakeLevel);
  }
});
