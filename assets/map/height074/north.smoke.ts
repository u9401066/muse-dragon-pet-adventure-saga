import { expect, test } from 'bun:test';
import { heights } from '../../../src/engine/landform/index.ts';
import { northDetour, northValley } from '../../../src/engine/landform/north.ts';
import { realm } from '../../../src/ui/realm.ts';
import type { Pt } from '../../../src/engine/realm.ts';

const world=realm(), field=heights(), h=field.elevation, unit=world.k.geo.kmPerUnit*1000;
const town:Pt=[587,337], granary:Pt=[655,440];

function downhill(path:Pt[]) {
  let prior=h(...path[0]!);
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1]!,[a,b]=path[i]!;
    const n=Math.ceil(4*Math.hypot(a-x,b-y));
    for(let j=1;j<=n;j++){
      const z=h(x+(a-x)*j/n,y+(b-y)*j/n);
      expect(z,`${x},${y} 到 ${a},${b} 的第 ${j} 點`).toBeLessThanOrEqual(prior+.00001);
      prior=z;
    }
  }
}

test('銀脊主峰、四座次峰與兩處臨海坡地',()=>{
  expect(h(465,375)).toBeCloseTo(6150,1);
  for(const p of [[405,435],[575,425],[685,295],[805,365]] as Pt[]){
    expect(h(...p)).toBeGreaterThan(4500);
    expect(h(...p)).toBeLessThan(5200);
  }
  expect(h(345,305)).toBeLessThan(2725);
  expect(h(575,215)).toBeLessThan(2670);
});

test('北倉與穀窖分向北海和王城河排水，運糧車道從低處上山',()=>{
  expect(h(...town)).toBeWithin(1100,1200);
  expect(h(...granary)).toBeWithin(1650,1750);
  expect(h(560,300)).toBeGreaterThan(h(...town));
  downhill(northValley);
  expect(h(...northValley.at(-1)!)).toBe(0);
  expect(world.isLand(...northValley.at(-1)!)).toBeFalse();
  const mouth=world.rivers.near(626,480,3)!;
  expect(mouth.line).toBe(2);
  downhill([granary,[655,462],mouth.at]);
  const road=world.route(town,granary);
  expect(road.length).toBeGreaterThan(1);
  for(let i=1;i<road.length;i++){
    const a=road[i-1]!,b=road[i]!;
    const distance=unit*Math.hypot(a[0]-b[0],a[1]-b[1]);
    expect(Math.abs(h(...a)-h(...b))).toBeLessThanOrEqual(.1*distance);
  }
});

test('兩處雪坡有連續的起滑段，四二八年雪坡向車道，繞山側較緩',()=>{
  // 每格實量高差，確認起滑段到山腳沒有逆坡。只檢查地形條件，未推演積雪量與堆積範圍。
  function snowline(point:(d:number)=>Pt,top:number,toe:number,lo:number,hi:number){
    downhill([point(top),point(toe)]);
    for(let d=lo;d<hi;d++){
      const a=point(d),b=point(d+1);
      const grade=(h(...b)-h(...a))/(unit*Math.hypot(b[0]-a[0],b[1]-a[1]));
      expect(Math.atan(grade)*180/Math.PI).toBeWithin(30,45);
    }
  }
  const old=(d:number):Pt=>[521-.96*d,271+.28*d];
  snowline(old,16,1.5,7,12);
  expect(field.slope(...old(1.5))).toBeLessThan(.05);
  const pass=(d:number):Pt=>[638.6+.8*d,405.8-.6*d];
  snowline(pass,20,1.6,8,17);
  expect(world.ground(...pass(1.6))).toBe('=');
  expect(h(...pass(1.6))).toBeLessThan(h(...granary));
  // 繞山的小路只勘查坡勢，不新增玩家可走的道路。
  expect(northDetour[0]).toEqual(town);
  expect(northDetour.at(-1)).toEqual(granary);
  for(let i=1;i<northDetour.length;i++){
    const [x,y]=northDetour[i-1]!,[a,b]=northDetour[i]!;
    const n=Math.ceil(4*Math.hypot(a-x,b-y));
    for(let j=0;j<=n;j++){
      const u=x+(a-x)*j/n,v=y+(b-y)*j/n;
      expect(field.slope(u,v)).toBeLessThan(.1);
      expect(world.ground(u,v)).toMatch(/^[.t=]$/);
    }
  }
});
