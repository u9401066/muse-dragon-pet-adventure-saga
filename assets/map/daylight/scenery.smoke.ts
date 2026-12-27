import { expect, test } from 'bun:test';
import type Phaser from 'phaser';
import { readFileSync } from 'node:fs';
import { sceneryOf, seasons, type Term } from './calendar.ts';
import { Seasonal, sites } from './scenery.ts';

test('五地初訪已有時景，42 個落點避開道路、門口和互動物件', () => {
  const ground: Record<string,string> = {
    millstone: '.', 'late-pear': 'T', 'north-store': '.', 'three-lamps-harbor': '~', 'thunder-cliff': '~',
  };
  const hints = new Set<string>();
  let count = 0;
  for (const [zone, points] of Object.entries(sites)) {
    const map: {rows: string[]; term: Term; objects: {at:[number,number]}[]} =
      JSON.parse(readFileSync(new URL('../../../src/content/maps/'+zone+'.json',import.meta.url), 'utf8'));
    expect(sceneryOf(zone,map.term)).toBeDefined();
    for (const term of Object.keys(seasons) as Term[]) {
      const hint = sceneryOf(zone,term);
      if (hint) hints.add(hint);
    }
    for(const [x,y] of points) {
      count++;
      const c = Math.floor(x), r = Math.floor(y);
      expect(map.rows[r]?.[c]).toBe(ground[zone]);
      expect(map.objects.some(o => o.at[0]===c && o.at[1]===r)).toBe(false);
    }
  }
  expect(hints.size).toBe(13);
  expect(count).toBe(42);
});

function stage(still: boolean, zone = 'millstone', term: Term = 'first') {
  const hints: string[] = [];
  let stop!: () => void;
  let removed = 0, destroyed = 0;
  class Sprite {
    scene = true;
    constructor(public x: number) {}
    rotation = 0;
    alpha = 1;
    setOrigin(){ return this; }
    setDepth(){ return this; }
    setScale(){ return this; }
    setFlipX(){ return this; }
    setAlpha(a:number){ this.alpha = a; return this; }
    destroy(){ destroyed++; }
  }
  const images: Sprite[] = [];
  const scene = {
    textures: { create: () => ({add(){}}), remove(){ removed++; } },
    events: { once(_event: string, fn: () => void){ stop = fn; } },
    add: { image(x: number){ const img = new Sprite(x); images.push(img); return img; } },
  } as unknown as Phaser.Scene;
  const layer = new Seasonal(scene,zone,still,term,(_scene,_zone,hint) => {
    hints.push(hint); return {width:96,height:80} as HTMLCanvasElement;
  });
  return {layer, images, hints, stop, stats: () => [removed,destroyed]};
}

test('走動重用整批圖，暫停不換季，換季先淡出再淡入，退場回收', () => {
  const {layer, images, hints, stop, stats} = stage(false);
  for(let n=0;n<1800;n++) layer.update('first',16,false);
  expect(images.length).toBe(9);
  const angle = images[0]!.rotation;
  expect(angle).not.toBe(0);
  layer.update('second',10000,true);
  expect(images[0]!.rotation).toBe(angle);
  expect(hints).toEqual(['穀穗']);
  layer.update('second',60,false);
  expect(images[0]!.alpha).toBeLessThan(1);
  expect(images[0]!.alpha).toBeGreaterThan(0);
  for(let n=0;n<20;n++) layer.update('second',60,false);
  expect(images.at(-1)!.alpha).toBe(1);
  expect(hints).toEqual(['穀穗','新秧']);
  expect(stats()).toEqual([1,9]);
  stop();
  expect(stats()).toEqual([2,18]);
});

test('減少動態保持靜止，沒有季節圖的月份還原底圖', () => {
  const {layer, images, hints, stats} = stage(true);
  layer.update('first',100,false);
  expect(images[0]!.rotation).toBe(0);
  layer.update('winter',100,false);
  expect(stats()).toEqual([1,9]);
  layer.update('summer',100,false);
  expect(hints).toEqual(['穀穗','稻浪']);
  expect(images.at(-1)!.alpha).toBe(1);
});

test('雷痕崖初次起霧不跳位，切到背景不補算，回來仍在原處', () => {
  const {layer, images} = stage(false,'thunder-cliff','winter');
  const x = images.map(img => img.x);
  layer.update('winter',50,false);
  for (let i=0;i<images.length;i++) expect(Math.abs(images[i]!.x-x[i]!)).toBeLessThan(.2);
  const after = images.map(img => img.x);
  layer.update('winter',50000,true);
  expect(images.map(img => img.x)).toEqual(after);
  layer.update('winter',16,false);
  expect(images.map(img => img.x)).toEqual(after);
});
