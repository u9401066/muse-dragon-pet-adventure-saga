/** 沙盤〈水往哪裡流〉（docs/sand.md）：水不會多也不會少、往低處流、滿了會溢出、同樣的操作有同樣的結果；挑戰要動手才過得了 */
import { describe, expect, test } from 'bun:test';
import { contours, drain, lakes } from '../src/engine/sand/drain.ts';
import { advance, begin, fromLand, inTray, shower, taskOf, TASKS, type Id, type Run } from '../src/engine/sand/tasks.ts';
import { mine, pack, packWater } from '../src/ui/sand/keep.ts';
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
  test.each(['free', 'lake'] as const)('%s：築高壩再挖深，水超過 10 公分深，水面還是平的', (id) => {
    const r = go(begin(taskOf(id)), 5), tops = r.t; let deep = 0, worst = 0;
    for (let i = 0; i < 3; i++) { draw(r, [[2, 46], [45, 46]], 3); draw(r, [[26, 24], [26, 40]], -3); }
    for (let k = 0; k < 90; k++) {
      go(r, 1);
      for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) for (const q of [at(x + 1, y), at(x, y + 1)]) {
        const p = at(x, y); deep = Math.max(deep, tops.h[p]!);
        if (tops.h[p]! > 3 && tops.h[q]! > 3) worst = Math.max(worst, Math.abs(tops.z[p]! + tops.h[p]! - tops.z[q]! - tops.h[q]!));
      }
    }
    expect(deep).toBeGreaterThan(10); expect(worst).toBeLessThan(1); expect(lost(r.t)).toBeLessThan(1);
  }, 20_000);
  test('關掉再打開，沙和水都還在；以前只存了沙的也讀得到', () => {
    const r = begin(taskOf('free')); draw(r, [[4, 46], [44, 46]], 4); go(r, 25);
    const kept = { done: [], z: pack(r.t.z), w: packWater(r.t.h) }, again = begin(taskOf('free'), ...mine(kept));
    expect(Math.abs(inTray(again) - inTray(r))).toBeLessThan(5); go(again, 5); expect(lost(again.t)).toBeLessThan(1);
    expect(inTray(begin(taskOf('free'), ...mine({ done: [], z: kept.z })))).toBe(0);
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
  test.each(['huts', 'ridge', 'slow'] as const)('%s：雨還沒下完就按停，不算過關；漲完一整場才算', (id) => {
    for (const secs of [.5, 7]) {
      const r = go(begin(taskOf(id)), 6); WAYS[id]!.good(r); go(r, 6); shower(r); go(r, secs); shower(r); go(r, 20);
      expect(r.cut).toBe(true); expect(r.done).toBe(false);
      if (secs === 7) { shower(r); go(r, 30); expect(r.done).toBe(true); }
    }
  }, 20_000);
  test.each(['huts', 'ridge', 'slow'] as const)('%s：先試一次、看到結果才動手，和先動手的結果一模一樣；水照樣對得上', (id) => {
    const after = (secs: number, job: (r: Run) => void) => { const r = go(begin(taskOf(id)), 6); shower(r); go(r, r.lead * DT + taskOf(id).shower.secs + secs); job(r); go(r, 1); shower(r); return go(r, 32); };
    const first = go(begin(taskOf(id)), 6); WAYS[id]!.good(first); shower(first); go(first, 32);
    for (const secs of [0, 2, 10]) {
      const r = after(secs, WAYS[id]!.good); expect([secs, r.done, r.peak, r.sides]).toEqual([secs, true, first.peak, first.sides]); expect(lost(r.t)).toBeLessThan(1);
    }
    for (const job of [WAYS[id]!.weak, () => {}]) expect(after(2, job).done).toBe(false);
  }, 60_000);
  test('自己玩的那一盤沒有過關這回事；凹地會自己積滿再溢出去', () => {
    const r = go(begin(taskOf('free')), 8); expect(r.flow).toBeLessThan(1); expect(inTray(r)).toBeGreaterThan(300);
    go(r, 12); expect(r.flow).toBeGreaterThan(40); expect(r.done).toBe(false);
  });
});
