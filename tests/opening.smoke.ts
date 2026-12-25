/** Smoke：開場動畫的分鏡（docs/opening.md） */
import { expect, test } from 'bun:test';
import { SHOTS } from '../src/ui/Opening.tsx';

test('開場半分鐘出頭，每格的字都在換格之前浮出來', () => {
  const total = SHOTS.reduce((n, s) => n + s.secs, 0);
  expect(total).toBeGreaterThan(20); expect(total).toBeLessThan(40);
  for (const s of SHOTS) { expect(s.image).not.toBe(''); for (const w of s.words ?? []) expect(w.at).toBeLessThan(s.secs - 1); }
});
test('取景永遠蓋滿畫面，9:16 到 9:21 的手機都不會露出黑邊', () => {
  for (const s of SHOTS.filter((e) => e.id !== 'egg')) for (const [x, y, zoom] of [s.from, s.to]) for (const phone of [9 / 16, 9 / 21]) {
    // 圖的寬高比約 1.5，高度等於畫面高的 zoom 倍；(x, y) 落在畫面 (50%, 46%)
    const wide = 1.5 * zoom / phone;
    expect(x * wide).toBeGreaterThanOrEqual(0.5); expect((1 - x) * wide).toBeGreaterThanOrEqual(0.5);
    expect(y * zoom).toBeGreaterThanOrEqual(0.46); expect((1 - y) * zoom).toBeGreaterThanOrEqual(0.54);
  }
});
