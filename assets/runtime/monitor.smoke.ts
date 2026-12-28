import { expect, test } from 'bun:test';
import { frameSummary, watchFrames } from './monitor.ts';
test('統計只計有記錄的間隔，讀取不改變環狀緩衝區', () => {
  const a = new Float64Array(900);
  expect(frameSummary(a).samples).toBe(0);
  a.fill(16.67,0,98); a[98]=80; a[99]=173.3;
  const before = a.slice();
  expect(frameSummary(a)).toEqual({samples:100,p95ms:16.7,p99ms:80,worstMs:173.3,over33ms:2,over50ms:2,over100ms:1});
  expect(a).toEqual(before);
  expect(watchFrames()).toBeUndefined();
});
