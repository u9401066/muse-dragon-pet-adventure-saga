import { expect, test } from 'bun:test';
import { SCALE, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { zoneById } from '../../../src/ui/content.ts';
import { route, routeWeight } from '../../maps/route-land/route.ts';
import { daylight } from '../daylight/sun.ts';
import { pieces } from './dress.ts';
import { cast, ShadowBudget } from './shadows.ts';
import { Relief } from './relief.ts';

const r = realm().retreat(4);
const land = new Relief(r, 512, routeWeight);

test('沿路走可由長明城到石磨鎮，折返後一路抵達三燈港，沿途投影保持前後順序', () => {
  const towns: Pt[] = [[600, 800], [575, 632], [590, 1105]];
  for (const [u,v] of towns) expect(land.lift(u * SCALE, v * SCALE)).toBe(0);
  for (let i = 1; i < towns.length; i++) {
    const start = towns[i-1]!, dest = towns[i]!;
    let [x,y] = start, highest = 0, minStep = Infinity, steps = 0;
    const way = r.route(start, dest).filter((_, n) => n % 2 === 0);
    expect(way.length).toBeGreaterThan(50);
    for (const [a,b] of [...way, dest]) {
      for (let n = 0; n < 200; n++) {
        const d = Math.hypot(a - x, b - y);
        if (d < .55) break;
        ({ x, y } = r.step(x, y, (a-x) * .12/d, (b-y) * .12/d));
        const h = land.lift(x * SCALE, y * SCALE);
        highest = Math.max(highest, h);
        minStep = Math.min(minStep, 1 + h - land.lift(x * SCALE, y * SCALE + 1));
        steps++;
      }
    }
    expect(steps).toBeGreaterThan(500);
    expect(Math.hypot(x - dest[0], y - dest[1])).toBeLessThan(.55);
    expect(highest).toBeGreaterThan(10);
    expect(highest).toBeLessThanOrEqual(21);
    expect(minStep).toBeGreaterThan(.6);
  }
});

test('圖塊接縫平順，路外與站口不抬高', () => {
  for (const line of route(r).lines) for (const [u, v] of line) {
    const x = Math.round(u * SCALE / 512) * 512, y = v * SCALE;
    expect(land.lift(x, Math.round(y / 512) * 512)).toBe(0);
    expect(Math.abs(land.lift(x - .01, y) - land.lift(x + .01, y))).toBeLessThan(.01);
    expect(land.lift(x + 100 * SCALE, y)).toBe(0);
  }
  for (const stop of r.stops) expect(land.lift(stop.at[0] * SCALE, stop.at[1] * SCALE)).toBe(0);
});

test('日影早晚反向，午間縮短，入夜不重複疊影', () => {
  for (const kind of ['team','folk','tree','house','verge'] as const) {
    const a = cast(daylight(7), kind), b = cast(daylight(17), kind);
    expect(a.bend).toBe(-b.bend);
    expect(a.reach).toBeGreaterThan(cast(daylight(12), kind).reach);
    expect(cast(daylight(23), kind).opacity).toBe(0);
  }
});

test('三城 33 件小景不占用 NPC、寶箱與互動道具的格子', () => {
  expect(Object.values(pieces).flat()).toHaveLength(33);
  for (const [id, layout] of Object.entries(pieces)) {
    const zone = zoneById(id);
    for (const [,x,y] of layout) {
      expect(zone.rows[Math.floor(y)]?.[Math.floor(x)]).toBeDefined();
      for (const obj of zone.objects) {
        if (obj.size) continue;
        expect(Math.hypot(obj.at[0]+.5-x, obj.at[1]+.5-y)).toBeGreaterThan(.8);
      }
    }
  }
});

test('持續掉幀時逐漸收起背景投影，30 fps 不閃爍，恢復後淡入', () => {
  const budget = new ShadowBudget();
  const advance = (frames: number, dt: number) => {
    for (let i = 0; i < frames; i++) budget.tick(dt);
  };
  advance(150, 1000 / 30);
  advance(1, 1200);
  expect(budget.scenery).toBe(1);
  advance(32, 50);
  expect(budget.scenery).toBe(0);
  advance(150, 1000 / 30);
  expect(budget.scenery).toBe(0);
  advance(130, 16);
  expect(budget.scenery).toBeGreaterThan(0);
  expect(budget.scenery).toBeLessThan(1);
  advance(80, 16);
  expect(budget.scenery).toBe(1);
});
