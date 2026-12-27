import { expect, test } from 'bun:test';
import raw from '../../../src/content/maps/everlight.json';
import { zoneSchema } from '../../../src/content/schema.ts';
import { nearest, gatesOf, isBlocked, present, routeTo, standTiles, TILE } from '../../../src/engine/map.ts';
import { cornerStep } from '../../maps/turns/step.ts';

for (const solved of [false,true]) test('長明城東巷與布告板' + (solved ? '（回訪）' : '（初訪）'), () => {
  const z = present(zoneSchema.parse(raw), solved), gates = gatesOf(z,null);
  const board = z.objects.find(o => o.id === 'board')!;
  const road = routeTo(z,16.5*TILE,26.5*TILE,standTiles(board));
  expect(road.length).toBeGreaterThan(0);
  const [x,y] = road.at(-1)!;
  expect(nearest(z.objects,gates,x,y,new Set(['board']))?.id).toBe('board');
  expect(nearest(z.objects,gates,13.5*TILE,18.5*TILE,new Set())?.id).toBe('board');
  expect(nearest(z.objects,gates,21.5*TILE,20.5*TILE,new Set())?.id).toBe('my-kitchen');
  expect(nearest(z.objects,gates,21.5*TILE,23.25*TILE,new Set(['shop-house']))?.id).toBe('shop-house');
  for (let c=17;c<=24;c++) expect(isBlocked(z,c,20)).toBe(false);
  for (let y=966;y<=1002;y+=3) {
    for (const dir of [-1,1]) {
      let p = {x:(dir>0?17.5:24.5)*TILE,y};
      const start = p.x;
      for(let i=0;i<112;i++) p=cornerStep(z,p.x,p.y,dir*3,0);
      expect((p.x-start)*dir).toBe(7*TILE);
    }
  }
});
