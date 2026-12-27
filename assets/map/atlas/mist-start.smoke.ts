import { expect, test } from 'bun:test';
import { Mist, prepareMist, FOG } from './Mist.ts';

test('交錯預備霧圖不會外洩足跡，復訪與同步讀檔相同', async () => {
  const width = 157, height = 179;
  const page = () => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });
  const original = page(), other = page(), first = new Mist(original);
  const work = prepareMist([width, height], FOG);
  const early = new Mist(other);
  await work;
  const paper = page(), warmed = new Mist(paper);
  expect(paper.data).toEqual(original.data);
  expect(warmed.fringe).toEqual(first.fringe);
  for (const fog of [first, warmed, early]) {
    fog.clear(0, 0, 12);
    fog.clear(107.5, 82, 25);
    fog.clear(width - 1, height + 1, 36);
  }
  expect(paper.data).toEqual(original.data);
  expect(other.data).toEqual(original.data);
  new Mist(other, true);
  expect(other.data).toEqual(original.data);
  const fresh = page();
  new Mist(fresh);
  expect(fresh.data[3]).toBeGreaterThan(0);
  expect(original.data[3]).toBe(0);
});
