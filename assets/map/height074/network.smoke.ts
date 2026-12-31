import { incision } from '../../../src/engine/landform/incision.ts';
import { sixSites } from './six-sites.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { test, expect } from 'bun:test';
import { inferredStreams } from '../../../src/engine/landform/network.ts';
import { channelAt, courses, surveyStreams, waterPaths } from '../../../src/engine/landform/hydrograph.ts';
import { islandPeak } from '../../../src/engine/landform/island.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import grid from '../../../src/engine/landform/drainage.json';
import { Realm, type Shape } from '../../../src/engine/realm.ts';
import { kingdom, terrain } from '../../../src/ui/content.ts';
import geography from '../../../src/content/maps/kingdom-shape.json';
import { realm, stations } from '../../../src/ui/realm.ts';
import { traceGrid } from './network.ts';
import { drainage } from './runoff.ts';

test('全境重算的水路可還原，流域包含直接入湖與入海，舊河道不算出湖河',()=>{
  const world=realm();
  drainage(1,g=>{
    expect(sixSites(g,1).fill).toBeLessThanOrEqual(.1);
    // 路塔東北方的低地須能向海排水，不能被新增支稜封住。溢流水位以分米儲存。
    const field=heights();
    let depth=0;
    for(let y=1199;y<1300;y++)for(let x=959;x<1098;x++){
      if(!world.isLand(x+.5,y+.5))continue;
      depth=Math.max(depth,g.levels[y*g.w+x]!/10-field.elevation(x+.5,y+.5));
    }
    expect(depth).toBeLessThan(.1);
    // 低一格不代表有出口。核對所有新下切處回填到溢流水位時的高度差。
    let pool=0;
    for(let p=0;p<g.levels.length;p++){
      const x=p%g.w+.5,y=Math.floor(p/g.w)+.5;
      if(incision(x,y)>.11)pool=Math.max(pool,g.levels[p]!/10-field.elevation(x,y));
    }
    expect(pool).toBeLessThanOrEqual(.11);
    const data=traceGrid(g);
    expect<typeof grid>(data.rows).toEqual(grid);
    expect(data.bySink.every(n=>n>0)).toBe(true);
    expect(data.cells+data.reverse+data.mapped).toBeLessThanOrEqual(data.candidates);
  });
  const rivers=inferredStreams();
  expect(rivers.length).toBeGreaterThan(1000);
  for (const {path,flow,area,sink} of rivers) {
    expect(flow>=.2 && area>=12 && sink>=0 && sink<=6).toBe(true);
    expect(path.every(([x,y],j)=>!j || Math.hypot(x-path[j-1]![0],y-path[j-1]![1])<=Math.SQRT2)).toBe(true);
  }
  expect(channelAt(world,islandPeak)).toBeUndefined();
  const expanded=new Realm(kingdom,geography as unknown as Shape,terrain,stations).retreat(4);
  const paths=waterPaths(expanded);
  const hidden=waterPaths(new Realm(kingdom,geography as unknown as Shape,terrain,stations));
  const bay=5+brooks.length+surveyStreams.findIndex(s=>s.name==='灰渡河口灣');
  expect(hidden[bay]!.d).toBe('');
  expect(paths[bay]!.d.length).toBeGreaterThan(0);
  expect(paths.length).toBe(5+brooks.length+surveyStreams.length);
  expect(paths.every(m=>!!m.marks && !m.d.includes('NaN'))).toBe(true);
  const out=courses(world)[4]!;
  expect(channelAt(world,out[25]!)?.name).toBe('鏡湖出湖河');
  expect(channelAt(world,out[25]!)!.section!.flow).toBeGreaterThan(100);
});

test('還原後的溪線沿坡下行，校場中央留空，沒有五公里的格網直尺線',()=>{
  const h=heights().elevation;
  let rise=0,longest=0,clearance=Infinity;
  for(const {path} of inferredStreams()){
    let dx=0,dy=0,length=0;
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1]!, [u,v]=path[i]!,a=u-x,b=v-y;
      if(a*dy!==b*dx || a*dx+b*dy<=0)length=0;
      length+=Math.hypot(a,b);
      longest=Math.max(longest,length);
      dx=a;dy=b;
      let z=h(x,y);
      for(let j=1;j<=16;j++){
        const px=x+a*j/16,py=y+b*j/16,next=h(px,py);
        rise=Math.max(rise,next-z); z=next;
        clearance=Math.min(clearance,Math.hypot(px-770,py-1100));
      }
    }
  }
  expect(rise).toBeLessThanOrEqual(.00001);
  expect(longest*.25).toBeLessThan(5);
  expect(clearance*.25).toBeGreaterThan(2);
});

