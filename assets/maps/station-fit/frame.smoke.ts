import { expect, test } from 'bun:test';
import { realm } from '../../../src/ui/realm.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { framing, widthOf } from './frame.ts';
import { stops } from './measure.ts';
import { sizes } from './sizes.ts';
import { setback } from './verge.ts';

test('三十站有兩件小物，主景與隊伍在手機直幅內，走遠後恢復原鏡頭', () => {
  const r = realm();
  expect(r.stations.length).toBe(30);
  for (const s of r.stations) {
    expect(stops[s.id]!.items.length).toBe(2);
    const [a, b] = sizes['st-' + s.id]!;
    const x = s.at[0] * SCALE, y = s.at[1] * SCALE, w = widthOf(s.id), h = b * w / a;
    const [u, v] = s.isle ? [s.isle[0] * SCALE, s.isle[1] * SCALE + 60] : setback(r, x, y, w, h, false);
    const gate = { at: { x, y }, x: u, y: v, width: w, height: h };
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
