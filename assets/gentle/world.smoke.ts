import { expect, test } from 'bun:test';
import type Phaser from 'phaser';
import { keepInk, PER_METER } from '../../src/ui/world/foe-map.ts';
import { gentleBody } from './display.ts';
import { gentle, setGentle } from './mode.ts';
import { mapBody, mapFacing, mapFigure, mapFirst } from './world.ts';

function stand(base: string) {
  const history: string[] = [];
  let destroy = () => {};
  const image = {
    scene: { textures: { exists: () => true } }, height: 200, active: true,
    texture: { key: base }, originY: .91, scaleX: .51,
    setTexture(key: string) { history.push(key); this.texture.key = key; return this; },
    setOrigin(_x: number, y: number) { this.originY = y; return this; },
    setScale(size: number) { this.scaleX = size; return this; },
    once(event: string, fn: () => void) { if (event === 'destroy') destroy = fn; },
  };
  return { image: image as unknown as Phaser.GameObjects.Image, history, destroy: () => destroy() };
}

test('切到安心顯示時馬上換掉場上立牌，晚到的舊圖不蓋回來，復名後可以切回', async () => {
  const original = gentle(), id = 'hollow-armor', prop = stand(id + '-blank');
  try {
    setGentle(false);
    const switchPose = mapFigure(prop.image, id, 'east-post', 1.8, 'blank');
    const before = prop.history.length;
    setGentle(true);
    expect(prop.image.texture.key).toBe(gentleBody(id));
    switchPose('restored');
    await Promise.resolve();
    expect(prop.history.slice(before).every(key => key === gentleBody(id) || key.startsWith('map-gentle-'))).toBe(true);
    setGentle(false);
    await Promise.resolve();
    expect(prop.image.texture.key).toBe('map-hollow-armor-restored');
    prop.destroy();
    const count = prop.history.length;
    setGentle(true);
    await Promise.resolve();
    expect(prop.history).toHaveLength(count);
  } finally {
    prop.destroy();
    setGentle(original);
  }
});

test('專用線索立牌在切回一般顯示時保留原比例、落腳和圖名', async () => {
  const original = gentle(), id = 'old-treant', prop = stand('detail-duck-treant');
  try {
    setGentle(true);
    expect(mapBody({ exists: () => false }, id, 'restored')).toBe(gentleBody(id));
    mapFigure(prop.image, id, 'millstone', 1.6, 'blank', true);
    expect(prop.image.texture.key).toBe(gentleBody(id));
    setGentle(false);
    await Promise.resolve();
    expect(prop.image.texture.key).toBe('detail-duck-treant');
    expect(prop.image.scaleX).toBe(.51);
    expect(prop.image.originY).toBe(.91);
  } finally {
    prop.destroy();
    setGentle(original);
  }
});

test('正式圖載好以後，轉身不換回墨線圖，呼吸也照新的大小', async () => {
  const original = gentle(), id = 'hollow-armor', prop = stand(id + '-restored');
  let moves: { scaleY: number }[] = [{ scaleY: 9 }];
  Object.assign(prop.image.scene, { tweens: { getTweensOf: () => moves, killTweensOf: () => { moves = []; }, add: (t: { scaleY: number }) => { moves.push(t); } } });
  try {
    setGentle(false);
    mapFigure(prop.image, id, 'east-post', 1.8, 'restored');
    await Promise.resolve();
    expect(mapFacing(prop.image, id + '-restored')).toBe('map-hollow-armor-restored');
    expect(moves).toHaveLength(1);
    expect(moves[0]!.scaleY).toBeCloseTo(prop.image.scaleX * 1.02);
  } finally {
    prop.destroy();
    setGentle(original);
  }
});

test('墨線圖沒有載進來時復名，先留著原來的正式圖，不閃成替身', async () => {
  const original = gentle(), id = 'hollow-armor', prop = stand(gentleBody(id));
  const have = new Set(['map-hollow-armor-blank']);
  Object.assign(prop.image.scene.textures, { exists: (key: string) => have.has(key) });
  try {
    setGentle(false);
    const switchPose = mapFigure(prop.image, id, 'east-post', 1.8, 'blank');
    expect(prop.image.texture.key).toBe('map-hollow-armor-blank');
    switchPose('restored');
    expect(prop.image.texture.key).toBe('map-hollow-armor-blank');
    have.add('map-hollow-armor-restored');
    switchPose('restored');
    expect(prop.image.texture.key).toBe('map-hollow-armor-restored');
  } finally {
    prop.destroy();
    setGentle(original);
  }
});

test('復名時正式圖載不到：改用墨線圖，不會一直是失名的樣子', async () => {
  const original = gentle(), id = 'hollow-armor', prop = stand(gentleBody(id)), had = globalThis.Image, fetched = globalThis.fetch;
  const have = new Set(['map-hollow-armor-blank']), owned: string[] = [];
  Object.assign(prop.image.scene.textures, { exists: (key: string) => have.has(key), addImage: (key: string) => { have.add(key); } });
  keepInk(prop.image.scene.textures, (key) => owned.push(key));
  // 網路上的圖都讀不到，只有墨線圖（data:）讀得到
  globalThis.fetch = (() => Promise.reject(new Error('斷線'))) as unknown as typeof fetch;
  globalThis.Image = class { onload = () => {}; onerror = () => {}; decode = async () => {}; set src(url: string) { queueMicrotask(() => (url.startsWith('data:') ? this.onload() : this.onerror())); } } as unknown as typeof Image;
  try {
    setGentle(false);
    const switchPose = mapFigure(prop.image, id, 'east-post', 1.8, 'blank');
    switchPose('restored');
    for (const late = Date.now() + 2500; Date.now() < late && prop.image.texture.key !== id + '-restored';) await Bun.sleep(5);
    expect(prop.image.texture.key).toBe(id + '-restored');
    // 跟著城鎮一起收
    expect(owned).toEqual([id + '-restored']);
  } finally {
    prop.destroy();
    globalThis.Image = had; globalThis.fetch = fetched;
    setGentle(original);
  }
});

test('剛擺上去就用有的圖：正式縮圖好了直接用，還沒到先借替身並照身高縮，不叫沒有的墨線圖', () => {
  const original = gentle(), id = 'ink-wraith', on = (...keys: string[]) => ({ exists: (k: string) => keys.includes(k) });
  try {
    setGentle(false);
    expect(mapFirst(on('map-ink-wraith-blank'), id, 'seven-wells', 'blank')).toBe('map-ink-wraith-blank');
    expect(mapFirst(on('ink-wraith-blank'), id, 'seven-wells', 'blank')).toBe('ink-wraith-blank');
    const spare = mapFirst(on(), id, 'seven-wells', 'blank');
    expect(spare).toBe(gentleBody(id));
    const prop = stand(spare); prop.image.scene.textures = on() as never;
    mapFigure(prop.image, id, 'seven-wells', 2, 'blank');
    expect(prop.image.texture.key).toBe(spare);
    expect(prop.image.scaleX).toBeCloseTo(2 * PER_METER / 200);
    prop.destroy();
    setGentle(true);
    expect(mapFirst(on('map-ink-wraith-blank'), id, 'seven-wells', 'blank')).toBe(gentleBody(id));
  } finally { setGentle(original); }
});
