/** 走路介面：浮動搖桿的規則與面板的分頁（docs/ui-kit.md「走路介面」） */
import { describe, expect, test } from 'bun:test';
import { calling, panelOf, PANELS, type PanelId, tabsOf } from '../src/ui/panels.ts';
import { BRIEF, DEAD, hub, linger, press, push, REACH, RIM, SLOP, slide, tapped, vector } from '../src/ui/thumb.ts';

const box = { w: 360, h: 574 };
describe('浮動搖桿', () => {
  test('直走手指偏三點仍然直走，明確推斜線照常轉向', () => {
    const move = (dx: number, dy: number) => push(slide(press(1, [180, 300], 0), [180 + dx, 300 + dy]), box);
    for (const y of [-35,35]) {
      expect(move(3,y)).toEqual(move(0,y));
      expect(move(-3,y).x).toBe(0);
      expect(move(5,y).x).toBeGreaterThan(0);
      expect(move(5,y).x).toBeLessThan(move(10,y).x);
      expect(move(10,y)).toEqual(vector(10 / REACH, y / REACH));
    }
  });
  test('點一下不算推；拖遠了或按久了才算', () => {
    const g = press(1, [180, 300], 0), near = slide(g, [180 + SLOP, 300]), far = slide(g, [180 + SLOP + 1, 300]);
    expect([near.live, tapped(near, 100), push(near, box)]).toEqual([false, true, { x: 0, y: 0 }]);
    expect([far.live, tapped(far, 100)]).toEqual([true, false]);
    expect(linger(g, BRIEF - 1).live).toBe(false);
    expect(linger(g, BRIEF).live).toBe(true);
    // 拖出去又拉回原點，仍然是在推搖桿
    expect(slide(far, [180, 300]).live).toBe(true);
  });
  test('死區裡不動，推再遠也不超過 1', () => {
    expect(vector(DEAD * 0.9, 0)).toEqual({ x: 0, y: 0 });
    expect(vector(3, 4)).toEqual({ x: 0.6, y: 0.8 });
    const half = push(slide(press(1, [180, 300], 0), [180 + REACH / 2, 300]), box);
    expect(half).toEqual({ x: 0.5, y: 0 });
  });
  test('手指拖超出半徑，中心跟著走，往回一點就能轉向', () => {
    const g = slide(press(1, [100, 300], 0), [250, 300]);
    expect(g.core).toEqual([250 - REACH, 300]);
    expect(push(g, box).x).toBeCloseTo(1);
    expect(push(slide(g, [180, 300]), box).x).toBeLessThan(0);
  });
  test('靠近邊緣時底盤往內畫，主角不會自己走；往邊上也推得到底', () => {
    for (const at of [[2, 2], [358, 572], [2, 572], [358, 2]] as const) {
      const g = linger(press(1, at, 0), BRIEF), [x, y] = hub(g, box);
      expect(x >= RIM && x <= box.w - RIM && y >= RIM && y <= box.h - RIM).toBe(true);
      expect(push(g, box)).toEqual({ x: 0, y: 0 });
    }
    expect(push(slide(press(1, [22, 300], 0), [0, 300]), box).x).toBeCloseTo(-1);
    expect(hub(press(1, [180, 300], 0), box)).toEqual([180, 300]);
  });
});
describe('面板', () => {
  const ids = Object.keys(PANELS) as PanelId[], names = (p: PanelId, scene = { alone: false, early: false, town: true }) => tabsOf(p, scene).map(([, n]) => n);
  test('在鎮上，每個分頁都到得了，也都認得自己的面板', () => {
    for (const p of ids) { expect(tabsOf(p, { alone: false, early: false, town: true }).length).toBe(PANELS[p].tabs.length); for (const [id] of PANELS[p].tabs) expect(panelOf(id)).toBe(p); }
  });
  test('還沒遇見、還去不了的不洩漏；每個面板至少剩一頁', () => {
    expect(names('mates', { alone: true, early: true, town: true })).toEqual(['狀態', '技能樹']);
    expect(names('atlas', { alone: false, early: true, town: true })).toEqual(['小鎮圖']);
    expect(names('atlas', { alone: false, early: false, town: false })).toEqual(['全圖']);
    for (const alone of [true, false]) for (const early of [true, false]) for (const town of [true, false]) for (const p of ids) expect(names(p, { alone, early, town }).length).toBeGreaterThan(0);
  });
  test('有事找你時，點旅伴直接翻到那一頁', () => {
    expect(calling({ learn: true, care: true })).toBe('nest');
    expect(calling({ learn: true, care: false })).toBe('skills');
    expect(calling({ learn: false, care: false })).toBe('party');
  });
});
