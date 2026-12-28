import { expect, test } from 'bun:test';
import { aloft, fading } from '../src/ui/world/aloft.ts';
import { Glade } from '../src/ui/world/glade.ts';
import { SCALE } from '../src/engine/realm.ts';
import { TUNE } from '../src/engine/roam/tune.ts';

const person = (x: number, y: number) => ({ x, y, depth: y, visible: true, alpha: 1 });
// 沒有 frame 的立牌只比外框，不必真的有圖
const tree = (x: number, y: number, height = 150) => ({ x, y, depth: y, visible: true, active: true, displayWidth: 120, displayHeight: height, originY: 1 }) as never;

test('擋住人的樹淡掉、走開變回來；站在樹前面、矮草和遠處失名者前面的樹都不變', () => {
  const front = tree(500, 540), behind = tree(500, 480), bush = tree(500, 520, 40), far = tree(500 + TUNE.sense * SCALE + 200, 540);
  const all = [front, behind, bush, far], glade = new Glade(false);
  const child = person(500, 500), foe = person(500 + TUNE.sense * SCALE + 200, 500);
  let asked = 0;
  const run = (who: ReturnType<typeof person>[]) => { for (let i = 0; i < 90; i++) glade.step(16, who, () => (asked++, all)); };
  run([child, foe]);
  expect(all.map((img) => glade.of(img))).toEqual([.38, 1, 1, 1]);
  // 一百毫秒才問一次，不是每一格
  expect(asked).toBeLessThanOrEqual(15);
  run([person(900, 500)]);
  expect(all.map((img) => glade.of(img))).toEqual([1, 1, 1, 1]);
  // 失名者走近了，擋住牠的也讓開
  run([person(800, 500), person(500, 500)]);
  expect(glade.of(front)).toBe(.38);
});

test('淡入淡出是慢慢變；關掉動態就直接換', () => {
  const img = tree(500, 540), slow = new Glade(false), still = new Glade(true);
  for (const g of [slow, still]) g.step(16, [person(500, 500)], () => [img]);
  expect(slow.of(img)).toBeGreaterThan(.8);
  expect(still.of(img)).toBe(.38);
});

test('名字往上讓開記號和按鈕：不疊、不往下、沒碰到就不動，躲太遠才淡掉', () => {
  const name = { left: 100, right: 220, top: 300, bottom: 320 }, mark = { left: 200, right: 238, top: 290, bottom: 330 }, above = { left: 90, right: 130, top: 260, bottom: 285 };
  const clear = (lift: number, o: typeof mark) => name.top - lift >= o.bottom || name.bottom - lift <= o.top || name.right <= o.left || name.left >= o.right;
  expect(aloft(name, [])).toBe(0);
  expect(aloft(name, [{ ...mark, left: 240, right: 278 }])).toBe(0);
  const lift = aloft(name, [mark, above]);
  for (const o of [mark, above]) expect(clear(lift, o)).toBe(true);
  // 按鈕以下全是底部列
  const button = { left: 12, right: 308, top: 310, bottom: Infinity };
  expect(aloft(name, [button])).toBe(13);
  expect([fading(0), fading(13), fading(200)]).toEqual([1, 1, 0]);
});
