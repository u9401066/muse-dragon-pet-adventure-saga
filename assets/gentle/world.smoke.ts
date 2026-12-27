import { expect, test } from 'bun:test';
import type Phaser from 'phaser';
import { gentleBody } from './display.ts';
import { gentle, setGentle } from './mode.ts';
import { mapBody, mapFacing, mapFigure } from './world.ts';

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
