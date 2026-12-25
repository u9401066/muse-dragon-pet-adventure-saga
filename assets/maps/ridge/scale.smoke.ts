import { expect, test } from 'bun:test';
import { mapKm, stageMetres, travel } from './scale.ts';
test('世界地理與角色模型各用自己的比例尺，試走不更動王國的里程', () => {
  expect([travel.widthKm, travel.heightKm]).toEqual([300, 420]);
  expect([travel.widthM, travel.heightM]).toEqual([1800, 2520]);
  expect(mapKm(48)).toBe(.25);
  expect(stageMetres(48)).toBe(1.5);
  expect(travel.roadKm).toBeCloseTo(48.077, 3);
  expect(travel.roadM).toBeCloseTo(288.46, 2);
});
