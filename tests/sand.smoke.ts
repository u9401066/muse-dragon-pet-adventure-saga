/** 沙盤〈水往哪裡流〉（docs/sand.md）：水不會多也不會少、往低處流、滿了會溢出、同樣的操作有同樣的結果；挑戰要動手才過得了 */
import { describe, expect, test } from 'bun:test';
import { contours, drain, lakes } from '../src/engine/sand/drain.ts';
import { advance, begin, fromLand, inTray, shower, taskOf, TASKS, type Id, type Run } from '../src/engine/sand/tasks.ts';
import { at, DT, H, N, press, step, stroke, TOP, total, tray, W, wash, type Tray } from '../src/engine/sand/tray.ts';

const go = (r: Run, secs: number): Run => { for (let i = 0; i < secs / DT; i++) advance(r); return r; };
const lost = (t: Tray): number => Math.abs(total(t.h) + total(t.out) - t.poured);
type Pt = [number, number];
const draw = (r: Run, pts: Pt[], power: number, wide = 4): void => { for (let i = 1; i < pts.length; i++) stroke(r.t, pts[i - 1]!, pts[i]!, wide, power); };
/** 固定的亂數，每次都一樣 */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

describe('水', () => {
  test('下一場雨再等乾：放進去多少，就等於盤子裡剩的加上流出去的', () => {
    const r = begin(taskOf('free')); shower(r); go(r, 25);
    expect(r.t.poured).toBeGreaterThan(2000); expect(lost(r.t)).toBeLessThan(1);
  });
  test('往低處流：山腰冒出來的水，只往下游走', () => {
    const t = tray((_, y) => 10 - y * .12); for (let i = 0; i < 14 / DT; i++) step(t, 0, [[at(24, 30), 30]]);
    let above = 0; for (let p = 0; p < at(0, 26); p++) above += t.h[p]!;
    expect(above).toBeLessThan(.5); expect(total(t.out)).toBeGreaterThan(100); expect(lost(t)).toBeLessThan(.05);
  });
  test('凹地先裝滿才溢出去，停下來的水面是平的', () => {
    const t = tray((x, y) => 6 - y * .03 - 3 * Math.exp(-((x - 24) ** 2 + (y - 30) ** 2) / 60)), [lake] = lakes(t.z, t.h, drain(t.z));
    const pour = (mL: number) => { for (let i = 0; i < mL / 60 / DT; i++) step(t, 0, [[at(24, 30), 60]]); for (let i = 0; i < 40 / DT; i++) step(t, 0, []); };
    pour(lake!.room * .7);
    expect(total(t.out)).toBeLessThan(.01);
    const tops = lake!.cells.filter((p) => t.h[p]! > .3).map((p) => t.z[p]! + t.h[p]!);
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(.02);
    pour(lake!.room); expect(total(t.out)).toBeGreaterThan(20);
    expect(lakes(t.z, t.h, drain(t.z))[0]!.holds).toBeGreaterThan(lake!.room * .95);
  });
  test('同樣的操作，結果一模一樣', () => {
    const play = () => { const r = begin(taskOf('huts')), d = dice(7); for (let i = 0; i < 20; i++) { stroke(r.t, [d() * W, d() * H], [d() * W, d() * H], 4, d() * 4 - 2); if (i === 5) shower(r); go(r, .3); } return r; };
    const a = play(), b = play();
    expect(a.t.h).toEqual(b.t.h); expect(a.t.z).toEqual(b.t.z); expect(a.peak).toBe(b.peak);
  });
  test.each([['全平', () => 5], ['深坑', (x: number, y: number) => (Math.hypot(x - 24, y - 36) < 12 ? 0 : 14)], ['懸崖', (_: number, y: number) => (y < 36 ? 14 : 0)]] as const)('%s的盤子，亂推亂挖也不會壞，水和沙都對得上', (_, shape) => {
    const r = begin({ ...taskOf('free'), shape }), d = dice(3); r.wash = true;
    for (let i = 0; i < 60; i++) { press(r.t, d() * W, d() * H, 4, d() * 6 - 3); if (i % 20 === 0) shower(r); go(r, .2); }
    expect(r.t.h.every((v) => v >= 0 && v < 60)).toBe(true); expect(r.t.z.every((v) => v >= 0 && v <= TOP + .001)).toBe(true);
    expect(lost(r.t)).toBeLessThan(1);
  });
  test('沖沙：上游變低、下游堆高，沙的總量不變', () => {
    const r = begin(taskOf('free')), was = Float32Array.from(r.t.z), sum = total(was); r.wash = true; go(r, 40);
    expect(Math.abs(total(r.t.z) - sum)).toBeLessThan(.5);
    expect(Math.min(...r.t.z.map((v, i) => v - was[i]!))).toBeLessThan(-.5); expect(Math.max(...r.t.z.map((v, i) => v - was[i]!))).toBeGreaterThan(.5);
    const dry = tray(taskOf('free').shape), same = Float32Array.from(dry.z); wash(dry); expect(dry.z).toEqual(same);
  });
});