import { schoolBeds, schoolRuns } from '../../../src/engine/landform/school-wash.ts';
import { schoolPosts } from '../../../src/ui/school-posts.ts';

test('校場淺溝沿用逆坡篩選後的水文線，西溝穿過路基，南門前水在路東',()=>{
  const lines=inferredStreams();
  const world=realm();
  for(const path of schoolRuns){
    const [x,y]=path[0]!;
    expect(lines.find(s=>s.path[0]![0]===x && s.path[0]![1]===y)?.path).toEqual(path);
    for(const p of path)if(p[1]>=1116 && p[1]<=1136){
      const road=world.roads.near(...p,6)!;
      expect(p[0]-road.at[0]).toBeGreaterThan(2);
    }
  }
  expect(world.ground(766.923,1110.575)).toBe('=');
  // 每一段的尾巴都接得到下一段，畫面上不會看到水忽然斷掉；南哨的樓不壓在溝上
  for(const [n,run] of schoolRuns.slice(0,-1).entries()){
    const [x,y]=run.at(-1)!,next=[...schoolRuns.filter((_,i)=>i!==n).flat(),...schoolBeds.map(([a])=>a)];
    expect(Math.min(...next.map(([a,b])=>Math.hypot(a-x,b-y)))).toBeLessThan(.3);
  }
  const [px,py]=schoolPosts.find(p=>p.id==='school-south')!.art!;
  expect(Math.min(...schoolRuns.flat().filter(([,y])=>Math.abs(y-py)<1).map(([x])=>px-x))).toBeGreaterThan(1);
});

import { schoolBrook } from '../../../src/ui/world/school-brook.ts';
import { SCALE as S } from '../../../src/engine/realm.ts';

test('南口地磚的溪面順坡且不壓車道與哨樓，水滲進礫灘後仍沿同一溝底轉彎',()=>{
  const {reaches}=schoolBrook(),z=heights().elevation;
  const world=realm(),[post,gate]=schoolPosts.find(p=>p.id==='school-south')!.art!;
  expect(reaches).toHaveLength(schoolRuns.length+schoolBeds.length);
  for(const {id,rows} of reaches){
    const run=schoolRuns[id],path=run??schoolBeds[id-schoolRuns.length]!;
    const first=rows[0]!,last=rows.at(-1)!;
    expect([first.x/S,first.y/S]).toEqual([...path[0]!]);
    expect([last.x/S,last.y/S]).toEqual([...path.at(-1)!]);
    if(!run){
      expect(rows.every(p=>p.wet===0)).toBeTrue();
      for(const p of [first,last]){
        const joint=reaches.slice(0,schoolRuns.length).flatMap(r=>[r.rows[0]!,r.rows.at(-1)!])
          .find(q=>p.x===q.x && p.y===q.y)!;
        expect(joint.wet).toBe(0);
        expect(joint.nx*p.nx+joint.ny*p.ny).toBeGreaterThan(.95);
      }
    }else expect(rows.some(p=>p.wet>0)).toBeTrue();
    for(let i=1;i<rows.length;i++){
      const p=rows[i-1]!,q=rows[i]!,x=q.x/S,y=q.y/S;
      expect(p.nx*q.nx+p.ny*q.ny).toBeGreaterThan(.95);
      if(run)expect(z(x,y)).toBeLessThanOrEqual(z(p.x/S,p.y/S));
      // 用滿水位檢查兩岸。車道西側和東岸水尺的間距不可被水面吃掉。
      if(y>1116 && y<1136)expect(world.roads.near(x,y,6)!.d-q.wet/S).toBeGreaterThan(2);
      if(y>gate-3 && y<gate+.4)expect(post-x-q.wet/S).toBeGreaterThan(1);
    }
  }
});
