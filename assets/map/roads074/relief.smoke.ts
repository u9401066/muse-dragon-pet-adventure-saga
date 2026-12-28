import {closedTo} from '../../../src/engine/quest.ts';
import {defaultSave} from '../../../src/save/types.ts';
import {zoneById} from '../../../src/ui/content.ts';
import {expect,test} from 'bun:test';
import {realm,roadPages,roadTraces} from '../../../src/ui/realm.ts';
import {paceOf,STROLL,SCALE,type Pt} from '../../../src/engine/realm.ts';
import {southRidge,saddle,southBasin,basinBank,crater} from '../../../src/engine/landform/south.ts';
import {rockFace} from '../../../src/engine/landform/relief.ts';

const r=realm();
const [x,y]=crater.center;
const d=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// 使用手機每秒 30 格的步幅與沿路走轉彎半徑。於第一個路點接回原路網後即可結束。
function walk(from:Pt,steps:Pt[]){
  let here=from;
  const stride=STROLL/SCALE/30;
  for(const p of steps){
    for(let n=0;d(here,p)>.55;n++){
      const t=stride/d(here,p);
      const next=r.step(...here,(p[0]-here[0])*t,(p[1]-here[1])*t);
      if((next.x===here[0] && next.y===here[1]) || n>5000) throw Error(`${from} 卡在 ${here}，目的地 ${p}`);
      here=[next.x,next.y];
    }
  }
  return here;
}

test('南嶺埡口和環形谷南口雙向可走，兩側岩面阻擋，舊存檔就近落在岩腳',()=>{
  const passages:[Pt,Pt][]=[[[390,1130],[420,1170]],[crater.center,[x,y+45]]];
  for(const [a,b] of passages){
    expect(d(walk(a,[b]),b)).toBeLessThan(.56);
    expect(d(walk(b,[a]),a)).toBeLessThan(.56);
  }
  for(const at of [...southRidge,[x,y-30] as Pt,[x-30,y] as Pt,[x+30,y] as Pt]){
    expect(r.ground(...at)).toBe('^');
    const foot=r.settle(...at);
    expect(d(foot,at)).toBeLessThanOrEqual(8);
    expect(paceOf(r.ground(...foot))).toBeGreaterThan(0);
    expect(r.settle(...foot)).toEqual(foot);
  }
});

test('同一組山腳輪廓決定岩地、石壁及碰撞，舊路、故事、觀察牌及航道仍在山外',()=>{
  for(const [a,b] of [[405,1150],crater.center] as Pt[]){
    for(let u=a-32;u<=a+32;u++) for(let v=b-32;v<=b+32;v++)
      if((r.massif(u,v)>.5)!==(r.ground(u,v)==='^')) throw Error(`岩地與腳點不符 ${u},${v}`);
  }
  for(const line of [...r.roads.lines,...r.trails.lines]) expect(line.every(p=>rockFace(...p)===0)).toBe(true);
  for(const {at} of [...r.stops,...r.stations,...r.spots,...roadPages,...roadTraces])
    expect(rockFace(...at)).toBe(0);
});

test('從谷底、山腳、埡口與鏡湖南岸按沿路走，縮減路點後也能走回路上',()=>{
  for(const p of [crater.center,basinBank,r.settle(...southBasin),saddle,[420,1115],[322,1115],[350,1080],[393,1065],[305,1133],
    [x-21,y-3],[x+21,y+1],[x,y-19],[x+4,y+30],...southRidge.map(p=>r.settle(...p))] as Pt[]){
    const route=r.route(p,[600,800]).filter((_,i)=>i%2===0);
    const join=route.findIndex(a=>r.ground(...a)==='=');
    expect(join,String(p)).toBeGreaterThanOrEqual(0);
    const q=walk(p,route.slice(0,join+1));
    expect(r.verge(...q)).toBeLessThan(.75);
  }
});

