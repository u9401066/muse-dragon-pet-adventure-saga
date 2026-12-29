import { expect, test } from 'bun:test';
import { roads } from '../../../docs/roads080/routes.json';
import { sample } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { habitatMix, pickPlant } from './mix.ts';

const world = realm();

test('低地溪岸有林蔭和蕨草，河口保留兩岸與海邊的地貌', () => {
  const bank = habitatMix(world, 340, 702, 'first');
  expect(Math.min(bank.weights.森林, bank.weights.河岸)).toBeGreaterThan(.7);
  expect(Math.min(bank.plants.fern, bank.plants.camphor)).toBeGreaterThan(.4);
  const low = pickPlant(bank, 'low', sample(340, 702, 11));
  expect(low).toBeDefined();
  const { weights } = habitatMix(world, 629, 1121);
  expect(Math.min(weights.海岸, weights.河岸, weights.河口)).toBeGreaterThan(.7);
  expect(pickPlant(habitatMix(world, 340, 702), 'low', sample(340, 702, 11))).toBe(low);
});

test('從湯匙鳥澤走出半公里，溼地和泥地逐步退去', () => {
  const wet = habitatMix(world, 288, 1178);
  expect(wet.weights.溼地).toBeGreaterThan(.9);
  expect(wet.plants.reed).toBeGreaterThan(.8);
  let before = wet;
  for (let i = 1; i <= 20; i++) {
    const next = habitatMix(world, 288 + i / 10, 1178);
    for (const change of [before.weights.溼地 - next.weights.溼地, before.ground.mud - next.ground.mud]) {
      expect(change).toBeGreaterThanOrEqual(0);
      expect(change).toBeLessThan(.12);
    }
    before = next;
  }
  expect(before.weights.溼地).toBeLessThan(.1);
  expect(before.ground.mud).toBeLessThan(.1);
});

test('海上、冰斗湖心與湖岸水面都不放草木，跨季節重訪同一地磚會換雪景', () => {
  for (const [x, y] of [[592.13, 1123.24], [768, 378], [768, 375.5]] as const) {
    expect(!world.isLand(x, y) || world.isLake(x, y)).toBe(true);
    const water = habitatMix(world, x, y);
    expect(water.density + water.lush).toBe(0);
    expect(pickPlant(water, 'tree', .3)).toBeUndefined();
    expect(pickPlant(water, 'low', .8)).toBeUndefined();
  }
  const summer = habitatMix(world, 735, 470, 'summer');
  const winter = habitatMix(world, 735, 470, 'winter');
  expect(summer.plants.fir).toBeGreaterThan(.3);
  expect(winter.plants['fir-snow']).toBeCloseTo(summer.plants.fir);
  expect(winter.plants.fir).toBe(0);
  const story = habitatMix(world, 392, 755, 'summer', 1);
  expect(story.ground.snow).toBe(1);
  expect(story.plants.fern).toBe(0);
  expect(habitatMix(world, 392, 755, 'summer').plants.fern).toBeGreaterThan(0);
});

test('各段路的起點、途中和終點地色合計為一，撞月樹不下到低海拔', () => {
  expect(habitatMix(world, 560, 300).plants.taiwania).toBeGreaterThan(.3);
  for (const { pts } of roads) for (const i of [0, Math.floor(pts.length / 2), pts.length - 1]) {
    const [x, y] = pts[i]!;
    const m = habitatMix(world, x!, y!);
    const values = [m.density, m.lush, ...Object.values(m.weights), ...Object.values(m.plants), ...Object.values(m.ground)];
    expect(values.every(v => v >= 0 && v <= 1)).toBe(true);
    expect(Object.values(m.ground).reduce((a, b) => a + b)).toBeCloseTo(1, 8);
    if (m.elevation < 1500) expect(m.plants.taiwania).toBe(0);
  }
});
