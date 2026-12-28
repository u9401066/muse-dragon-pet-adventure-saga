import { townStreams } from '../../../src/engine/landform/townwater.ts';
import { outletPath } from '../../../src/engine/landform/outlet.ts';
import { test,expect } from 'bun:test';
import { drainage, table, tributaryTable, share, lakeEvaporation } from './runoff.ts';
import { reaches } from '../../../src/engine/landform/reaches.ts';
import { section, crossSection } from '../../../src/engine/landform/river.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { climate } from '../../../src/engine/landform/climate.ts';
import { realm } from '../../../src/ui/realm.ts';
import { spans } from '../../../src/engine/bridges.ts';
import { spill } from './lake.ts';
import { coastalSpur,easternSpur } from '../../../src/engine/landform/spurs.ts';
import { southRidge,saddle } from '../../../src/engine/landform/south.ts';
import { SCALE, length, paceOf } from '../../../src/engine/realm.ts';

test('重新分水，分流只算一次，三條主河與出湖河連同海岸逕流及湖面蒸發的水量吻合',async()=>{
  const d=drainage(1,grid=>{
    // 250 公尺格心的年平均累積流量。這裡核對是否改流進鎮，不代表洪峰水位。
    for(const [x,y,radius,limit] of [[590,1105,2,1],[880,1078,6,3]] as const){
      let max=0;
      for(let j=y-radius;j<y+radius;j++)for(let i=x-radius;i<x+radius;i++){
        if(Math.hypot(i+.5-x,j+.5-y)<=radius)
          max=Math.max(max,grid.runoff[j*grid.w+i]!/31557.6);
      }
      expect(max).toBeGreaterThan(0);
      expect(max).toBeLessThan(limit);
    }
  });
  const root='src/engine/landform/';
  expect(table(d.stations)+tributaryTable(d)).toBe(await Bun.file(root+'reaches.ts').text());
  const total=(j:number)=>d.stations.reduce((n,t,i)=>i===3 ? n : n+t.at(-1)![j]!,0);
  expect(Math.abs(total(1)+d.direct-d.land)).toBeLessThan(.003);
  expect(Math.abs(total(3)+d.directWater+d.lakeArea*lakeEvaporation-d.totalWater-d.lakeRain)).toBeLessThan(.003);
  const upstream=d.stations[0]!.filter(row=>row[0]<=d.fork).at(-1)!;
  expect(d.lakeArea).toBeCloseTo(404,0);
  expect(d.stations).toHaveLength(5);
  expect(d.outletVolume).toBeCloseTo(d.stations[3]!.at(-1)![3]+d.lakeWater+d.lakeRain-d.lakeArea*lakeEvaporation,2);
  expect(d.stations[4]![0]![3]).toBeGreaterThanOrEqual(d.outletVolume-.001);
  expect(spill().level).toBeCloseTo(28,0);
  expect(d.lakeWater).toBeGreaterThan(0);
  expect(d.lakeRain).toBeGreaterThan(0);
  expect(spill().level).toBeCloseTo(spill(2).level,0);
  expect(d.transferred).toBeCloseTo(upstream[3]*share,2);
  expect(reaches[3]![0]![3]).toBeGreaterThanOrEqual(d.transferred);
},30000);

test('河寬、水深、平均流速與梯形斷面流量一致，八橋都找得到所在河段',()=>{
  for(const rows of reaches) for(const [,area,fall,v] of rows) {
    const s=section(area,fall,v);
    const bottom=s.width-3*s.depth, wet=(bottom+s.width)*s.depth/2;
    const radius=wet/(bottom+2*Math.hypot(1,1.5)*s.depth);
    expect(bottom).toBeGreaterThan(0);
    expect(s.speed*wet).toBeCloseTo(s.flow,6);
    expect(wet*radius**(2/3)*Math.sqrt(s.slope)/s.rough).toBeCloseTo(s.flow,6);
  }
  const world=realm(), bridges=spans(world).filter(b=>world.rivers.near(b.x/SCALE,b.y/SCALE,.3));
  expect(bridges).toHaveLength(8);
  for(const b of bridges) {
    const p=world.rivers.near(b.x/SCALE,b.y/SCALE,4)!;
    const s=crossSection(world.rivers.lines[p.line]!,p.line,p.at)!;
    expect(s.width).toBeGreaterThan(5);
    expect(s.width).toBeLessThan(150);
  }
});

test('八溪從山上流到河心，路肩與聚落可通行，舊存檔會移出水面',()=>{
  const world=realm(),h=heights().elevation;
  expect(brooks).toHaveLength(8);
  for(const {name,path,r} of brooks) {
    expect(r===4 ? outletPath : world.rivers.lines[r]).toContainEqual(path.at(-1)!);
    let prev=h(...path[0]!);
    for(const [i,p] of path.entries()){
      expect(world.ground(...p),name).toBe('~');
      expect(world.verge(...p),name).toBeGreaterThan(3);
      expect(world.ground(...world.settle(...p)),name).not.toBe('~');
      expect(world.fade(...p)).toBe(0);
      const [a,b]=path[Math.max(0,i-1)]!;
      for(let j=1;j<=8;j++) {
        const z=h(a+(p[0]-a)*j/8,b+(p[1]-b)*j/8);
        expect(z,name).toBeLessThanOrEqual(prev+.00001);
        prev=z;
      }
    }
  }
});

test('地理誌使用王國緯度與地勢，西面來風遇山增雨，背風面減雨',()=>{
  const high=climate(heights(),465,375), city=climate(heights(),600,800);
  expect(city.lat).toBe(42);
  expect(high.mean).toBeLessThan(city.mean);
  for(const sign of [1,-1]) {
    const field={elevation:(x:number)=>x<600?1000-sign*800:1000,slope:()=>0};
    const c=climate(field,600,800);
    expect((c.west-1)*sign).toBeGreaterThan(0);
    expect(c.runoff).toBeLessThan(c.rain);
    expect(c.seasons.reduce((a,b)=>a+b,0)).toBeCloseTo(c.rain);
  }
});

test('南嶺兩端向低丘延伸，東段留林坡，三燈港與山口仍可走',()=>{
  const line=[...coastalSpur.slice(1,-1),...southRidge,...easternSpur.slice(1,-1)].map(([x,y]):[number,number]=>[x,y]);
  expect(length(line)*.25).toBeCloseTo(97.22,1);
  const h=heights().elevation;
  expect(h(...line[0]!)).toBeLessThan(600);
  expect(h(...line.at(-1)!)).toBeLessThan(600);
  expect(h(525,1025)).toBeGreaterThan(1100);
  expect(h(525,1025)).toBeLessThan(1500);
  expect(h(590,1105)).toBeLessThan(100);
  expect(paceOf(realm().ground(...saddle))).toBeGreaterThan(0);
});

test('奉茶橋量上游，石磨溪匯入後才把兩股水相加',()=>{
  const line=realm().rivers.lines[2]!;
  const bridge=crossSection(line,2,[679.36,753.13])!;
  const mouth=townStreams.find(s=>s.name==='石磨溪')!.path.at(-1)!;
  const downstream=crossSection(line,2,mouth)!;
  expect(crossSection(line,2,[679.78,754.09])!.flow).toBeCloseTo(bridge.flow);
  expect(bridge.flow).toBeGreaterThan(140);
  expect(bridge.flow).toBeLessThan(150);
  expect(downstream.flow-bridge.flow).toBeGreaterThan(59);
  expect(bridge.width).toBeGreaterThan(55);
  expect(bridge.width).toBeLessThan(65);
});
