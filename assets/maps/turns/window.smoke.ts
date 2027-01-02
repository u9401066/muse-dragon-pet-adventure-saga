import type Phaser from 'phaser';
import { clipScenery, frameFloor } from './frustum.ts';
import { expect, test } from 'bun:test';

test('城鎮地板只交出視野內的原像素，搖晃、轉場或已有裁切就沿用原圖',()=>{
  const worldView={x:14.25,y:820.8,width:390,height:844};
  const camera={worldView,originX:.5,originY:.5,shakeEffect:{isRunning:false}};
  const scene={sys:{renderer:{currentContext:{}}},cameras:{main:camera}};
  let slice:number[]|undefined, fail=false;
  const calls:(number[]|undefined)[]=[];
  const img={x:-240,y:670,originX:0,originY:0,width:2496,height:1828,scaleX:.5,scaleY:.5,scrollFactorX:1,scrollFactorY:1,scene,
    isCropped:false,setCrop(...rect:number[]){slice=rect.length?rect:undefined;this.isCropped=!!slice;},
    renderCanvas(){calls.push(slice);if(fail)throw new Error('中斷');}};
  frameFloor(img as unknown as Phaser.GameObjects.Image);
  const paint=()=>Reflect.apply(img.renderCanvas,img,[{},img,camera]);
  paint();
  expect(calls.pop()).toEqual([500,293,797,1535]);
  expect(img.isCropped).toBe(false);
  worldView.x=1024;paint();
  expect(calls).toHaveLength(0);
  camera.shakeEffect.isRunning=true;paint();
  expect(calls).toEqual([undefined]);
  camera.shakeEffect.isRunning=false;worldView.x=0;
  img.setCrop(1,2,3,4);paint();
  expect(calls.pop()).toEqual([1,2,3,4]);
  expect(img.isCropped).toBe(true);
  img.setCrop();fail=true;
  expect(paint).toThrow('中斷');
  expect(img.isCropped).toBe(false);
});
import { canopy, caption, nearby, sweep } from './window.ts';
import { framing } from '../station-fit/frame.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { FIELD_TREE_HEIGHT } from '../../../src/ui/world/tree-scale.ts';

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
      for (const a of [box.left-FIELD_TREE_HEIGHT,box.right+FIELD_TREE_HEIGHT]) for (const b of [box.top-212,box.bottom+FIELD_TREE_HEIGHT+21]) {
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

test('轉身、斜橋、偏心樹冠和離場，只有完全在畫面外的地景可以少畫',()=>{
  // 模擬相機已完成跟隨，再分兩輪將同一批物件交給畫面。驗證不寫回 visible 或改掉原本順序。
  const image=(x:number,y:number)=>({type:'Image',x,y,displayWidth:180,displayHeight:264,
    scaleX:1,scaleY:1,originX:.5,originY:.97,scrollFactorX:1,scrollFactorY:1,rotation:0,visible:true});
  const tree=image(110,1060),bridge={...image(520,390),rotation:Math.PI/2};
  const away=image(1200,410),sign={...image(1500,90),scrollFactorX:0};
  const part={...image(1000,220),originY:-.86};
  const things=[away,tree,bridge,sign,part];
  const original=()=>things.slice();
  const main={worldView:{x:0,y:0,width:390,height:844},originX:.5,originY:.5,rotation:0,shakeEffect:{isRunning:false}};
  const cameras={getVisibleChildren:original,main};
  let done=()=>{};
  const scene={cameras,events:{once:(_:string,f:()=>void)=>{done=f;}}} as unknown as Phaser.Scene;
  clipScenery(scene);
  const render=()=>scene.cameras.getVisibleChildren([],scene.cameras.main) as unknown as typeof things;
  expect(render()).toEqual([tree,bridge,sign,part]);
  main.worldView.x=1040;
  expect(render()).toEqual([away,sign,part]);
  expect(things.every(img=>img.visible)).toBe(true);
  main.shakeEffect.isRunning=true;
  expect(render()).toEqual(things);
  main.shakeEffect.isRunning=false;main.rotation=.02;
  expect(render()).toEqual(things);
  done();
  expect(cameras.getVisibleChildren).toBe(original);
});
