/** Smoke：太陽、月亮與真正的時間（docs/sky.md） */
import { beforeEach, expect, test } from 'bun:test';
import { sun, Sun } from '../assets/map/daylight/sun.ts';
import { litPath, moonAlong, moonName, moonPhase, sunAlong } from '../src/engine/heavens.ts';
import { skyWords } from '../src/ui/SkyDial.tsx';

beforeEach(() => { sun.term = undefined; });

test('edge：真正的朔望時刻，月亮的圓缺差不到一天', () => {
  // 對照天文年曆的時刻（世界標準時）；平均值推算容許差一天以內
  for (const [at, want] of [['2024-04-08T18:21Z', 0], ['2025-09-07T18:09Z', 0.5], ['2026-08-12T17:37Z', 0], ['2026-03-03T11:38Z', 0.5], ['2026-12-24T01:28Z', 0.5]] as const) {
    expect(Math.abs(((moonPhase(new Date(at)) - want + 1.5) % 1) - 0.5) * 29.53, at).toBeLessThan(1);
  }
});

test('從新月到下一次新月，天空和課本說的一樣：太陽早上升、傍晚落；月亮先亮右邊、一天比一天晚升起；一句話說得清楚', () => {
  for (const [hour, at] of [[6, 0], [12, 0.5], [18, 1], [23, null]] as const) expect(sunAlong(hour), `${hour}`).toBe(at);
  const highest = (phase: number) => Array.from({ length: 24 }, (_, h) => h).filter((h) => moonAlong(h, phase) === 0.5);
  for (const [phase, name, top, wax] of [[0, '新月', [], true], [0.12, '眉月', undefined, true], [0.25, '上弦月', [18], true], [0.38, '漸漸變圓的月亮', undefined, true], [0.5, '滿月', [0], undefined], [0.62, '漸漸變缺的月亮', undefined, false], [0.75, '下弦月', [6], false], [0.88, '殘月', undefined, false], [0.99, '新月', [], false]] as const) {
    expect([phase, moonName(phase)]).toEqual([phase, name]);
    if (top) expect([name, highest(phase)]).toEqual([name, [...top]]);
    if (wax !== undefined) expect(litPath(phase, 6), name).toStartWith(`M0 -6A6 6 0 0 ${wax ? 1 : 0} 0 6`);
  }
  const at = (h: number, m: number) => new Date(2026, 11, 26, h, m);
  for (const [h, m, say] of [[0, 5, '半夜 12 點 5 分'], [9, 0, '早上 9 點'], [12, 30, '中午 12 點 30 分'], [15, 8, '下午 3 點 8 分']] as const) expect(skyWords(12, at(h, m))).toStartWith(`你那邊現在是${say}。故事裡是白天。`);
  expect(skyWords(7, at(20, 41))).toBe('你那邊現在是晚上 8 點 41 分。故事裡是清晨。今天的月亮正漸漸變缺，抬頭就看得到。');
  sun.term = 'summer'; expect(skyWords(12, at(9, 0))).toContain('故事裡是夏天的白天。');
});

test('選「跟著真正的時間」，天色就照現在的鐘點；小天空讀到同一個鐘點', () => {
  const s = new Sun(); s.mode = 'real';
  const d = new Date(), h = s.step(16, false, false);
  expect(Math.abs(h - d.getHours() - d.getMinutes() / 60)).toBeLessThan(0.1); expect(s.now).toBe(h);
  s.mode = 'night'; s.step(0, false, false); expect(s.now).toBe(23);
});
