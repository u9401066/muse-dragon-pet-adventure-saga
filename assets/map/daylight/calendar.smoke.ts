import { expect, test } from 'bun:test';
import { zoneById, zones } from '../../../src/ui/content.ts';
import { sunAlong } from '../../../src/engine/heavens.ts';
import { sceneryOf, storyTerm } from './calendar.ts';
import { Sun, daylight } from './sun.ts';

test('從長明城到三燈港，再回石磨鎮補故事、跨部、升卷', () => {
  const p = { story: {}, flags: [] as string[] };
  expect(storyTerm(zones, p, zoneById('everlight'))).toBe('first');
  const port = zoneById('three-lamps-harbor');
  expect(sceneryOf(port.id, storyTerm(zones, p, port))).toBe('季風');
  p.story = { [zoneById('three-lamps-harbor').story]: { ending: 'done' } };
  expect(storyTerm(zones, p, zoneById('millstone'))).toBe('winter');
  p.flags.push('part-one-read-3');
  expect(storyTerm(zones, p)).toBe('second');
  p.flags.push('part-two-read-3');
  expect(storyTerm(zones, p)).toBe('summer');
  p.flags.push('volume-4');
  expect(storyTerm(zones, p, zoneById('everlight'))).toBe('first');
});

test('同一趟旅程，夏天傍晚還有日照，冬天路燈已亮，暫停與手選天色維持原設定', () => {
  const clock = new Sun();
  clock.term = 'winter';
  clock.open(false);
  const start = clock.now;
  for (let n = 0; n < 1437; n++) clock.step(100, false, false);
  const winter = clock.step(50, false, false);
  expect(sunAlong(winter)).toBeNull();
  expect(clock.step(5000, false, true)).toBe(winter);
  clock.term = 'summer';
  const summer = clock.step(0, false, true);
  expect(sunAlong(summer)).not.toBeNull();
  expect(daylight(winter).lamps).toBeGreaterThan(daylight(summer).lamps);
  clock.term = 'winter';
  for (let n = 0; n < 1562; n++) clock.step(100, false, false);
  expect(clock.step(50, false, false)).toBeCloseTo(start);
  clock.open(true);
  expect(clock.now).toBe(12);
  clock.mode = 'dusk';
  expect(clock.step(0, true, true)).toBe(17.75);
});
