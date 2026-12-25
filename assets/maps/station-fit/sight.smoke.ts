import { expect, test } from 'bun:test';
import { overlaps, sill } from './sight.ts';

const gate = { x: 0, y: 0, depth: -sill('relief-castle', 455), displayWidth: 620, displayHeight: 455, originY: .97 };
const behind = (x: number, y: number) => overlaps(gate, { x, y, depth: y }, 16);

test('長明城門前石階不擋人，進入牆後才補畫', () => {
  expect(behind(-130, -45)).toBe(false);
  expect(behind(-130, -55)).toBe(true);
  expect(behind(0, -173)).toBe(true);
  expect(behind(-340, -130)).toBe(false);
  expect(behind(0, -460)).toBe(false);
});
test('樹與一般建物仍以腳下為界，貼地的坡面設上限', () => {
  expect(sill('camphor', 300)).toBe(0);
  expect(sill('relief-glass-lake', 800)).toBe(32);
  expect(sill('st-oldest-tree', 600)).toBe(20);
});
