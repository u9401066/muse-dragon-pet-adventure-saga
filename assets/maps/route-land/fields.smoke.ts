import { expect, test } from 'bun:test';
import { SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { cultivated, plotsAt } from './fields.ts';
import { route, routeWeight } from './route.ts';

const world = realm(), fields = plotsAt(world, 0, 0, 60000);
test('示範段依照北城門繞路、田野與港道的實際路心，不延伸到下一站', () => {
  for (const line of route(world).lines) for (const [u, v] of line) {
    expect(routeWeight(world, u * SCALE, v * SCALE)).toBe(1);
    expect(cultivated(fields, u * SCALE, v * SCALE)).toBe(false);
  }
  for (const [u, v] of [[575, 632], [600, 800], [590, 1105]] as const) expect(routeWeight(world, u * SCALE, v * SCALE)).toBe(1);
  for (const region of world.k.regions) for (const stop of region.stops.slice(1))
    expect(routeWeight(world, stop.at[0] * SCALE, stop.at[1] * SCALE)).toBe(0);
  const [x, y] = route(world).lines[1]![110]!;
  const fade = [8, 9, 10, 11, 12, 13, 14].map(d => routeWeight(world, (x + d) * SCALE, y * SCALE));
  expect(fade[0]).toBe(1);
  expect(fade[2]).toBeGreaterThan(0);
  expect(fade[2]).toBeLessThan(1);
  expect(fade.at(-1)).toBe(0);
  expect(fade).toEqual([...fade].sort((a, b) => b - a));
});

test('麥田、茶園和岩棚的完整占地避開道路、河道、海面、站口與城鎮，跨圖塊共用同一片田', () => {
  expect(new Set(fields.map(f => f.kind))).toEqual(new Set(['tea','wheat','coast']));
  expect(fields.filter(p=>p.kind==='wheat')).toHaveLength(29);
  expect(fields.filter(p=>p.kind==='tea')).toHaveLength(21);
  for (const p of fields) {
    const { x, y, rx, ry } = p;
    expect(routeWeight(world, x, y)).toBeGreaterThan(0);
    for (const a of [-rx - 15, 0, rx + 15]) for (const b of [-ry - 35, 0, ry + 35]) {
      const u = (x + a) / SCALE, v = (y + b) / SCALE;
      expect(world.dryLand(u, v)).toBe(true);
      expect(world.verge(u, v)).toBeGreaterThan(0);
      expect(world.stops.every(s => Math.hypot(u - s.at[0], v - s.at[1]) > 7)).toBe(true);
      expect(world.stations.every(s => Math.hypot(u - s.at[0], v - s.at[1]) > 5)).toBe(true);
      expect(plotsAt(world, Math.floor(u * SCALE / 512) * 512, Math.floor(v * SCALE / 512) * 512, 512)).toContain(p);
    }
  }
});
