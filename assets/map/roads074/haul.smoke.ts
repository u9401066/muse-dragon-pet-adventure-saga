import {expect,test} from 'bun:test';
import {length,paceOf,type Pt} from '../../../src/engine/realm.ts';
import {snowRoad} from '../../../src/engine/landform/haul.ts';
import {heights} from '../../../src/engine/landform/index.ts';
import {realm} from '../../../src/ui/realm.ts';

const r=realm(), km=r.k.geo.kmPerUnit;
test('運糧大道經東門山溝，在十二彎後接回雪槽，兩段符合故事里程',()=>{
  const north=r.roads.lines[0]!;
  const mill=north.findIndex(([x,y])=>Math.hypot(x-575,y-632)<.55);
  const first=length(north.slice(0,mill+1))*km;
  expect(first).toBeGreaterThan(45);
  expect(first).toBeLessThan(50);
  expect(r.roads.near(610,765,.05)?.line).toBe(0);
  const way=snowRoad.map(([a,b])=>north.findIndex(([x,y])=>Math.hypot(a-x,b-y)<.01));
  expect(way.every((j,i)=>j>=0&&(!i||j<way[i-1]!))).toBe(true);
  const section=length(north.slice(way.at(-1)!,way[0]!+1))*km;
  expect(section).toBeGreaterThan(45);
  expect(section).toBeLessThan(60);
  expect(r.roads.near(877,1067,.1)?.line).toBe(3);
});

test('鏡湖全程走岸上，舊棧道存檔能上岸，繫鐘橋旁的岔路不再切過灰河',()=>{
  const coast=r.roads.lines[r.shore]!;
  expect(coast.every(([x,y])=>r.isLand(x,y)&&!r.isLake(x,y))).toBe(true);
  const old:Pt=[314,1084];
  expect(r.isLake(...old)).toBe(true);
  const next=r.settle(...old);
  expect(paceOf(r.ground(...next))).toBeGreaterThan(0);
  expect(Math.hypot(next[0]-old[0],next[1]-old[1])).toBeLessThan(10);
  expect(r.trails.lines[35]!.every(p=>r.dryGround(...p,.5))).toBe(true);
});

test('銀脊山路兩條岔道不再直下谷壁，沿途每隔至多二十五公尺量一次坡度',()=>{
  const z=heights().elevation;
  for(const i of [5,7]){
    const line=r.trails.lines[i]!;
    let steep=0;
    for(let k=1;k<line.length;k++){
      const [a,b]=line[k-1]!,[x,y]=line[k]!,d=Math.hypot(x-a,y-b)*km*1000,n=Math.ceil(d/25);
      let prev=z(a,b);
      for(let j=1;j<=n;j++){
        const h=z(a+(x-a)*j/n,b+(y-b)*j/n);
        steep=Math.max(steep,Math.abs(h-prev)*n/d);prev=h;
      }
    }
    expect(steep).toBeLessThan(.1);
  }
});
