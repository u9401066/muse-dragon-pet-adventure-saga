import { expect, test } from 'bun:test';
import { blockedByFootprints, footprint, footprintStep } from './footprint.ts';

const trunk={x:36000,y:47000,rx:17,ry:9.86};
const {x,y}=trunk;
const feet=[trunk];

test('四季的樹和自然大岩只擋落腳點，保留樹下通行和互動距離',()=>{
  const g={x,y,w:180,h:230,flip:false};
  for (const key of ['banyan','camphor','rain-tree','fern-tree','cypress','red-cypress','taiwania',
    'fir','juniper','fir-snow','camphor-winter','form-autumn','form-fir-3-snow','crag','basalt','snow-rock']) {
    const f=footprint({...g,key})!;
    expect([f.x,f.y]).toEqual([x,y]);
    expect(footprint({...g,key,flip:true})).toEqual(f);
    expect(f.ry).toBeGreaterThan(0);
    expect(f.ry).toBeLessThan(f.rx);
    expect(f.rx).toBeLessThanOrEqual(17);
    expect(blockedByFootprints([f],x-30,y,x,y)).toBe(true);
    expect(blockedByFootprints([f],x-30,y-18,x+30,y-18)).toBe(false);
  }
  for (const key of ['reed','grass','lily','fern','rock-a','rock-b','rock-quest','prop-stone','unknown','constructor'])
    expect(footprint({...g,key})).toBeNull();
  expect(footprint({...g,key:'crag',h:32})).toBeNull();
  expect(footprint({...g,key:'fir',w:0})).toBeNull();
});

test('長步不穿過樹心，擦邊可以走，舊存檔站在根內可以向外走',()=>{
  expect(blockedByFootprints(feet,x-80,y,x+80,y)).toBe(true);
  expect(blockedByFootprints(feet,x,y+80,x,y-80)).toBe(true);
  expect(blockedByFootprints(feet,x-80,y+trunk.ry,x+80,y+trunk.ry)).toBe(false);
  expect(blockedByFootprints(feet,x-80,y,x-trunk.rx,y)).toBe(false);
  expect(blockedByFootprints(feet,x-8,y,x+40,y)).toBe(true);
  expect(footprintStep(feet,x,y,1,2)).toEqual({x:x+1,y:y+2});
  expect(footprintStep(feet,x+2,y,2,0)).toEqual({x:x+4,y});
  expect(footprintStep(feet,x+4,y,20,0)).toEqual({x:x+24,y});
  expect(footprintStep(feet,x,y,0,0)).toEqual({x,y});
});

test('迎面遇樹，按住同一方向或帶路每步重算目標，都能繞過去',()=>{
  for (const guide of [false,true]) for (const angle of [0,.42,Math.PI/2,Math.PI,4.7]) {
    const u=Math.cos(angle),v=Math.sin(angle);
    let p={x:x-44*u,y:y-44*v};
    for (let n=0;n<80;n++) {
      const ax=x+44*u-p.x, ay=y+44*v-p.y, distance=Math.hypot(ax,ay);
      if (guide ? distance<.01 : ax*u+ay*v<=0) break;
      const stride=Math.min(distance,n%3===0 ? 6 : 1.5);
      const q=footprintStep(feet,p.x,p.y,stride*(guide ? ax/distance : u),stride*(guide ? ay/distance : v));
      expect(Math.hypot(q.x-p.x,q.y-p.y)).toBeLessThanOrEqual(stride+1e-7);
      expect(blockedByFootprints(feet,p.x,p.y,q.x,q.y)).toBe(false);
      expect(((q.x-x)/trunk.rx)**2+((q.y-y)/trunk.ry)**2).toBeGreaterThanOrEqual(1-1e-8);
      p=q;
    }
    if (guide) expect(Math.hypot(p.x-x-44*u,p.y-y-44*v)).toBeLessThan(.01);
    else expect((p.x-x)*u+(p.y-y)*v).toBeGreaterThanOrEqual(44-1e-8);
  }
});

test('滑步會避讓另一棵樹，兩側都不通時停在岸邊',()=>{
  const start={x:x-17,y};
  const pair=[{...start,y:y-7,rx:6,ry:4},trunk];
  const p=footprintStep(pair,start.x,y,12,0);
  expect(p.y).toBeGreaterThan(y);
  expect(footprintStep([...pair].reverse(),start.x,y,12,0)).toEqual(p);
  expect(footprintStep(pair,start.x,y,12,0,(_x,_y,_tx,ty)=>ty<=y)).toEqual(start);
  expect(footprintStep([],start.x,y,12,0,()=>false)).toEqual(start);
});
