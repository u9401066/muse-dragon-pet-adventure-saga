import { expect, test } from 'bun:test';
import { visibleBox } from './usable.ts';

test('鍵盤與捲動偏移限制在畫面內，收起、縮放或轉向時清掉舊值', () => {
  const v = { height: 375.5, scale: 1, offsetTop: 100 };
  expect(visibleBox(750, v)).toEqual({ h: 375, y: 100 });
  expect(visibleBox(750, { ...v, offsetTop: 500 })).toEqual({ h: 375, y: 375 });
  expect(visibleBox(750, { ...v, offsetTop: -10 })).toEqual({ h: 375, y: 0 });
  expect(visibleBox(750, { ...v, scale: 2 })).toBeNull();
  expect(visibleBox(750, { ...v, height: 749.5 })).toBeNull();
  expect(visibleBox(360, v)).toBeNull();
});
