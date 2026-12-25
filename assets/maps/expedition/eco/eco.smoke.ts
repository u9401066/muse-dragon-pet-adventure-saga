import { expect, test } from 'bun:test';
import { butterflies, drizzle, frame, soar } from './air.ts';
import { afloat, parr } from './water.ts';

/** 模擬慢手機，檢查所有動態圖層不污染隨後的迷霧、路標和人物。 */
test('五境連續掉幀、暫停、恢復流暢與切換減少動態', () => {
  let depth = 0, icons = 0, lines = 0;
  const noop = () => {};
  const g = {
    save() { depth++; }, restore() { depth--; }, translate: noop, rotate: noop, scale: noop,
    ellipse: noop, arc: noop, beginPath: noop, moveTo: noop, lineTo: noop, quadraticCurveTo: noop,
    fill: noop, stroke() { lines++; }, clip: noop, rect: noop, fillRect: noop, drawImage() { icons++; },
  } as unknown as CanvasRenderingContext2D;
  const img = { naturalWidth: 384, naturalHeight: 384 } as HTMLImageElement;
  const paint = (now: number, still = false) => {
    const stamp = frame(g, still, 'auto', now);
    const {time, low} = stamp;
    parr(g, 120, 10, time, low);
    butterflies(g, 0, 1500, time, low);
    soar(g, 0, 700, time, low);
    for (const r of [1, 3, 4]) {
      if (!still) drizzle(g, r, 0, 650, 420, 756, time, low);
      const water = { 'boat-side':img, otter:img, whale:img };
      afloat(g, r, 0, 700, 420, 756, water, () => .62, () => r === 3 ? 2000 : 350, time, low);
      // 非必要素材離線時不能丟出例外。
      afloat(g, r, 0, 700, 420, 756, {}, () => .62, () => 350, time, low);
    }
    expect(depth).toBe(0);
    return stamp;
  };
  expect(paint(0).low).toBeFalse();
  for (let i=1; i<=25; i++) paint(i*40);
  const slow = paint(1040);
  expect(slow.low).toBeTrue();
  expect(paint(1040+60000).time).toBe(slow.time);
  expect(paint(61056,true)).toEqual(paint(61100,true));
  for(let i=1; i<=200; i++) paint(61100+i*16);
  expect(paint(64316).low).toBeFalse();
  expect(icons).toBeGreaterThan(0);
  expect(lines).toBeGreaterThan(0);
});
