import { expect, test } from 'bun:test';
import { Lines, SCALE, type Pt } from '../../../src/engine/realm.ts';
import { spans } from './segments.ts';

test('彎路跨圖塊、重疊座標與不同步距，跳過遠端路段後取樣仍與全線一致', () => {
  const points: Pt[] = Array.from({ length: 100 }, (_, i) => [Math.sin(i/10)*40, i/2]);
  points[32] = points[31]!;
  const path = new Lines([points, points.slice(8).reverse()]);
  for (const gap of [10, 12, 34]) {
    const chunks = spans(path, gap);
    let c = 0;
    for (const line of path.lines) {
      let n = 0, rest = 0;
      for (let i = 1; i < line.length; i++) {
        if (i === chunks[c]?.first) {
          const chunk = chunks[c++]!;
          expect([chunk.n, chunk.rest]).toEqual([n, rest]);
        }
        const a = line[i - 1]!, b = line[i]!;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * SCALE;
        while (rest < len) { rest += gap; n++; }
        rest -= len;
      }
    }
    expect(c).toBe(chunks.length);
  }
});
