import { expect, test } from 'bun:test';
import { length, SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { edge, gates, ground, route } from './route.ts';

test('從長明城繞城向北，沿正式帶路的每個路點抵達石磨鎮', () => {
  const world = realm(), end = world.k.regions[0]!.stops[0]!.at;
  const path = [...world.route(world.k.center.at, end), end];
  expect(route.length).toBeCloseTo(length(path) * SCALE, 6);
  let walked = 0;
  for (let i = 0; i < path.length; i++) {
    const p = path[i]!;
    if (i) walked += length([path[i - 1]!, p]) * SCALE;
    const { x, y, dx, dy } = route.at(walked);
    expect(x).toBeCloseTo(p[0] * SCALE, 6);
    expect(y).toBeCloseTo(p[1] * SCALE, 6);
    expect(Math.hypot(dx, dy)).toBeCloseTo(1, 6);
    expect(edge(x, y)).toBeLessThan(2);
  }
  expect(route.at(-10)).toEqual(route.at(0));
  expect(route.at(route.length + 10)).toEqual(route.at(route.length));
});

test('門前與兩側牆基等高，沿路有坡且投影不折返', () => {
  for (const [i, gate] of gates.entries()) {
    const at = route.at(i * route.length);
    const z = ground(at.x, at.y);
    for (const dx of [-.5, 0, .5]) for (const dy of [-45, 0, 45])
      expect(ground(gate.x + gate.width * dx, gate.y + dy)).toBe(z);
  }
  let peak = 0, maxRise = 0, maxStep = 0;
  for (let s = 0; s < route.length; s += 8) {
    const { x, y } = route.at(s);
    const before = route.at(s - 8);
    maxStep = Math.max(maxStep, Math.abs(ground(x, y) - ground(before.x, before.y)));
    for (let dx = -768; dx <= 768; dx += 32) {
      const z = ground(x + dx, y);
      peak = Math.max(peak, z - ground(x, y));
      maxRise = Math.max(maxRise, ground(x + dx, y + 1) - z);
    }
  }
  expect(peak).toBeGreaterThan(80);
  expect(maxStep / 8).toBeLessThan(.2);
  expect(maxRise * .785).toBeLessThan(.62);
});

test('跨越分塊邊界時，岔路和主線距離與正式路網相同', () => {
  const r = realm();
  let worst = 0;
  for (let s = 0; s < route.length; s += 128) {
    const p = route.at(s);
    for (let offset = -5; offset <= 5; offset++) for (const d of [-.01, .01]) {
      const x = (Math.round(p.x / 128) + offset) * 128 + d, y = Math.round(p.y / 128) * 128 - d;
      const expected = Math.min(...[r.roads, r.trails].map(l => l.near(x / SCALE, y / SCALE, 20)?.d ?? 20));
      worst = Math.max(worst, Math.abs(edge(x, y) - expected * SCALE));
    }
  }
  expect(worst).toBeLessThan(1e-6);
});
