/** Smoke：太陽、月亮與真正的時間（docs/sky.md） */
import { describe, expect, test } from 'bun:test';
import { Sun } from '../assets/map/daylight/sun.ts';
import { litPath, moonAlong, moonName, moonPhase, partOf, spokenTime, sunAlong } from '../src/engine/heavens.ts';
import { skyWords } from '../src/ui/SkyDial.tsx';

describe('月相', () => {
  // 對照天文年曆的時刻（世界標準時）；平均值推算容許差一天以內
  test.each([['2024-04-08T18:21Z', 0], ['2025-09-07T18:09Z', 0.5], ['2026-08-12T17:37Z', 0], ['2026-03-03T11:38Z', 0.5], ['2026-12-24T01:28Z', 0.5]] as const)('%s', (at, want) => {
    const off = Math.abs(((moonPhase(new Date(at)) - want + 1.5) % 1) - 0.5);
    expect(off * 29.53).toBeLessThan(1);
  });
  test('名字照順序走一輪，和課本用的一樣', () => {
    expect([0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88, 0.99].map(moonName)).toEqual(['新月', '眉月', '上弦月', '漸漸變圓的月亮', '滿月', '漸漸變缺的月亮', '下弦月', '殘月', '新月']);
  });
  test('上半月亮右邊，下半月亮左邊', () => {
    expect(litPath(0.25, 6)).toStartWith('M0 -6A6 6 0 0 1 0 6'); expect(litPath(0.75, 6)).toStartWith('M0 -6A6 6 0 0 0 0 6');
  });
});

describe('升起和落下', () => {
  test('太陽早上從東邊升起，傍晚落到西邊，晚上看不見', () => {
    expect(sunAlong(6)).toBe(0); expect(sunAlong(12)).toBe(0.5); expect(sunAlong(18)).toBe(1); expect(sunAlong(23)).toBeNull();
  });
  test('滿月傍晚升起、半夜最高；上弦月傍晚就在最高的地方；新月看不見', () => {
    expect(moonAlong(18, 0.5)).toBe(0); expect(moonAlong(0, 0.5)).toBe(0.5); expect(moonAlong(12, 0.5)).toBeNull();
    expect(moonAlong(18, 0.25)).toBe(0.5); expect(moonAlong(1, 0.25)).toBeNull();
    for (let h = 0; h < 24; h++) expect(moonAlong(h, 0)).toBeNull();
  });
});

test('時間寫成念得出來的話；遊戲裡的天色和真正的時間分開說', () => {
  const at = (h: number, m: number) => new Date(2026, 11, 26, h, m);
  expect([at(0, 5), at(9, 0), at(12, 30), at(15, 8), at(20, 41)].map(spokenTime)).toEqual(['半夜 12 點 5 分', '早上 9 點', '中午 12 點 30 分', '下午 3 點 8 分', '晚上 8 點 41 分']);
  expect(skyWords(7, at(20, 41))).toBe('你那邊現在是晚上 8 點 41 分。故事裡是清晨。今天的月亮正漸漸變缺，抬頭就看得到。');
  expect(partOf(12)).toBe('day');
});

test('選「跟著真正的時間」，天色就照現在的鐘點；小天空讀到同一個鐘點', () => {
  const s = new Sun(); s.mode = 'real';
  const d = new Date(), h = s.step(16, false, false);
  expect(Math.abs(h - d.getHours() - d.getMinutes() / 60)).toBeLessThan(0.1); expect(s.now).toBe(h);
  s.mode = 'night'; s.step(0, false, false); expect(s.now).toBe(23);
});
