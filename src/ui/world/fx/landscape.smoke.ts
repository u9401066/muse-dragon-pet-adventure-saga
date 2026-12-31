import { afterEach, expect, test } from 'bun:test';
import type Phaser from 'phaser';
import { daylight } from '../../../../assets/map/daylight/sun.ts';
import { rich, setRich } from './level.ts';
import { Landscape, NearField, TreeLight, type Visit } from './landscape.ts';
import { PERSPECTIVE, type Lens } from './perspective.ts';

const choice = rich();
afterEach(() => { setRich(choice); });

test('翻面只翻樹形，背光面不反轉，還原顏色不蓋掉城鎮劇情', () => {
  const original = 0xffebab;
  const tree = (flipX: boolean) => ({
    active:true, tintTopLeft:original, tintBottomLeft:original, tintTopRight:original, tintBottomRight:original, flipX,
  }) as Phaser.GameObjects.Image;
  const a = tree(false), b = tree(true);
  const lamp = new TreeLight();
  lamp.update([a,b], daylight(8), 1);
  expect(a.tintBottomLeft).toBeLessThan(a.tintBottomRight);
  expect(a.tintBottomLeft).toEqual(b.tintBottomRight);
  expect(a.tintTopLeft).toEqual(original);
  const base = a.tintBottomLeft;
  lamp.update([a,b],daylight(8),1);
  expect(a.tintBottomLeft).toEqual(base);
  b.tintBottomLeft = b.tintBottomRight = 0xcccccc;
  lamp.clear();
  expect(a.tintBottomLeft).toBe(original);
  expect(b.tintBottomRight).toBe(0xcccccc);
});

test('沿河轉彎時共用一次地景取樣，離開視窗或卸載的樹不再投光', () => {
  const view = {
    x: 0, y: 0, width: 390, height: 844, bottom: 844, centerY: 422,
    get right(){ return this.x + 390; }, get centerX(){ return this.x + 195; },
  };
  const field = new NearField(view as Phaser.Geom.Rectangle);
  const item = (x: number, y: number) => ({ x, y, active: true, visible: true,
    displayHeight: 100, displayWidth: 90 }) as Phaser.GameObjects.Image;
  const fern = item(23, 890), shed = item(22, 58), rock = item(140, 456), oak = item(821,40);
  const gone = item(124,38);
  gone.active = false;
  let count = 0;
  function scan(take: Visit) {
    count++;
    take(fern,true); take(shed,false); take(rock,false); take(gone,true); take(oak,true);
  }
  for(let i=0; i<10; i++) field.update(scan,16);
  expect(count).toBe(1);
  expect(field.trees).toEqual([fern]);
  expect(field.banks).toEqual([fern,shed,rock]);
  view.x = 720;
  field.update(scan,16);
  expect(field.trees).toEqual([oak]);
  expect(field.banks).toEqual([oak]);
  field.clear();
  expect(field.banks).toHaveLength(0);
  expect(field.trees).toHaveLength(0);
});

test('戶外共用相機按視野和時辰調景，進入省電與夜晚不留下日照層', () => {
  const filters = new Set<Lens>();
  const camera = {
    width: 390, height: 844,
    worldView: {x:0, y:0, height:844, centerX:195, centerY:422},
    filters: {internal: {
      addColorMatrix() {
        const lens = {colorMatrix: {set() {},alpha:1}} as unknown as Lens;
        filters.add(lens);
        return lens;
      },
      remove(lens: Lens) { expect(filters.delete(lens)).toBeTrue(); },
    }},
  };
  const field = new Landscape({ cameras:{main:camera} } as unknown as Phaser.Scene,true);
  let reads = 0;
  const sky = {rain:0, snow:0, fog:0, cloud:0, still:false};
  const draw = (hour:number) => field.update(()=>{ reads++; },sky,daylight(hour),1,422,40,false);
  setRich('plain'); draw(12);
  expect(reads).toBe(0);
  setRich('auto'); draw(9);
  const [lens] = filters;
  expect(lens?.renderNode).toBe(PERSPECTIVE);
  expect(lens?.air?.[1]).toBe(.5);
  expect(lens?.air?.[3]).toBeLessThan(0);
  draw(15);
  expect(filters.size).toBe(1);
  expect(lens?.air?.[3]).toBeGreaterThan(0);
  draw(23); expect(filters.size).toBe(0);
  draw(12); expect(filters.size).toBe(1);
  setRich('plain'); draw(12); expect(filters.size).toBe(0);
});
