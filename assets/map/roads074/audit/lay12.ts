/**
 * 開發用試排，不改遊戲。bun assets/map/roads074/audit/lay12.ts 重算並核對候選。
 * 有意調整才加 --write，既有手札代號與存檔均不使用此處的候選序號。
 */
import { strict as assert } from 'node:assert';
import { writeFileSync } from 'node:fs';
import { spans } from '../../../../src/engine/bridges.ts';
import { waterAt } from '../../../../src/engine/creeks.ts';
import { habitatAt } from '../../../../src/engine/landform/ecology.ts';
import { inCreek } from '../../../../src/engine/landform/streams.ts';
import { Lines, SCALE as S, sample, type Pt } from '../../../../src/engine/realm.ts';
import { TILE, tileUse } from '../../../../src/ui/world/land.ts';
import { habitatMix, pickPlant } from '../../../../assets/map/road051/mix.ts';
import { sitesOf, walkOf, relicsOf } from '../../../../assets/map/road051/observations.ts';
import { journeys } from '../journeys.ts';
import { w, walls, towns, fixtures, allMarks, d, f, measure, trip, gaps, windows, active,
  siteFile, loadSites, type Site, type Point, type Path } from './slots12.ts';
import { hinterland } from '../../../../src/ui/world/hinterland.ts';
import { roadPages, roadTraces } from '../../../../src/ui/realm.ts';

// 試排時只替舊的見聞留白，避免上次試排的見聞把自己擠走。
const occupied=new Lines([...roadPages.filter(p=>!p.id.startsWith('verge-')).map(p=>p.art),...roadTraces.map(t=>t.at)].map(p=>[p,p]));
const yards=hinterland(w,0,0,Math.max(...w.k.size)*S);
const nearFarm=([x,y]:Pt)=>yards.some(p=>Math.abs(x-p.x/S)<5.25 && Math.abs(y-p.y/S)<4.5);
// 已放進遊戲的圖腳通過同一套檢查後優先沿用，避免每回調田界都重排整段路。
const footKey=([x,y]:Pt)=>x.toFixed(5)+"/"+y.toFixed(5);
const previous=new Map(roadPages.filter(p=>p.id.startsWith("verge-")).map(p=>[footKey(p.at),footKey(p.art)]));
// 石磨鎮小橋前的里程秒，第一次選址與下方靠左複驗後的微調共用。
const millApproach=104.49;
const route=w.roads.lines.map((l,i)=>measure(w.roadIds[i]!,l));
const trails=w.trails.lines.map((l,i)=>measure('小徑'+i,l));
const wet=waterAt(w), bridges=spans(w);
const {hypot,abs,cos,sin,floor,min,max}=Math;
const block=[
  ...allMarks.flatMap(s=>[s.at,s.view?.at??s.roadside??s.at]),
  ...sitesOf(w).flatMap(s=>[s.at,s.mark]), ...walkOf(w).stops.flatMap(s=>[s.at,s.mark]),
  ...relicsOf(w).flatMap(s=>[s.stop,s.at]), ...w.spots.flatMap(s=>[s.at,s.mouth])];
const entrances=towns.flatMap(s=>'isle'in s&&s.isle?[s.at,s.isle]:[s.at]);
const uses=new Map<string,ReturnType<typeof tileUse>>();
function area(x:number,y:number){
  const X=floor(x/TILE)*TILE,Y=floor(y/TILE)*TILE,key=X+'/'+Y;
  let k=uses.get(key);
  if(!k)uses.set(key,k=tileUse(w,X,Y));
  return k;
}
type Trial={at:Pt; mark:Pt; sea:boolean; side:number; score:number; road:string; seconds:number};
type Choice=Site & {road:string; side:number; seconds:number; key:string; habitat:string; z:number};
const chosen:Choice[]=[];
const near=(p:Pt,z:Pt[],n:number)=>z.some(q=>abs(p[0]-q[0])<n&&d(p,q)<n);
function dry(x:number,y:number){
  return w.dryLand(x,y,.03)&&!wet(x,y)&&!walls.against(x,y,0,0)&&['.','=','t'].includes(w.ground(x,y));
}

