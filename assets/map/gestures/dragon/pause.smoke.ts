import { expect, test } from 'bun:test';
import { Pause } from './pause.ts';

test('停步看見路邊物件，回頭靠向孩子，再屈膝休息。整段只看一次物件', () => {
  const p = new Pause(), child = { x: 24, y: 0 }, pet = { x: 0, y: 6 };
  let looks = 0;
  const target = () => { looks++; return { x: -60, y: 11 }; };
  const wait = (ms: number) => {
    for (let n = 0; n < ms; n += 25) p.update(25, child, pet, target);
    return p.gesture;
  };
  expect(wait(600)).toBe('quiet');
  expect(looks).toBe(0);
  expect(wait(800)).toBe('notice');
  expect(p.dx).toBeLessThan(0);
  expect(wait(2000)).toBe('nestle');
  expect(p.dx).toBeGreaterThan(0);
  expect(p.step).toBe(5);
  expect(wait(3000)).toBe('sit');
  expect(Math.abs(p.step)).toBe(0);
  expect(wait(20000)).toBe('rest');
  expect(p.bow).toBe(1);
  expect(looks).toBe(1);
  expect(pet).toEqual({ x: 0, y: 6 });
});

test('靠近途中被打斷會收步，重來時忽略遠物，龍長大了也不擠向孩子', () => {
  const p = new Pause(), child = { x: -30, y: 0 }, pet = { x: 0, y: 6 };
  const distant = () => ({ x: 400, y: 0 });
  for (let i = 0; i < 68; i++) p.update(50, child, pet);
  expect(p.step).toBe(-5);
  p.reset();
  expect([p.step, p.bow, p.dx, p.dy]).toEqual([0, 0, 0, 0]);
  p.update(18000, child, pet, distant, 36);
  for (let i = 0; i < 28; i++) p.update(50, child, pet, distant, 36);
  expect(p.gesture).toBe('quiet');
  for (let i = 0; i < 40; i++) p.update(50, child, pet, distant, 36);
  expect(p.gesture).toBe('nestle');
  expect(Math.abs(p.step)).toBe(0);
});
