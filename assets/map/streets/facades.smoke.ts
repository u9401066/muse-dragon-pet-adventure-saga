import { afterEach, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../scripts/webp.ts';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';
import { TILE } from '../../../src/engine/map.ts';
import { kindOf } from '../../../src/engine/streets.ts';
import { zoneById } from '../../../src/ui/content.ts';
import { bakeAhead, raise } from '../../../src/ui/world/backdrop.ts';
import { Props, SHEETS } from '../../../src/ui/world/props.ts';
import { townKey } from '../millstone/scenery.ts';
import { streetKeys, streetOf } from './index.ts';
import { streetPicture } from './facades.ts';

afterEach(giveBack);

function paper() {
  const canvas = { width: 0, height: 0, strokes: [] as string[], getContext: () => brush };
  const pen = {
    canvas, globalCompositeOperation: 'source-over',
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect() { canvas.strokes.push(this.globalCompositeOperation); },
    getImageData: () => ({ data: new Uint8ClampedArray(canvas.width * canvas.height * 4) }),
  };
  const brush = new Proxy(pen, { get: (o, k) => Reflect.get(o, k) ?? (() => {}) });
  return canvas;
}

test('城北遠屋、臨街轉角和空屋復訪共用貼圖，保留腳點與翻面，田圃和路人不染色', () => {
  lend('document', { createElement: paper });
  const cases = new Set<string>();
  for (const id of ['millstone', 'three-lamps-harbor', 'everlight', 'seven-wells', 'greyford']) {
    const zone = { ...zoneById(id) }, { houses } = streetOf(id);
    if (id === 'greyford') zone.ground = 'snow';
    const images = new Map<string, HTMLCanvasElement>();
    const textures = {
      exists: (key: string) => images.has(key),
      get: (key: string) => ({ getSourceImage: () => images.get(key)! }),
      create(key: string, img: HTMLCanvasElement) { images.set(key, img); return { add() {} }; },
    } as unknown as Phaser.Textures.TextureManager;
    for (const name of streetKeys(id)) {
      const key = townKey(name, zone.ground === 'snow');
      const [width, height] = dimensions(readFileSync(SHEETS[key]!.url))!;
      const original = { width, height } as HTMLCanvasElement;
      const img = streetPicture(key, original) as HTMLCanvasElement;
      if (/field-|folk-|wall-/.test(key)) expect(img).toBe(original);
      if (/^street-(city|ridge)\/side-/.test(key)) {
        expect((img as unknown as ReturnType<typeof paper>).strokes).toEqual(['source-atop', 'source-atop']);
        expect([img.width, img.height]).toEqual([width, height]);
        cases.add('轉角');
      }
      images.set(key, img);
    }
    const props = new Props(textures);
    Array.from(bakeAhead({ textures }, zone, props));
    const before = images.size;
    const visit = () => {
      let count = 0;
      raise({ textures }, zone, props, (key, x, y, scale, foot, flat) => {
        const { art, at: [c,r], flip } = houses[count++]!;
        const { size: [w,d], tall } = kindOf(art);
        expect([x,y,flat]).toEqual([(c+w/2)*TILE,(r+d)*TILE,!tall]);
        expect(foot > 0 && foot <= 1 && scale > 0).toBeTrue();
        expect(key.endsWith('~haze')).toBe(y <= 0 && tall > 2);
        if (key.endsWith('~haze')) {
          const img = images.get(key)!, near = images.get(key.slice(0,-5))!;
          expect(img).not.toBe(near);
          expect([img.width,img.height]).toEqual([near.width,near.height]);
          expect((img as unknown as ReturnType<typeof paper>).strokes).toEqual(['source-atop']);
          cases.add(zone.ground === 'snow' ? '雪屋' : '遠屋');
        }
        return {
          setFlipX(on: boolean) { expect(on).toBe(!!flip); return this; },
          setDepth(z: number) { expect(z).toBe(tall ? y>8 ? y-8 : -3+y/1000 : -3.5); },
        } as unknown as Phaser.GameObjects.Image;
      });
      expect(count).toBe(houses.length);
      expect(images.size).toBe(before);
    };
    visit();
    visit();
  }
  expect(cases.size).toBe(3);
});
