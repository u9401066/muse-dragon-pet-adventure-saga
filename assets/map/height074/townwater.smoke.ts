import { expect, test } from 'bun:test';
import { heights } from '../../../src/engine/landform/index.ts';
import { townStreams } from '../../../src/engine/landform/townwater.ts';
import { greyBed } from '../../../src/engine/landform/valleys.ts';
import { length, Lines, paceOf, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { survey } from './check-settlements.ts';

const world=realm(), {elevation}=heights();

test('三種格距由聚落中心試淹，都能在原高度接觸海岸或湖岸',()=>{
  for(const step of [2,1,.5]) for(const {name,fill,saddle} of survey(step)){
    expect(fill,`${name}，格距 ${step}，溢流點 ${saddle}`).toBeLessThan(.00001);
  }
},30000);

test('石磨溪與南溪順降到王城河，灰渡河口灣通海，沿線道路仍可走',()=>{
  for(const {name,path} of townStreams){
    const end=path.at(-1)!;
    if(name==='灰渡河口灣'){
      expect(world.rivers.lines[1]).toContainEqual(path[0]!);
      expect(world.isLand(...end)).toBe(false);
      expect(elevation(...end)).toBe(0);
    }else expect(world.rivers.lines[2]).toContainEqual(end);
    let prev=elevation(...path[0]!);
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1]!,[a,b]=path[i]!;
      const steps=Math.ceil(16*Math.hypot(a-x,b-y));
      for(let j=1;j<=steps;j++){
        const u=x+(a-x)*j/steps,v=y+(b-y)*j/steps,z=elevation(u,v);
        expect(z,name).toBeLessThanOrEqual(prev+.00001);
        if(world.verge(u,v)<=0)expect(paceOf(world.ground(u,v)),name).toBeGreaterThan(0);
        prev=z;
      }
    }
  }
});

test('灰渡與灰河之間整片河階平緩，西側留高坡，灰河幹流河床不動',()=>{
  // 從鎮到灰河，橫跨五公里，每 125 公尺檢查地勢。
  const {slope}=heights();
  for(let x=990;x<=1010;x+=.5) for(let y=1010;y<=1052;y+=.5){
    expect(elevation(x,y)).toBeLessThan(24);
    expect(slope(x,y)).toBeLessThan(.02);
  }
  let previous=elevation(1000,1010);
  for(let x=999.5;x>=980;x-=.5){
    expect(world.dryGround(x,1010)).toBe(true);
    const z=elevation(x,1010);
    expect(z).toBeGreaterThanOrEqual(previous);
    previous=z;
  }
  expect(previous).toBeGreaterThan(35);
  const grey=world.rivers.lines[1]!, total=length(grey);
  let arc=0;
  for(let i=1;i<grey.length;i++){
    const [x,y]=grey[i]!,[a,b]=grey[i-1]!;
    arc+=Math.hypot(x-a,y-b);
    if(x>=950 && x<=1040) expect(elevation(x,y)).toBeCloseTo(greyBed(arc/total),5);
  }
});

test('水車沿溝有落差，旅店鄰近的窪地有出口，兩座港鎮有低處的碼頭',()=>{
  const lines=new Lines(townStreams.map(t=>t.path));
  const bed=(p:Pt,radius:number)=>elevation(...lines.near(...p,radius)!.at);
  const above=bed([586.6,624.4],1),wheel=bed([580.6,634.8],1),below=bed([576.5,641.7],1);
  expect(above-wheel).toBeGreaterThan(10);
  expect(wheel-below).toBeGreaterThan(10);
  expect(bed([440,775],11)).toBeLessThan(193);
  const town=elevation(1000,1010);
  expect(town).toBeGreaterThanOrEqual(10);
  expect(town).toBeLessThan(15);
  expect(bed([1000,1010],4)).toBeLessThan(town);
  const port=elevation(590,1105);
  expect(port).toBeGreaterThan(8);
  expect(port).toBeLessThan(10);
  expect(elevation(593,1112)).toBeLessThan(port);
});