// 圖腳和外圈均須是可站立的乾地。地磚提供田界、水圳、故事水域與樹木的留白。
function footprint(u:number,v:number){
  const x=u*S,y=v*S,use=area(x,y);
  if(use.byDitch(x,y)||occupied.near(u,v,1.2)||!w.dryLand(u,v,.8)||inCreek(u,v,.8)||w.verge(u,v)<1)return false;
  if(!['.','t'].includes(w.ground(u,v))||w.crag(u,v))return false;
  if(use.clearOfTrees&&!use.clearOfTrees(x,y,52,'rock-a'))return false;
  if(use.pools.some(p=>hypot(x-p.x,y-p.y)<p.radius+40))return false;
  if(use.farms.some(p=>abs(x-p.x)<p.rx+20&&abs(y-p.y)<p.ry+26))return false;
  if(fixtures.some(s=>abs(s.x-x)<(s.width??95)/2+34&&s.y>y-55&&s.y<y+(s.width??100)+20))return false;
  for(let j=0;j<8;j++)if(!dry(u+.64*cos(j*Math.PI/4),v+.64*sin(j*Math.PI/4)))return false;
  return true;
}

// 先挑寬鬆的路肩。窄處只縮短與鄰近物件的距離，兩個觸發範圍仍要分開。
function candidate(path:Path,p:Point,tight=false):Trial|undefined{
  const {x,y,nx,ny,t}=p,at:Pt=[x,y],sea=w.ground(x,y)==='b';
  if(p.id||nearFarm(at)||near(at,block,tight?2.91:3.85)||near(at,entrances,tight?5.08:5.6)||active(x,y,true))return;
  if(chosen.some(s=>d(at,s.at)<5.4||d(at,s.mark)<4.4))return;
  if(sea){
    if(w.coast.near(x,y,1.5))return;
  }else{
    if(!dry(x,y)||w.verge(x,y)>.01)return;
    if(bridges.some(b=>abs((x*S-b.x)*b.c+(y*S-b.y)*b.s)<b.span/2+S*1.35&&
      abs((y*S-b.y)*b.c-(x*S-b.x)*b.s)<125))return;
  }
  const seed=sample(Math.round(x*10),Math.round(y*10),84);
  const preferred=previous.get(footKey(at));
  let best:Trial|undefined;
  for(const side of (seed<.5?[1,-1]:[-1,1]))for(const k of (sea?[2.1,1.8]:[2.18,2.49,1.93])){
    const u=x+nx*k*side,v=y+ny*k*side,mark:Pt=[u,v];
    if(nearFarm(mark)||near(mark,block,tight?3.1:3.4)||near(mark,entrances,5.25))continue;
    if(chosen.some(s=>d(mark,s.mark)<4.5||d(mark,s.at)<4.1))continue;
    if(tight&&allMarks.some(m=>d(m.at,at)<(m.reach??1.5)+1.405||d(m.at,mark)<(m.reach??1.5)+1.51))continue;
    if(sea){
      if(w.ground(u,v)!=='b'||w.coast.near(u,v,1.35))continue;
    }else if(!footprint(u,v))continue;

    // 從停步點到景物一律留在同一岸。船上的觀察物也得留在航線水域。
    let ok=true;
    for(let j=1;j<=16;j++){
      const a=x+(u-x)*j/16,b=y+(v-y)*j/16;
      if((sea?w.ground(a,b)!=='b':!dry(a,b))||active(a,b,true)){ok=false;break}
    }
    if(!ok)continue;
    const density=sea?0:area(u*S,v*S).wild(u*S,v*S);
    // 圖腳稍偏畫面上方，讓出下方按鈕。固定地點的擾動量讓左右和距離有變化。
    const score=(preferred===footKey(mark)?1:0)+sample(floor(x*7),floor(y*9),541)*.7+.45*(v<=y?1:.2)+density*.2+
      .1*sample(floor(x*6),floor(y*7),side)+.12*(k===2.18?1:0);
    if(!best||score>best.score)best={at,mark,sea,side,score,road:path.name,seconds:t};
    if(!preferred||preferred===footKey(mark))break;
  }
  return best;
}

