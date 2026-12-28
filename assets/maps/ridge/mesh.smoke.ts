import { test, expect } from 'bun:test';
import { cells, indices, onMesh, paving, step, stride, tile, vertices } from './mesh.ts';
import { ground, route } from './route.ts';

test('相鄰山坡共邊位置、材質和光線一致，索引可用 16 位元', () => {
  const a = vertices(27648, 34944), b = vertices(27648 + tile, 34944);
  const c = vertices(27648, 34944 + tile);
  const row = (cells + 1) * stride;
  expect(a.slice(-row)).toEqual(c.slice(0, row));
  for (let y = 0; y <= cells; y++) {
    const i = y * row;
    expect(a.slice(i + row - stride, i + row)).toEqual(b.slice(i, i + stride));
  }
  expect(Math.max(...indices())).toEqual(a.length / stride - 1);
  expect(indices().length).toBe(cells ** 2 * 6);
});
test('腳點依三角面插值，兩個站口接上鋪面', () => {
  for (const s of [0, route.length]) {
    const { x, y } = route.at(s);
    expect(paving(x, y)).toBeLessThan(0);
  }
  for (let s = 0; s < route.length; s += 127) {
    const p = route.at(s), x = Math.floor(p.x / step) * step, y = Math.floor(p.y / step) * step;
    expect(onMesh(x, y)).toBe(ground(x, y));
    expect(onMesh(x + step / 2, y + step / 2)).toBeCloseTo((ground(x + step, y) + ground(x, y + step)) / 2, 6);
  }
});
