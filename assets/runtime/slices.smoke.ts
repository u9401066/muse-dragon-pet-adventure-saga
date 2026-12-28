import { expect, test } from 'bun:test';
import { BUDGET, inSlices, MOST } from './slices.ts';

/** 假的時鐘：每做一項花 cost 毫秒，每讓出一次過 rest 毫秒 */
function desk(items: number, cost: number, rest: number) {
  let now = 0, done = 0, since = 0; const runs: number[] = [];
  const work = (function* () { for (let i = 0; i < items; i++) { now += cost; done++; yield; } })();
  const pause = async () => { runs.push(now - since); now += rest; since = now; };
  return { work, runs, pause, clock: () => now, get done() { return done; } };
}

test('換場前的工作分次做：做滿預算就讓出，每次最多超過一項的時間', async () => {
  const d = desk(20, 3, 2);
  expect(await inSlices(d.work, undefined, d)).toBe(true);
  expect(d.done).toBe(20);
  expect(d.runs.length).toBeGreaterThan(3);
  expect(Math.max(...d.runs)).toBeLessThan(BUDGET + 3);
});

test('手機慢到一格要一百毫秒，一次做久一點，仍不超過上限', async () => {
  const d = desk(60, 3, 100);
  expect(await inSlices(d.work, undefined, d)).toBe(true);
  expect(Math.max(...d.runs)).toBeGreaterThan(BUDGET + 3);
  expect(Math.max(...d.runs)).toBeLessThan(MOST + 3);
});

test('換了目的地就停手，出錯照樣傳出去', async () => {
  let live = true;
  const d = desk(20, 3, 2), pause = async () => { await d.pause(); if (d.runs.length === 2) live = false; };
  expect(await inSlices(d.work, () => live, { ...d, pause })).toBe(false);
  expect(d.done).toBeLessThan(10);
  await expect(inSlices((function* () { yield; throw new Error('畫到一半壞了'); })())).rejects.toThrow('畫到一半壞了');
});
