import { afterEach, expect, test } from 'bun:test';
import { pass, start, stop } from '../../../tests/kit/clock.ts';
import { Nap, SETTLE } from './nap.ts';

afterEach(start);
function stage(busy = () => false) {
  stop();
  const log: string[] = [];
  const loop = {
    running: true,
    sleep() { this.running = false; log.push('停'); },
    resetDelta() { log.push('歸零'); },
    wake() { this.running = true; log.push('走'); },
  };
  return { log, loop, nap: new Nap(loop, busy) };
}

test('封面預編期間不能停。編完、或只剩下載時停畫，下一次預編或進場立刻醒', async () => {
  let compiling = true;
  const { nap, loop, log } = stage(() => compiling);
  nap.cover(true); await pass(SETTLE + 1);
  expect(loop.running).toBe(true);
  compiling = false;
  nap.stir(); await pass(SETTLE + 1);
  expect(loop.running).toBe(false);
  await pass(10_000);
  expect(log).toEqual(['停']);
  nap.stir(); await pass(SETTLE + 1);
  nap.cover(false);
  expect(log).toEqual(['停', '歸零', '走', '停', '歸零', '走']);
});

test('背景的調整大小、天氣與圖像到齊合成一次喚醒。前景對話仍會停畫，關閉立即接回', async () => {
  const { nap, log } = stage();
  nap.cover(true); nap.visibility(true); nap.visibility(true);
  nap.stir(); nap.stir(1200); nap.stir();
  await pass(30_000);
  expect(log).toEqual(['停']);
  nap.visibility(false); nap.visibility(false);
  expect(log).toEqual(['停', '歸零', '走']);
  await pass(SETTLE + 1); nap.cover(false);
  expect(log).toEqual(['停', '歸零', '走', '停', '歸零', '走']);
});

test('換場切回前景不重畫舊地圖。背景換好後，新地圖回到前景立刻畫', () => {
  const { nap, log } = stage();
  nap.freeze(); nap.visibility(true); nap.visibility(false);
  expect(log).toEqual(['停']);
  nap.visibility(true); nap.stir();
  expect(log).toEqual(['停']);
  nap.visibility(false);
  expect(log).toEqual(['停', '歸零', '走']);
});

test('戰鬥只有在背景才停，切回畫面保持連續更新', async () => {
  const { nap, log } = stage(() => true);
  nap.cover(true); nap.visibility(true); nap.visibility(false);
  await pass(SETTLE + 1);
  expect(log).toEqual(['停', '歸零', '走']);
});
