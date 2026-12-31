import { afterEach, expect, test } from 'bun:test';
import { EventEmitter } from 'node:events';
import type Phaser from 'phaser';
import { daylight } from '../../../../assets/map/daylight/sun.ts';
import { Clouds } from './clouds.ts';
import { rich, setRich } from './level.ts';
import { paintNow } from './paint.ts';

const choice = rich();
afterEach(() => { setRich(choice); });

test('雲影在靜止畫面降頻，走動、轉屏、改天色、換頁與回復 WebGL 時當格補畫', () => {
  const renderer = Object.assign(new EventEmitter(), {gl: {}}), events = new EventEmitter(), game = new EventEmitter();
  const view = {x: 0, y: 0}, main = {width: 390, height: 844, zoom: 1, worldView: view};
  const image = {
    visible: true, x: 0, width: 0,
    setVisible(on: boolean) { this.visible = on; return this; },
    setPosition(x: number) { this.x = x; return this; },
    setDisplaySize(w: number) { this.width = w; return this; },
    setDepth() { return this; }, setScrollFactor() { return this; },
  };
  const list: object[] = [];
  let count = 0, released = false;
  const shader = {
    scene: {cameras: {main}}, renderToTexture: true, drawingContext: {camera: {isSceneCamera: false, renderList: list}},
    setRenderToTexture() { list.push(this); },
    width: 78, height: 169,
    setSize(w: number, h: number) { this.width = w; this.height = h; },
    renderImmediate() { count++; list.push(this); },
    destroy() { released = true; },
  };
  const scene = {
    cameras: {main}, game: {events: game}, events, sys: {renderer},
    textures: {exists: () => true, remove() {}}, make: {shader: () => shader}, add: {image: () => image},
  };
  setRich('auto');
  const cloud = Clouds.make(scene as unknown as Phaser.Scene, 89985)!;
  const day = daylight(12);
  const frames = (n: number, held: boolean, move = 0) => {
    const before = count;
    for (let i = 0; i < n; i++) { view.x += move; cloud.update(1000/60, held, day); }
    return count - before;
  };
  expect(frames(60, true)).toBe(1);
  const idle = frames(60, false);
  expect(idle).toBeGreaterThanOrEqual(19);
  expect(idle).toBeLessThanOrEqual(20);
  expect(frames(60, false, .5)).toBe(60);
  expect(frames(60, true, .0001)).toBe(0);
  main.zoom = 1.5;
  expect(frames(5, true)).toBe(1);
  main.width = 844; main.height = 390;
  expect(frames(5, true)).toBe(1);
  expect(image.x).toBe(422);
  expect(image.width).toBeCloseTo(844 / 1.5 + 2);
  expect(shader.width).toBe(Math.ceil(844 / 1.5 / 5));
  const before = count;
  cloud.update(0, true, day, .8);
  cloud.update(0, true, day, .8, .9);
  cloud.update(0, true, daylight(21));
  expect(count - before).toBe(3);
  expect(frames(5, true)).toBe(1);
  for (const [emitter, kind] of [[renderer,'restorewebgl'], [game,'visible'], [events,'wake'], [events,'resume']] as const) {
    emitter.emit(kind);
    expect(frames(5, true)).toBe(1);
  }
  setRich('plain');
  expect(frames(10, false, 1)).toBe(0);
  expect(image.visible).toBeFalse();
  setRich('full');
  expect(frames(20, true)).toBe(1);
  expect(frames(20, false)).toBe(20);
  expect(list).toHaveLength(1);
  events.emit('shutdown');
  expect(released).toBeTrue();
  expect([renderer, game, events].flatMap(e => e.eventNames())).toEqual([]);
});

test('貼圖重畫只回收獨立相機上一筆相同紀錄，不碰主相機與別的繪製物件', () => {
  const other = {}, main = {isSceneCamera: true, renderList: [other]};
  const camera = {isSceneCamera: false, renderList: [other]};
  const shader = {
    scene: {cameras: {main}}, drawingContext: {camera}, renderToTexture: true,
    renderImmediate() { this.drawingContext.camera.renderList.push(this); },
  };
  const rerender = () => paintNow(shader as unknown as Phaser.GameObjects.Shader);
  for (let i = 0; i < 1000; i++) rerender();
  expect(camera.renderList).toEqual([other, shader]);
  shader.drawingContext.camera = main;
  rerender(); rerender();
  expect(main.renderList).toEqual([other, shader, shader]);
});
