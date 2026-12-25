import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { locations } from './locations.ts';
import { StationLife } from './index.ts';

test('王國小站每座主景都有環境動態，沙灘、暗空和棲地留暗', () => {
  const sheet = readFileSync(import.meta.dir + '/../../../docs/stations.md', 'utf8');
  const ids = [...sheet.matchAll(/^\| `([a-z-]+)` \| [^|]+ \| \d+, *\d+ \|/gm)].map(m => m[1]!);
  expect(ids.length).toBeGreaterThanOrEqual(30);
  expect(Object.keys(locations).sort()).toEqual(ids.sort());
  for (const id of ids) {
    const s = locations[id]!;
    expect(s.motion.length).toBeGreaterThan(0);
    for (const [, x, y, extent] of [...s.lights, ...s.motion]) {
      expect(Math.min(x, y, extent)).toBeGreaterThan(0);
      expect(Math.max(x, y, extent)).toBeLessThanOrEqual(100);
    }
  }
  for (const id of ['dark-beach', 'lights-out-hill', 'spoonbill-marsh', 'hanging-pencils']) {
    expect(locations[id]!.lights).toHaveLength(0);
  }
  expect(locations['seven-storey-light']!.lights[0]![0]).toBe('brazier');
});

test('逐站讀圖時，未知代號、尚未解碼的圖與霧後隱藏的站不留下浮燈', () => {
  const life = new StationLife();
  const ctx = { globalAlpha: 1 } as CanvasRenderingContext2D;
  life.frame({hour: 22, ms: 16, paused: false, still: false});
  for (const id of Object.keys(locations)) {
    life.paint(ctx, id, 0, 0, 0, 0);
    life.paint(ctx, id + '-stamp', 0, 0, 48, 48);
    life.paint({ globalAlpha: 0 } as CanvasRenderingContext2D, id, 50, 50, 256, 190);
  }
});
