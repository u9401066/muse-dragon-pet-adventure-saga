import { expect, test } from 'bun:test';
import { cleft } from '../../../src/engine/landform/cleft.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { crater, rimRadius } from '../../../src/engine/landform/south.ts';
import { paceOf, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';

import { cleftEnds as entrances, schoolGate } from '../../../src/engine/landform/school.ts';
const world=realm(), h=heights().elevation;

test('瘦羊縫兩端有緩坡能站，從谷外經南門回校場，谷內直達',()=>{
  for(const start of entrances){
    const [u,v]=start;
    expect(world.settle(u,v)).toEqual(start);
    expect(h(u,v)).toBeCloseTo(670,1);
    for(const d of [-.25,.25]){
      expect(Math.abs(h(u+d,v)-h(u,v))).toBeLessThan(2);
      expect(Math.abs(h(u,v+d)-h(u,v))).toBeLessThan(2);
    }
    const way=world.route(start,[770,1100]);
    let x=u,y=v,south=false;
    for(const [a,b] of way){
      const n=Math.ceil(Math.hypot(a-x,b-y)*8);
      const dx=(a-x)/n,dy=(b-y)/n;
      for(let i=0;i<n;i++){
        const speed=paceOf(world.ground(x,y));
        expect(speed).toBeGreaterThan(0);
        ({x,y}=world.step(x,y,dx/speed,dy/speed));
        if(Math.abs(x-schoolGate[0])<6 && Math.abs(y-schoolGate[1])<.2) south=true;
      }
      expect(x).toBeCloseTo(a,5);
      expect(y).toBeCloseTo(b,5);
    }
    expect(south).toBe(start===entrances[0]);
    expect(world.ground(x,y)).toBe('=');
  }
});

test('西北岩壁沿坑緣連續封閉，岩牆兩側各 375 公尺接回原坡，無路面受影響',()=>{
  const [cx,cy]=crater.center;
  for(let i=-20;i<=20;i++){
    const a=-3*Math.PI/4+i*.008,r=rimRadius(a);
    const at=(d:number):Pt=>[cx+(r+d)*Math.cos(a),cy+(r+d)*Math.sin(a)];
    const p=at(0);
    expect(world.ground(...p)).toBe('^');
    expect(cleft(...p,0)).toBeCloseTo(120,5);
    for(const d of [-1.5,1.5]){
      expect(cleft(...at(d),700)).toBeCloseTo(700,5);
      expect(h(...p)-h(...at(d))).toBeGreaterThan(100);
    }
  }
  // 量到路緣，連兩個路點之間的路段也算。
  expect(world.verge(747.7,1077.7,32)).toBeGreaterThan(10);
});
