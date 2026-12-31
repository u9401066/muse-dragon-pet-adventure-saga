import { expect, test } from 'bun:test';
import { SunBeams } from './beams.ts';
import { daylight } from './sun.ts';

test('林間光束穿過真樹落在腳邊，陰雨、入夜及省電時隱藏，進鎮重用同一張圖', () => {
  const gradient = () => ({addColorStop() {}});
  const brush = {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, fillRect() {},
    createLinearGradient: gradient, createRadialGradient: gradient,
  };
  let uploads = 0;
  const frames: string[] = [];
  class Sprite {
    visible = true; x = 0; y = 0; height = 0; angle = 0; alpha = 0;
    setDepth(d: number) { expect(d).toBeLessThan(0); return this; }
    setBlendMode(mode: string) { expect(mode).toBe('ADD'); return this; }
    setOrigin() { return this; }
    setFlipX() { return this; }
    setVisible(on: boolean) { this.visible = on; return this; }
    setPosition(x: number, y: number) { this.x = x; this.y = y; return this; }
    setAlpha(a: number) { this.alpha = a; return this; }
    setRotation(angle: number) { this.angle = angle; return this; }
    setDisplaySize(_w: number, h: number) { this.height = h; return this; }
  }
  const images: Sprite[] = [];
  const scene = {
    game: {canvas: {ownerDocument: {createElement: () => ({getContext: () => brush})}}},
    textures: {
      exists: () => uploads > 0,
      create() { uploads++; return {add: (name: string) => frames.push(name)}; },
    },
    add: {image(_x: number, _y: number, _key: string, frame: string) {
      expect(frames).toContain(frame);
      const s = new Sprite(); images.push(s); return s;
    }},
  } as unknown as Phaser.Scene;
  const trees = Array.from({length: 9}, (_, i) => ({
    x: i * 100, y: 100, active: true, visible: true, displayHeight: 106, displayWidth: 122,
    alpha: 1, originX: .5, originY: .96,
  }));
  const field = new SunBeams(scene);
  const visible = () => images.filter(i => i.visible).length;
  field.update(trees, daylight(12), 1, 0, 16);
  field.update(trees, daylight(23), 1, 5, 16);
  expect(uploads).toBe(0);
  field.update(trees, daylight(7), 1, 5, 16);
  expect(visible()).toBe(10);
  const shaft = images[0]!, base = images[1]!;
  const west = base.x;
  field.update(trees, daylight(17), 1, 3, 16);
  expect(visible()).toBe(6);
  expect(base.x).toBeGreaterThan(west);
  expect(shaft.x - shaft.height * Math.sin(shaft.angle)).toBeCloseTo(base.x);
  expect(shaft.y + shaft.height * Math.cos(shaft.angle)).toBeCloseTo(base.y);
  const light = shaft.alpha, at = base.x;
  field.update(trees, daylight(17), .5, 3, 0);
  expect(shaft.alpha).toBeCloseTo(light / 2);
  expect(base.x).toBe(at);
  field.update(trees, daylight(12), 0, 5, 16);
  expect(visible()).toBe(0);
  field.update(trees, daylight(12), 1, 5, 16);
  field.update(trees, daylight(12), 1, 0, 16);
  expect(visible()).toBe(0);
  expect(images).toHaveLength(10);
  const town = new SunBeams(scene);
  const tree = trees[0]!;
  town.update([tree], daylight(12), 1, 3, 16);
  expect(visible()).toBe(2);
  for (let i = 0; i < 20; i++) town.update([tree], daylight(12), 1, 1, 16);
  const fixed = images[10]!, origin = fixed.x, peak = fixed.alpha;
  const next = trees[1]!;
  // 換地磚後順序會改，不能把還看得到的樹換成另一棵。
  town.update([next, tree], daylight(12), 1, 1, 0);
  expect(fixed.x).toBe(origin);
  town.update([next], daylight(12), 1, 1, 60);
  expect(fixed.alpha).toBeLessThan(peak);
  expect(fixed.x).toBeLessThan(origin + 3);
  for (let i = 0; i < 9; i++) town.update([next], daylight(12), 1, 1, 60);
  expect(Math.abs(fixed.x - next.x)).toBeLessThan(next.displayWidth * .25);
  expect(images).toHaveLength(12);
  next.active = false;
  tree.active = false;
  town.update([tree], daylight(12), 1, 3, 16);
  expect(visible()).toBe(0);
  expect(uploads).toBe(1);
});
