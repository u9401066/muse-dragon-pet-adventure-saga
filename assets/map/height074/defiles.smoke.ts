import { expect, test } from 'bun:test';
import { defiles } from '../../../src/engine/landform/defiles.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { channels } from '../../../src/engine/landform/streams.ts';
import { townStreams } from '../../../src/engine/landform/townwater.ts';
import { Lines, paceOf, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';

const world=realm(), {elevation}=heights(), unit=world.k.geo.kmPerUnit*1000;
const creeks=new Lines(townStreams.map(t=>t.path));

test('天險兩側有岩壁，中間留出通道，南口西岸有車道，岩壁與白霧不擋路',()=>{
  for(const {name,kind,at:[x,y],ends} of defiles){
    if(kind!=='天險') continue;
    let gap=0;
    const bottom=elevation(x,y);
    expect(paceOf(world.ground(x,y)),name).toBeGreaterThan(0);
    for(const [a,b] of ends){
      expect(world.ground(a,b),name).toBe('^');
      expect(elevation(a,b)-bottom,name).toBeGreaterThan(x===770 ? 500 : 130);
      const length=Math.hypot(a-x,b-y);
      let wall=false,road=false;
      for(let d=0;d<length;d+=.02){
        const u=x+(a-x)*d/length,v=y+(b-y)*d/length;
        if(x===770 && a<x){
          if(world.verge(u,v)<.02)road=true;
          if(world.verge(u,v)<1)expect(paceOf(world.ground(u,v)),name).toBeGreaterThan(0);
        }else expect(world.verge(u,v),name).toBeGreaterThan(x===770 ? 2 : 3);
        expect(world.fade(u,v),name).toBe(0);
        if(!wall && world.ground(u,v)==='^'){ gap+=d*unit; wall=true; }
      }
      expect(road,name).toBe(x===770 && a<x);
      expect(wall,name).toBe(true);
    }
    expect(gap,name).toBeCloseTo(x===770 ? 3400 : 1750,-2);
    // 取剖面的法線，往兩側各走 2.5 公里，通過缺口時不必撞牆。
    const [a,b]=ends[0],r=Math.hypot(a-x,b-y);
    for(let d=-10;d<=10;d+=.1){
      expect(paceOf(world.ground(x+(b-y)*d/r,y-(a-x)*d/r)),name).toBeGreaterThan(0);
    }
  }
});

test('東岸岩鼻只評估短洞，兩端可落腳，洞軸不穿過道路或水道',()=>{
  const {at,ends:[a,b]}=defiles.find(d=>d.kind==='短隧道')!;
  const length=unit*Math.hypot(a[0]-b[0],a[1]-b[1]);
  const first=elevation(...a), last=elevation(...b);
  expect(length).toBeCloseTo(61,0);
  expect(Math.abs(first-last)/length).toBeLessThan(.02);
  expect(elevation(...at)-(first+last)/2).toBeCloseTo(18,0);
  for(let i=0;i<=32;i++){
    const t=i/32, p:Pt=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    expect(world.dryLand(...p,3)).toBe(true);
    expect(channels.near(...p,3)).toBeNull();
    expect(creeks.near(...p,3)).toBeNull();
    expect(world.verge(...p,32)).toBeGreaterThan(30);
    expect(paceOf(world.ground(...p))).toBeGreaterThan(0);
    const cover=elevation(...p)-(first+(last-first)*t);
    expect(cover).toBeGreaterThanOrEqual(-.00001);
    if(t>=.25 && t<=.75)expect(cover).toBeGreaterThan(2);
  }
});
