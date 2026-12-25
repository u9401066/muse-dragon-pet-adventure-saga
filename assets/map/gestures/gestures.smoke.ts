import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { gestureFrame, includeGestures } from './index.ts';

test('兩區各自備齊動作，不把臨溪的米洛帶進廚房', () => {
  const inn = new Set(['npc-rupert', 'npc-milo', 'npc-jarro']);
  const library = new Set(['npc-simon', 'npc-parker']);
  includeGestures(inn);
  includeGestures(library);
  for (const key of [...inn, ...library]) {
    expect(inn.has(key) && library.has(key)).toBe(false);
    expect(existsSync(resolve(import.meta.dir, '..', key + '.webp')), key).toBe(true);
  }
  for (const [id, zone] of [['straw-rupert', inn], ['salt-milo', inn], ['reed-maker', inn], ['pw-simon', library], ['md-parker', library]] as const) {
    for (const time of [0, 2200, 5500]) for (const near of [true, false]) {
      expect(zone.has(gestureFrame(id, near, time, false)!)).toBe(true);
      expect(gestureFrame(id, near, time, true)).toBe(gestureFrame(id, false, 0, true));
    }
  }
  expect(gestureFrame('salt-milo-after', true, 0, false)).toBeUndefined();
  expect(gestureFrame('pw-simon', true, 0, false, ['q5-purple-words'])).toBeUndefined();
});

test('玩家走近時伸手、抬頭、藏紙，笛手停下，帕克隔一會再打呵欠', () => {
  for (const [id, far, near] of [
    ['straw-rupert', 'npc-rupert-wait', 'npc-rupert-offer'],
    ['salt-milo', 'npc-milo-count', 'npc-milo-look'],
    ['pw-simon', 'npc-simon-read', 'npc-simon-hide'],
    ['reed-maker', 'npc-jarro-play', 'npc-jarro'],
  ] as const) {
    expect(gestureFrame(id, false, 550, false)).toBe(far);
    expect(gestureFrame(id, true, 550, false)).toBe(near);
  }
  expect([500, 3800, 7300].map((t) => gestureFrame('md-parker', false, t, false))).toEqual(['npc-parker-yawn', 'npc-parker-study', 'npc-parker-yawn']);
});