test('貼著湖岸找不到繞山節點時仍接回原大道',()=>{
  for(const p of [[338,1020.6],[335,1020.4]] as Pt[]){
    const path=r.route(p,[600,800]);
    expect(path.length).toBeGreaterThan(0);
    expect(d(path.at(-1)!,[600,800])).toBeLessThan(1);
  }
});

test('路塔回內陸，從月牙荒地雙向實走，潮塔任務完成前仍封路',()=>{
  const step=r.mistStep;
  try {
    r.retreat(99);
    const tower=r.stops.find(s=>s.name==='路塔')!.at;
    const old:Pt=r.stations.find(s=>s.name==='月牙荒地')!.at;
    expect(r.settle(1048,1297)).toEqual([1048,1297]);
    for(const [from,to] of [[old,tower],[tower,old]] as [Pt,Pt][]){
      const path=r.route(from,to);
      expect(path.length).toBeGreaterThan(0);
      expect(path.every(p=>r.isLand(...p)&&!r.isLake(...p))).toBeTrue();
      expect(d(walk(from,[...path,to]),to)).toBeLessThan(.56);
    }
    const z=zoneById('road-tower'), p=defaultSave().progress;
    p.flags.push('part-three-read-5','part-two-read-6');
    expect(closedTo(z,p)).toBeTrue();
    p.story['m6-first-hello']={beat:9,at:null,ending:'first-hello',turns:[]};
    expect(closedTo(z,p)).toBeFalse();
  }finally{r.retreat(step);}
});

import { school, schoolGate } from '../../../src/engine/landform/school.ts';
import { heights } from '../../../src/engine/landform/index.ts';

test('騎士校場環壁僅有南口，舊落點與場外十二方均能繞去門口',()=>{
  const openings:boolean[]=[];
  for(let i=0;i<360;i++){
    const a=i*Math.PI/180;
    const p:Pt=[school[0]+30*Math.cos(a),school[1]+30*Math.sin(a)];
    openings.push(paceOf(r.ground(...p))>0);
    if(rockFace(...p)>.5){
      const safe=r.settle(...p);
      expect(paceOf(r.ground(...safe))).toBeGreaterThan(0);
      expect(d(safe,p)).toBeLessThan(8);
    }
  }
  expect(openings.filter((v,i)=>v && !openings[(i+359)%360])).toHaveLength(1);
  expect(r.verge(...schoolGate)).toBeLessThan(0);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const from:Pt=[school[0]+42*Math.cos(a),school[1]+42*Math.sin(a)];
    const way=r.route(from,school).filter((_,j)=>j%2===0);
    expect(d(walk(from,[...way,school]),school)).toBeLessThan(.56);
  }
  const old:Pt=[761.16,1071.12];
  expect(r.ground(...old)).toBe("^");
  expect(heights().elevation(...old)).toBeGreaterThan(500);
  const foot=r.settle(...old);
  expect(d(walk(foot,r.route(foot,school)),school)).toBeLessThan(.56);
  const route=r.route(school,[600,800]);
  expect(route.some(p=>d(p,schoolGate)<1)).toBeTrue();
  expect(d(walk(school,route),[600,800])).toBeLessThan(.56);
  expect(rockFace(818,1144)).toBe(0);
});

test('校場的雨水向南排入海，250 和 125 公尺格網均可通水',()=>{
  const z=heights().elevation;
  for(const step of [1,.5]){
    for(let dx=-8;dx<=8;dx+=step)for(let dy=-8;dy<8;dy+=step){
      // 草場向兩側微傾，中央分水處南坡平緩，南口沖溝稍陡，縱坡均低於 0.5%。
      expect(z(x+dx,y+dy)-z(x+dx,y+dy+step)).toBeWithin(0,1.25*step);
    }
    for(let v=y;v<1224;v+=step) expect(z(x,v)).toBeGreaterThanOrEqual(z(x,v+step));
  }
});
