import { test, expect } from 'bun:test';
import { roadFrame } from './frame.ts';
import { lens, stops, objectScale } from '../scale.ts';
import { branches, roadY } from '../route.ts';
import { roadFile } from '../../../../src/ui/road/art.ts';
import { readFileSync } from 'node:fs';

/** 實際 WebP 畫布高決定比例，原稿換過也要重新驗。 */
function imageHeight(path: string) {
  const b = readFileSync(path);
  switch (b.toString('ascii', 12, 16)) {
    case 'VP8X': return b.readUIntLE(27, 3) + 1;
    case 'VP8L': return ((b.readUInt32LE(21) >>> 14) & 16383) + 1;
    case 'VP8 ': return b.readUInt16LE(28) & 16383;
    default: throw new Error('讀不到圖高 ' + path);
  }
}
const phones = [
  { width: 320, height: 568, ceiling: 121, floor: 334 },
  { width: 390, height: 844, ceiling: 135, floor: 566 },
];
test('五境二十站進站看得到屋頂，回到大道恢復共用尺標', () => {
  for (const phone of phones) for (const row of stops) for (const [key] of row) {
    const h = imageHeight(roadFile(key)), tower = h * objectScale(key, h);
    const { zoom, feet } = roadFrame(phone, 0, tower, 0);
    expect(feet - (tower + 76) * zoom).toBeGreaterThan(phone.ceiling);
    expect(feet + 59 * zoom).toBeLessThan(phone.floor);
    expect(roadFrame(phone, 700, tower, 0).zoom).toBe(lens(phone.width, phone.height));
  }
});
test('五十處岔路，名牌與接地點在兩組操作欄之間', () => {
  for (const phone of phones) for (const r of stops.keys()) for (const p of branches(r)) {
    const { zoom, feet } = roadFrame(phone, Math.abs(p.x - 8000 * Math.round(p.x / 8000)), 360, p.y - roadY(r,p.x));
    expect(feet - (128 * .94 + 52) * zoom).toBeGreaterThan(phone.ceiling + 37);
    expect(feet + 24 * zoom).toBeLessThan(phone.floor);
  }
});
