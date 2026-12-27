import { expect, test } from 'bun:test';
import { Shadows } from './shadows.ts';
import { daylight } from '../daylight/sun.ts';

test('王國投影隨步格循環，翻面、換裝與斜光要重畫，入夜或離場清乾淨', () => {
  let uploads = 0, hour = 7, time = 0;
  const hooks = {} as Record<string, (time: number) => void>;
  const ctx = {
    clearRect() {}, save() {}, restore() {}, transform() {}, drawImage() {}, fillRect() {},
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  const update = () => { uploads++; };
  const keys = new Set<string>();
  const shadow = {
    scene: {}, visible: true, texture: { key: '' },
    setPosition() { return this; }, setDepth() { return this; }, setOrigin() { return this; },
    setScale() { return this; }, setAlpha() { return this; },
    setVisible(on: boolean) { this.visible = on; return this; },
    setTexture(key: string) { this.texture.key = key; return this; },
  };
  const scene = {
    sys: {settings: {key: 'kingdom'}},
    game: {loop: {rawDelta: 16}, canvas: {ownerDocument: {createElement: () => ({getContext: () => ctx})}}},
    cameras: {main: {worldView: {x: 0,y: 0,right: 220,bottom: 360}}},
    add: {image: (_x: number, _y: number, key: string) => shadow.setTexture(key)},
    events: {
      on(k: string, fn: (time: number) => void, owner: Shadows) { hooks[k] = fn.bind(owner); },
      once(k: string, fn: () => void) { hooks[k] = fn; }, off() {},
    },
    textures: {
      createCanvas(key: string) { keys.add(key); return {key, context: ctx, refresh: update}; },
      create(key: string) { keys.add(key); update(); return {key, source: [{update}], add() {}}; },
      remove(key: string) { keys.delete(key); },
    },
  };
  const poses = Array.from({length: 24}, (_, name) => ({name, cutWidth: 100, cutHeight: 124, source: {image: {}}}));
  const body = { texture: { key: 'party-sylvie' }, frame: poses[0]!, x: 90, y: 60, visible: true, alpha: 1, scaleY: 1, flipX: false, once() {} };
  const shadows = new Shadows(scene as unknown as Phaser.Scene, () => daylight(hour));
  shadows.track(body as unknown as Phaser.GameObjects.Image, 'team');
  const tick = (n: number) => { body.frame = poses[n]!; hooks.postupdate!(time += 50); };
  for (let i = 0; i < 24; i++) tick(i % 8);
  expect(uploads).toBe(8);
  body.flipX = true; tick(7);
  body.texture.key = 'party-leather'; poses[7] = {...poses[7]!}; tick(7);
  hour = 12; tick(7);
  expect(uploads).toBe(11);
  tick(23);
  expect(shadow.texture.key).toBe('cast-kingdom-0');
  tick(7);
  expect(uploads).toBe(12);
  hour = 23; tick(7);
  expect(shadow.visible).toBe(false);
  expect(keys.size).toBe(9);
  hooks.shutdown!(time);
  expect(keys.size).toBe(0);
});