// 每一處保留抵達該點的最佳組合。前後留足通行時間，避免遇到窄岸便把後面的點排成一串。
function pick(path:Path,a:number,b:number,lim:number,extra=0){
  const parts=Math.ceil((b-a)/lim)+extra, goal=(b-a)/parts;
  let states=[{t:a,score:0,picks:[] as Trial[]}];
  for(let j=1;j<parts;j++){
    const next:typeof states=[];
    const low=max(b-lim*(parts-j),a+goal*j-3.4),high=min(a+lim*j,a+goal*j+3.4);
    for(let z=0;z<path.points.length;z++){
      const p=path.points[z]!,t=p.t;
      if(t<low||t>high||t<.1||t>path.len-.1||b-t<3.3)continue;
      if(z%3&&high-low>.75)continue;
      // 石磨鎮過橋前，兩側有田，先試原有的窄岸條件，仍不可碰到其他互動圈。
      const c=candidate(path,p)??(path.name==="silver-ridge"&&abs(t-millApproach)<.21?candidate(path,p,true):undefined);
      if(!c)continue;
      let best=-Infinity, prev:typeof states[number]|undefined;
      for(const s of states){
        const dt=t-s.t;
        if(dt>lim||dt<3.3||s.picks.some(q=>d(c.at,q.at)<5.4||d(c.mark,q.mark)<4.5||
           d(c.mark,q.at)<4.1||d(c.at,q.mark)<4.1))continue;
        const score=s.score+c.score-((dt-goal)/1.6)**2*.24-(s.picks.at(-1)?.side===c.side?.21:0)
          -(j===parts-1?((b-t-goal)/1.6)**2*.24:0);
        if(score>best){best=score;prev=s}
      }
      if(prev)next.push({t,score:best,picks:[...prev.picks,c]});
    }
    states=next;
    if(!states.length)return;
  }
  return states.sort((s,t)=>t.score-s.score)[0]?.picks;
}

const round=(p:Pt):Pt=>[+p[0].toFixed(5),+p[1].toFixed(5)];
function proposal(c:Trial,id:string):Choice {
  const {road,at,mark,sea,side,seconds}=c, [u,v]=mark;
  const mix=habitatMix(w,u,v);
  // key 僅提示可沿用的地表小物。ship 指船程，尚未指定海上的題材或圖。
  const key=sea?'ship':pickPlant(mix,'low',sample(floor(u*22),floor(v*22),22))??'rock-a';
  return {id,road,at:round(at),mark:round(mark),sea,reach:1.4,key,
    habitat:habitatAt(w,u,v).name,z:Math.round(mix.elevation),side,seconds:f(seconds)};
}
function add(c:Trial){
  const num=chosen.filter(p=>p.road===c.road).length+1;
  chosen.push(proposal(c,'edge-'+c.road+'-'+String(num).padStart(2,'0')));
}
for(const path of route){
  for(const {a,b,gap} of gaps(path,chosen)){
    if(gap<=11.5)continue;
    const rows=pick(path,a,b,11.43)??pick(path,a,b,11.81)??pick(path,a,b,11.43,1)??pick(path,a,b,11.85,1);
    assert(rows?.length,path.name+' 找不到可停步的路肩 '+[a,b]);
    rows.forEach(add);
  }
}

// 聯絡道從城鎮量，若新增位置落在其他主路，里程記到實際那一條路。
const nearest=(path:Path,at:Pt)=>path.points.reduce((p,q)=>d([p.x,p.y],at)<d([q.x,q.y],at)?p:q);
function fill(path:Path,a:number,b:number,target=(a+b)/2){
  const possible=path.points.filter(q=>q.t>a&&q.t<b);
  for(const tight of [false,true]){
    const trial:Trial[]=[];
    for(const q of possible){
      for(const h of tight?[0,-.27,.27,-.45,.45]:[0]){
        const c=candidate(path,{...q,x:q.x+q.nx*h,y:q.y+q.ny*h},tight);
        if(!c)continue;
        c.score-=abs(c.seconds-target)+abs(h);
        trial.push(c);
        break;
      }
    }
    const best=trial.sort((p,q)=>q.score-p.score)[0];
    if(!best)continue;
    if(!w.roadIds.includes(best.road)){
      const line=route[w.roads.near(...best.at,.81)!.line]!;
      best.road=line.name;
      best.seconds=nearest(line,best.at).t;
    }
    add(best);
    return true;
  }
  return false;
}

