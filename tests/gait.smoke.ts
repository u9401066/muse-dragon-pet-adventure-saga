import { expect, test } from 'bun:test';
import { FRAMES, buildOf, canStride, frameAt, pose } from '../src/ui/world/gait.ts';

test('步伐依走過的距離推進，走完一輪回到第一格', () => {
  expect(frameAt(0, 62)).toBe(0);
  expect(frameAt(62, 62)).toBe(0);
  expect(new Set(Array.from({ length: 62 }, (_, d) => frameAt(d, 62))).size).toBe(FRAMES);
});

test('兩條腿反向擺動，同一時間最多抬起一隻腳', () => {
  for (let i = 0; i < FRAMES; i++) {
    const p = pose(i);
    expect(p.lead + p.trail).toBeCloseTo(0);
    expect(Math.min(p.leadUp, p.trailUp)).toBeCloseTo(0);
  }
});

test('只有量過衣襬的人才用步伐圖，髖部一定在衣襬上面', () => {
  expect(canStride('player')).toBe(true);
  expect(canStride('sheep')).toBe(false);
  for (const who of ['player', 'dragon', 'juvenile', 'npc-hank', 'npc-martha', 'npc-tilly', 'npc-anno', 'npc-shipwright']) expect(buildOf(who).hip).toBeLessThan(buildOf(who).hem);
});
