import { expect, test } from 'bun:test';
import { realm } from '../../../src/ui/realm.ts';
import { Lines, type Pt, SCALE } from '../../../src/engine/realm.ts';
import { framing, stationFrames, widthOf } from './frame.ts';
import { stops } from './measure.ts';
import { sizes } from './sizes.ts';
import { setback } from './verge.ts';

test('三十站有兩件小物，主景與隊伍在手機直幅內，走遠後恢復原鏡頭', () => {
  const r = realm();
  expect(r.stations.length).toBe(30);
  for (const s of r.stations) {
    expect(stops[s.id]!.items.length).toBe(2);
    const key = 'st-' + s.id;
    const [a, b] = stationFrames[key] ?? sizes[key]!;
    const x = s.at[0] * SCALE, y = s.at[1] * SCALE, w = widthOf(s.id), h = b * w / a;
    const [u, v] = s.isle ? [s.isle[0] * SCALE, s.isle[1] * SCALE + 60] : setback(r, x, y, w, h, false);
    const gate = { at: { x, y }, x: u, y: v, width: w, height: h };
    if (stationFrames[key]) {
      const [pixels, rows] = sizes[key]!;
      expect(Math.abs(rows - pixels * b / a), s.name).toBeLessThan(.5);
      const need = framing(x, y, 480, 1024, gate).zoom * 2;
      expect(pixels, s.name).toBeGreaterThanOrEqual(w * need);
      expect(rows, s.name).toBeGreaterThanOrEqual(h * need);
    }
    for (const [width, height] of [[320, 568], [390, 844]] as const) {
      const f = framing(x, y, width, height, gate);
      const left = width / 2 + (u - x - w / 2 + f.dx) * f.zoom;
      const top = height / 2 + (v - y - .97 * h + f.dy) * f.zoom;
      expect(left, s.name).toBeGreaterThan(0);
      expect(left + w * f.zoom, s.name).toBeLessThan(width);
      expect(top, s.name).toBeGreaterThan(0);
      expect(top + h * f.zoom, s.name).toBeLessThan(height);
      expect(width / 2 - Math.abs(f.dx * f.zoom), s.name).toBeGreaterThan(20);
      expect(framing(x + 500, y, width, height, gate)).toEqual(framing(x, y, width, height));
    }
  }
});

test('長路跨段處不漏掉橫穿門前的道路，同分仍先選西側', () => {
  // 第 33 段的兩端都離屋子很遠，但路從中間穿過，必須一起檢查。
  const west: Pt[] = Array.from({ length: 33 }, (_, i) => [i - 62, -2]);
  const map = (road: Pt[]) => Object.assign(Object.create(realm()), { roads: new Lines([road]), trails: new Lines([]) });
  expect(setback(map(west), 0, 0, 160, 150, true)).toEqual([0, -80]);
  expect(setback(map([...west, [30, -2]]), 0, 0, 160, 150, true)).toEqual([0, -160]);
  expect(setback(map([[0, -30], [0, 30]]), 0, 0, 160, 150, true)).toEqual([-144, -32]);
});