// 轉進故事支路後主路上的下一處見聞不再可見，分別從岔口兩側算到支路底。
for(const [i,s] of w.spots.entries()){
  const path=route[s.region===4?w.shore:s.region]!,trail=trails[i]!;
  const gate=nearest(path,s.mouth).t;
  for(const side of [-1,1]){
    const ahead=windows(path,chosen).filter(v=>side===-1?v.a<gate:v.b>gate);
    const prev=side===-1?ahead.at(-1):ahead[0];
    if(!prev||(prev.t-gate)*side+trail.len<=11.68)continue;
    const low=gate+side*1.7,high=gate+side*min(11.4-trail.len,(prev.t-gate)*side-1.4);
    fill(path,min(low,high),max(low,high),gate+side*3.7);
  }
}

// 城門的範圍較大，初次亮起的時間比中心早。正走看 a，反走看 b。
const pairs=Object.values(journeys).map(([a,b])=>trip(a,b));
for(const path of [...pairs,...route]){
  const events=windows(path,chosen);
  for(let j=1;j<events.length;j++){
    const v=events[j-1]!,u=events[j]!;
    if(max(u.a-v.a,u.b-v.b)>11.66)fill(path,v.t+1.95,u.t-1.95);
  }
}

// 實走後微調三處。石磨鎮避開小橋，無聲穀窖在兩個任務痕跡中間，北倉鎮退到岔路另一端。
// time 沿用這一版的里程秒。offset 沿法線，slide 順著路心微移。仍須通過相同的選址檢查。
for(const [id,time,offset,slide] of [
  ['edge-silver-ridge-08',millApproach,0,0],
  ['edge-silver-ridge-36',340.42,-.45,.025],
  ['edge-silver-ridge-37',455.8,0,0],
] as const){
  const i=chosen.findIndex(c=>c.id===id);
  assert(i>=0,'找不到待調整的候選 '+id);
  chosen.splice(i,1);
  const path=route[0]!;
  const p=path.points.reduce((l,q)=>abs(l.t-time)<abs(q.t-time)?l:q);
  const pick=candidate(path,{...p,x:p.x+offset*p.nx+slide*p.ny,y:p.y+offset*p.ny-slide*p.nx},true);
  assert(pick,'無法安置 '+id);
  chosen.splice(i,0,proposal(pick,id));
}

// 熄燈坡到埡口的鎮風石，中間有任務痕跡。從主路正對岔口的位置看另一側的草坡。
// 只讓這個路口可以停步，保留支路底的故事圈和兩條路面的留白。
const fork=w.spots.find(s=>s.region===2&&s.fork===8)!;
const wind=route[fork.region]!, gate=nearest(wind,fork.mouth).t;
const mouth=block.indexOf(fork.mouth);
assert(mouth>=0);
block.splice(mouth,1);
assert(fill(wind,gate-.12,gate+.36,gate+.05),'熄燈坡岔口無處停步');

// 運糧道接低語林時，原本只擦過蕨叢的互動圈。把站位拉回岔口，圖仍留在林側。
const junction=chosen.find(q=>q.id==='edge-whisperwood-06')!;
const approach=route.find(p=>p.name==='grain')!;
const last=approach.points.at(-1)!;
const x=last.x+.69, y=last.y-.55;
assert(d([x,y],junction.at)<1.2 && w.ground(x,y)==='=' && !active(x,y,true));
for(let i=0;i<=16;i++){
  const u=x+(junction.mark[0]-x)*i/16,v=y+(junction.mark[1]-y)*i/16;
  assert(dry(u,v)&&!active(u,v,true),'林側圖腳到岔口受阻');
}
junction.at=round([x,y]);
junction.reach=1.7;
junction.seconds=f(nearest(route.find(p=>p.name===junction.road)!,junction.at).t);

for(const path of [...route,...pairs,trip('長明城','石磨鎮'),trip('石磨鎮','三燈港')]){
  const longest=max(...gaps(path,chosen).map(g=>g.gap));
  console.log(path.name,'步行秒',f(path.len),'亮鈕中點最長秒',f(longest));
  assert(longest<=12,path.name+' 仍有超過十二秒的空檔');
}
console.log('候選',chosen.length,'其中船程',chosen.filter(s=>s.sea).length);
if(process.argv.includes('--write'))writeFileSync(siteFile,chosen.map(s=>JSON.stringify(s)).join('\n')+'\n');
else assert.deepEqual(chosen,loadSites(),'候選位置已變動，請核對後重跑試走');
