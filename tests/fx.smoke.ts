/** 畫面效果的開關與天色。畫面本身要用瀏覽器看，這裡只守住「跑不動就自己關、使用者選的不亂改」 */
import { expect, test } from 'bun:test';
import { able, lively, pace, rich, setRich } from '../src/ui/world/fx/level.ts';
import { skyOn } from '../src/ui/world/fx/water.ts';
import { daylight } from '../assets/map/daylight/sun.ts';

const frames = (n: number, fps: number) => { for (let i = 0; i < n; i++) pace(fps); };

test('自動：一直跑不順才關，偶爾卡一下不關，關了就不再忽亮忽暗', () => {
  setRich('auto');
  expect(rich()).toBe('auto');
  for (let i = 0; i < 20; i++) { frames(20, 25); frames(1, 60); }
  expect(lively()).toBe(true);
  frames(60, 25);
  expect(lively()).toBe(false);
  frames(500, 60);
  expect(lively()).toBe(false);
  setRich('auto');
  expect(lively()).toBe(true);
});

test('自己選的華麗或省電，不會被自動改掉', () => {
  setRich('full'); frames(200, 12); expect(lively()).toBe(true);
  setRich('plain'); frames(200, 60); expect(lively()).toBe(false);
  setRich('auto');
});

test('沒有 WebGL 就走手繪版', () => {
  const scene = (renderer: object) => ({ sys: { renderer } }) as unknown as Parameters<typeof able>[0];
  expect(able(scene({}))).toBe(false);
  expect(able(scene({ gl: {} }))).toBe(true);
});

test('水面映的天色一整天都在範圍內，夜裡比白天暗', () => {
  const sum = (h: number) => skyOn(daylight(h)).reduce((a, b) => a + b);
  for (let h = 0; h < 24; h += .5) for (const v of skyOn(daylight(h))) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(1); }
  expect(sum(23)).toBeLessThan(sum(12));
});
