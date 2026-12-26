import { expect, test } from 'bun:test';
import { canopy, caption, nearby, sweep } from './window.ts';
import { framing } from '../station-fit/frame.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';

test('轉角留著當前畫面，讀檔跳到另一地不繪製兩地之間的圖塊', () => {
  const previous = { x: 0, y: 0, width: 390, height: 760 };
  expect(sweep(260, 364, 390, 760, previous)).toEqual({left:0,top:-16,right:455,bottom:760});
  expect(sweep(32000, 45000, 390, 760, previous)).toEqual(sweep(32000,45000,390,760));
});

test('長明城進出北門及折返，左右樹梢與畫面下緣的樹冠在轉彎前已備好', () => {
  const r = realm(), road = r.roads.lines[0]!.slice(0,25);
  const at = {x:600*SCALE,y:800*SCALE}, gate = { at, x:at.x, y:at.y-96, width:620, height:456 };
  for (const [w,h] of [[320,568],[390,760],[760,390]] as const) {
    for (const [u,v] of [...road, ...road.reverse()]) {
      const x=u*SCALE,y=v*SCALE, frame=framing(x,y,w,h,gate);
      const box=sweep(x-frame.dx,y-frame.dy,w/frame.zoom,h/frame.zoom);
      const trees=canopy(box,260,512);
      for (const a of [box.left-260,box.right+260]) for (const b of [box.top-110,box.bottom+265]) {
        const key = Math.floor(a/512)+'/'+Math.floor(b/512);
        expect(trees).toContain(key);
      }
      expect(trees.length).toBeLessThan(49);
      const keep=canopy(box,260,512,256);
      expect(trees.every(k=>keep.includes(k))).toBeTrue();
    }
  }
});

test('屋頂先預取，短程折返不拆屋，名牌離開視野會退去', () => {
  const view = {x: 0, y: 0, width: 320, height: 568}, box=sweep(160,284,320,568);
  const house = {x: 160, y: 1500, gate:{width:620,height:456}};
  expect(nearby(box, house, false)).toBeTrue();
  house.y+=300;
  expect(nearby(box, house, false)).toBeFalse();
  expect(nearby(box, house, true)).toBeTrue();
  house.y+=400;
  expect(nearby(box, house, true)).toBeFalse();
  expect(caption(view, -311, 60, 620).alpha).toBe(0);
  expect(caption(view, -270, 60, 620).alpha).toBeGreaterThan(0);
  expect(caption(view, -270, 60, 620).alpha).toBeLessThan(1);
  expect(caption(view, 320, 60, 620)).toEqual({x:260,alpha:1});
});
