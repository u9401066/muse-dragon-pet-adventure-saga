import {bankPaths} from '../../map/roads074/bank-paths.ts';
import {bankSurvey} from '../../../src/ui/bank-survey.ts';
/** bun assets/ref/ways070/check.ts。以實際圖檔檢查路肩，並依 KingdomScene 的取樣頻率重播沿路走。 */
import '../../../src/ui/packs-all.ts';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SCALE, STROLL, type Pt } from '../../../src/engine/realm.ts';
import { FAR, places } from '../../../src/ui/content.ts';
import { START } from '../../../src/ui/flow.ts';
import { journeys } from '../../map/roads074/journeys.ts';
import { realm, roadTraces, waysides, roadPages, travelMarks } from '../../../src/ui/realm.ts';
import { BOARD, BOARD_ASPECT } from '../../maps/wayside/board.ts';
import { waysideGround } from '../../maps/wayside/ground.ts';
import { visits } from '../../maps/ways070/visits.ts';
import { nearestMark, nearestPlace } from '../../../src/engine/road-interactions.ts';
import { PER_METER } from '../../map/scale.ts';

const r = realm().retreat(3), ids = new Set(visits.map(v => v.id));
const marks = travelMarks(r,roadTraces,t=>t.sprite??'');
const dist = (p: Pt, q: Pt) => Math.hypot(p[0]-q[0],p[1]-q[1]);
const files = readFileSync(import.meta.dir + '/files.tsv','utf8').trim().split('\n');
assert.equal(files.length,68);
assert.equal(ids.size,68);
assert.equal(visits.filter(v=>v.action.startsWith('問')).length,28);
assert.equal(new Set(files.map(line => line.split('\t')[3])).size,68);
assert.equal(waysides.filter(w => ids.has(w.id)).length,2);
const extras=waysides.filter(w=>!ids.has(w.id));
for(const w of extras){
  assert.equal(nearestMark(marks,...w.at)?.id,w.id);
  for(const v of visits) assert(dist(w.art,v.art)>5,w.id+" 與 "+v.id+" 圖片太近");
}
let clearance = Infinity;
for (const [i,v] of visits.entries()) {
  const [file,dim,bytes,sha] = files[i]!.split('\t');
  assert(v.url.endsWith('/'+file));
  const data = readFileSync(v.url);
  assert.equal(data.length,+bytes!);
  assert.equal(createHash('sha256').update(data).digest('hex'),sha);
  const [w,h] = dim!.split('x').map(Number), height = (v.tall ?? BOARD)*PER_METER/SCALE;
  const width = height * (v.tall === null ? BOARD_ASPECT : w!/h!), foot = waysideGround(v.id,v.tall).foot;
  const sea = i>=38 && i<=43;
  assert.equal(r.ground(...v.at),sea?'b':'=',v.id);
  assert(dist(v.art,v.at) <= 3.5);
  assert.equal(nearestMark(marks,...v.at)?.id,v.id);
  assert.equal(nearestMark(marks,...v.art)?.id,v.id);
  assert(r.fade(...v.at)<.55 && r.fade(...v.art)<.55);
  for(let a=0;a<=12;a++) for(let b=0;b<=12;b++) {
    const x=v.art[0]+(a/12-.5)*width, y=v.art[1]+(b/12-foot)*height;
    assert(sea ? !r.isLand(x,y) : r.dryGround(x,y,.1),v.id+' 水陸不合');
    clearance=Math.min(clearance,r.verge(x,y,3));
    assert(clearance>.18,v.id+' 壓到路');
  }
}
console.log('圖檔、手札與互動點核對完成，最窄路肩像素', (clearance*SCALE).toFixed(1));
r.retreat(0);
assert(r.fade(...visits[67]!.at)>=.55);
assert(visits.slice(0,-1).every(v=>r.fade(...v.at)<.55 && r.fade(...v.art)<.55));
r.retreat(3);
for (const spot of r.spots) assert(!nearestMark(marks,...spot.at,spot.at)?.id.startsWith('roadside-'));
const stops = [...places,...FAR,...r.stations];
const pageIds=new Set(roadPages.map(w=>w.id));
// 新聯絡道兩端接在大道上，重播從聚落走到聚落，不能在岔口假設有按鈕。
const routes=r.roads.lines.map(line=>{
  const link=r.crossroads.find(c=>c.pts===line);
  return link ? journeys[link.id]!.map(name=>stops.find(s=>s.name===name)!.at) : line;
});
for(const fps of [30,60]) for(const reverse of [false,true]) {
  const seen = new Set<string>();
  let longest = 0, shortest = Infinity;
  // 燭市舊道通了之後，玻璃匠村到三燈港改走內陸更快。另經懸筆林重播海岸全線。
  for(const [index,line] of [...routes, r.roads.lines[r.shore]!].entries()) {
    const src = reverse ? line.at(-1)! : line[0]!, to = reverse ? line[0]! : line.at(-1)!;
    let p: Pt = dist(src,r.k.center.at)<.1 ? START : src;
    const via = index===r.shore ? r.stations.find(s=>s.name==='懸筆林')!.at : undefined;
    const path = (via ? [...r.route(p,via),...r.route(via,to)] : r.route(p,to)).filter((_,i)=>i%2===0);
    assert(path.length);
    path.push(to);
    let step = 0, last = 0, lastVisible = 0;
    const intervals: number[] = [];
    const found = new Set<string>();
    const tick = Math.ceil(fps*.14), speed=STROLL/SCALE/fps;
    for(const q of path) while(dist(p,q)>=.55) {
      if(step%tick===0) {
        const stop=nearestPlace(stops,...p);
        const id=stop?.name ?? nearestMark(marks,...p)?.id;
        if(id && (stop || pageIds.has(id)) && !found.has(id)) {
          if(found.size) {
            intervals.push((step-last)/fps);
            if((step-lastVisible)/fps>30)console.log('長段',Array.from(found).at(-1),id,(step-lastVisible)/fps);
            longest=Math.max(longest,(step-lastVisible)/fps);
            if((step-last)/fps<15) console.log('短段',Array.from(found).at(-1),id,(step-last)/fps);
            shortest=Math.min(shortest,(step-last)/fps);
          }
          last=step;found.add(id);
          if(!stop&&pageIds.has(id))seen.add(id);
        }
        // 和現役路網巡檢一致，空檔從上一個按鈕消失才開始算。
        if(id && (stop || pageIds.has(id))) lastVisible=step;
      }
      const k=speed/dist(p,q), next=r.step(...p,(q[0]-p[0])*k,(q[1]-p[1])*k);
      p=[next.x,next.y];
      assert(++step<600*fps,'未抵達 '+to);
    }
    assert(dist(p,to)<.55);
    // 長路容許疏密，避免日後又把每一站切成等距。
    assert(Math.max(...intervals)-Math.min(...intervals)>1, "整條道路接近等距 "+to);
    assert(stops.some(s=>dist(s.at,to)<3.6 && found.has(s.name)), '終點沒有按鈕 '+to);
  }
  console.log(fps,reverse?'回程':'去程',seen.size,'處，最短兩站間隔',shortest.toFixed(2),'最長無按鈕空檔',longest.toFixed(2));
  // 野外踏查須自己離開大道，分開重播，不能用支線補大道的互動間隔。
  for(const site of bankSurvey){
    assert(!seen.has(site.id),site.name+' 誤觸大道');
    const legs=bankPaths[site.id]!.slice(0,-1).concat([site.art]);
    if(reverse)legs.reverse();
    const speed=STROLL/SCALE/fps;
    let [x,y]=legs[0]!,frame=0;
    for(const [a,b] of legs.slice(1)){
      while(Math.hypot(a-x,b-y)>.05){
        const d=Math.hypot(a-x,b-y),s=Math.min(speed,d)/d;
        const p=r.step(x,y,(a-x)*s,(b-y)*s);
        x=p.x;y=p.y;
        if(frame%Math.ceil(fps*.14)===0&&nearestMark(marks,x,y)?.id===site.id)seen.add(site.id);
        assert(++frame<600*fps,site.name+' 無法到達');
      }
    }
    assert(seen.has(site.id),site.name);
  }
  // 東境村落、海角旗臺、北哨與瘦羊縫是離開大道後才看得到的地點。
  // 由互動範圍外步行靠近，不得借用這幾站縮短大道的空檔。
  for(const site of roadPages.filter(p=>['border-arch','border-flag','border-raft','school-north','cleft-sign','cleft-inside','cleft-outside','cleft-pen'].includes(p.id))){
    let reached=false;
    const speed=STROLL/SCALE/fps, tick=Math.ceil(fps*.14);
    for(let side=0;side<16&&!reached;side++){
      const a=(side+(reverse?8:0))*Math.PI/8, dx=Math.cos(a), dy=Math.sin(a);
      let x=site.at[0]+dx*3.5,y=site.at[1]+dy*3.5;
      if(!r.dryLand(x,y)||nearestMark(marks,x,y)?.id===site.id)continue;
      for(let frame=0;frame<fps*3;frame++){
        const p=r.step(x,y,-dx*speed,-dy*speed);
        x=p.x;y=p.y;
        if(frame%tick===0&&!nearestPlace(stops,x,y)&&nearestMark(marks,x,y)?.id===site.id){reached=true;break;}
      }
    }
    assert(reached,site.name+' 走近仍看不到按鈕');
    seen.add(site.id);
  }
  assert.deepEqual(seen,pageIds);
  assert(longest<=30);
}
