import { expect, test } from 'bun:test';
import { SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { LOOK } from '../../../src/ui/world/land-art.ts';
import { boroughs } from '../boroughs/index.ts';
import { setback } from '../station-fit/verge.ts';
import { contour, footing, slopes } from './soil.ts';

test('地面重畫與相鄰圖塊的重疊像素完全一致，包括負座標', () => {
  function tile(x: number, y: number) {
    let data!: Uint8ClampedArray, n = 0;
    const g = { save() {}, restore() {}, drawImage() {} } as unknown as CanvasRenderingContext2D;
    const canvas = { getContext: () => ({
      createImageData(w: number, h: number) { n = w; data = new Uint8ClampedArray(w * h * 4); return { data }; },
      putImageData() {},
    }) } as unknown as HTMLCanvasElement;
    slopes(g, canvas, x, y, 512);
    return Array.from({ length: n }, (_, i) => data.slice(i * n * 4, (i + 1) * n * 4));
  }
  const a = tile(-512, 0), right = tile(0, 0), down = tile(-512, 512);
  expect(a).toEqual(tile(-512, 0));
  expect(a.slice(-3)).toEqual(down.slice(0, 3));
  a.forEach((row, i) => expect(row.slice(-12)).toEqual(right[i]!.slice(0, 12)));
  expect(contour(1, 1)).not.toBe(contour(256, 256));
});

test('十四處聚落的屋腳植被避開門口、車道與水面', () => {
  const r = realm();
  let plants = 0;
  for (const [name, b] of Object.entries(boroughs)) {
    const s = r.stops.find(stop => stop.name === name)!;
    const x = s.at[0] * SCALE, y = s.at[1] * SCALE;
    const [u, v] = setback(r, x, y, b.width, b.height, !r.isLand(...s.at));
    const doorX = u + b.dx;
    footing({ x, y, doorX, doorY: v + b.dy, base: { x: u, y: v, width: b.width } }, r,
      LOOK[r.biomeAt(...s.at, .5)]!, () => {}, (_, px, py, w) => {
        ++plants;
        expect(Math.abs(px - doorX) - w / 2, name).toBeGreaterThan(24);
        expect(r.dryLand(px / SCALE, py / SCALE, .35), name).toBe(true);
        expect(r.verge(px / SCALE, py / SCALE, 2), name).toBeGreaterThan(w / (2 * SCALE));
      });
  }
  expect(plants).toBeGreaterThan(50);
});