describe('地圖', () => {
  test('每一格的雨最後都從盤尾出去；等高線落在該有的高度', () => {
    const { z } = tray(taskOf('free').shape), d = drain(z);
    let end = 0; for (let i = 0; i < N; i++) { if (d.to[i]! < 0) end += d.gather[i]!; else expect(d.full[d.to[i]!]!).toBeLessThan(d.full[i]!); }
    expect(end).toBe(N);
    const flat = contours(tray((_, y) => y / 10).z, 1); // 每 10 格升 1 公分
    expect(flat.length).toBeGreaterThan(0); for (let i = 1; i < flat.length; i += 2) expect(Math.abs(flat[i]! / 10 - Math.round(flat[i]! / 10))).toBeLessThan(1e-4);
  });
  test('真的地形搬得上來：高低順序不變，也換算得回公尺', () => {
    const land = (x: number, y: number) => 300 + x * 2 - y, { shape, metersPerCm } = fromLand(land, [100, 200, 24, 36]), { z } = tray(shape);
    expect(Math.min(...z)).toBeCloseTo(1, 4); expect(Math.max(...z)).toBeCloseTo(11, 4);
    expect((z[at(40, 5)]! - z[at(3, 60)]!) * metersPerCm).toBeCloseTo(land(100 + 40.5 / 2, 200 + 5.5 / 2) - land(100 + 3.5 / 2, 200 + 60.5 / 2), 2);
  });
});

/** 每個挑戰一種做得到的辦法，和一種差一點、不該過關的辦法 */
const WAYS: Partial<Record<Id, { good: (r: Run) => void; weak: (r: Run) => void }>> = {
  wheel: { good: (r) => draw(r, [[12, 24], [24, 36], [36, 48], [36, 62]], -2.5), weak: (r) => draw(r, [[24, 36], [36, 48], [36, 62]], -2.5) },
  lake: { good: (r) => draw(r, [[6, 40], [42, 40]], 4), weak: (r) => draw(r, [[6, 40], [18, 40]], 4) },
  huts: { good: (r) => draw(r, [[47, 27], [30, 27], [30, 57], [47, 57]], 2.5, 3), weak: (r) => draw(r, [[30, 36], [30, 48]], 2.5, 3) },
  ridge: { good: (r) => { draw(r, [[47, 40], [24, 50]], 2.5, 3); draw(r, [[34, 40], [13, 46]], -1.5, 3); }, weak: (r) => draw(r, [[40, 30], [30, 36]], 1.5, 3) },
  slow: { good: (r) => { for (const [y, a, b] of [[24, 14, 44], [42, 8, 34], [58, 8, 34]] as const) draw(r, [[a, y], [b, y]], 2); }, weak: (r) => draw(r, [[0, 60], [47, 60]], 6) },
};
describe('挑戰', () => {
  const play = (id: Id, job?: (r: Run) => void): Run => { const r = begin(taskOf(id)); go(r, 6); job?.(r); go(r, 6); shower(r); return go(r, 22); };
  test.each(TASKS.filter((t) => t.id !== 'free').map((t) => t.id))('%s：不動手過不了，示範的辦法過得了，差一點的過不了', (id) => {
    expect(play(id).done).toBe(false); expect(play(id, WAYS[id]!.good).done).toBe(true); expect(play(id, WAYS[id]!.weak).done).toBe(false);
  });
  test('自己玩的那一盤沒有過關這回事；凹地會自己積滿再溢出去', () => {
    const r = go(begin(taskOf('free')), 8); expect(r.flow).toBeLessThan(1); expect(inTray(r)).toBeGreaterThan(300);
    go(r, 12); expect(r.flow).toBeGreaterThan(40); expect(r.done).toBe(false);
  });
});
