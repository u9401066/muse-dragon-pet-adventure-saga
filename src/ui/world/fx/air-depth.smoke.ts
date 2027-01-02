import { expect, test } from 'bun:test';
import { AirDepth } from './air-depth.ts';

test('近霧隨鏡頭移動，原地縮放和折返後仍對齊，降級不跳相位', () => {
  const air = new AirDepth(), same = air.shift;
  air.place(100, 200, 200, 400, false);
  expect(same).toEqual([0, 0]);
  air.place(100, 200, 200, 400, true);
  const start = [...same];
  air.place(150, 300, 100, 200, true);
  expect(same).toEqual(start);
  air.place(200, 300, 200, 400, true);
  expect(same[0]! - start[0]!).toBeCloseTo(5.5);
  expect(same[1]! - start[1]!).toBeCloseTo(2.3);
  air.place(100, 200, 200, 400, true);
  air.place(-100, -200, 200, 400, false);
  expect(air.shift).toBe(same);
  expect(same).toEqual(start);
});
