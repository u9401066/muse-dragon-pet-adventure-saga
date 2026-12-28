import { expect, test } from 'bun:test';
import { pan } from './pan.ts';
import { elevation } from './mesh.ts';

test('平移快取與逐點投影重合，改鏡頭或移出範圍就重畫', () => {
  const old = { x: 1200, y: 80, z: 9, zoom: .7, w: 500, h: 960, sine: .62, cosine: Math.sqrt(1 - .62 ** 2) };
  const next = { ...old, x: 1185, y: 55, z: 21, w: 390, h: 844, zoom: .74 };
  const { k, left, top } = pan(old, next)!;
  for (const x of [1099, 1250]) for (const y of [-220, 166]) for (const z of [10, 60]) {
    expect(top + k * elevation(old, y, z)).toBeCloseTo(elevation(next, y, z), 7);
    expect(left + k * (old.w / 2 + (x - old.x) * old.zoom)).toBeCloseTo(next.w / 2 + (x - next.x) * next.zoom, 7);
  }
  for (const change of [{ y: 300 }, { x: 1700 }, { sine: .84 }, { zoom: .5 }])
    expect(pan(old, { ...next, ...change })).toBeUndefined();
});
