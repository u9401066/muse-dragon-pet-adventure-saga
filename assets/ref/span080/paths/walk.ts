/** 🔒 離線驗收。bun assets/ref/span080/paths/walk.ts 複驗，加 --write 重製同目錄的三張表。 */
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync } from 'node:fs';
import { roads, barriers } from '../../../../docs/roads080/routes.json';
import { bridges, culverts } from '../../../../docs/roads080/bridges.json';
import { forks, stations } from '../../../../docs/roads080/crossings.json';
import shape from '../../../../src/content/maps/kingdom-shape.json';
import { kingdom, terrain, places } from '../../../../src/ui/content.ts';
import { stations as original } from '../../../../src/ui/realm.ts';
import { HALF, Lines, Realm, SCALE, length, paceOf, type Pt, type Shape } from '../../../../src/engine/realm.ts';
import { waterAt } from '../../../../src/engine/creeks.ts';
import { Boarding } from '../../../../src/engine/ferry.ts';
import { cutOff } from '../../../../src/engine/landform/townwater.ts';
import { courses, courseNames } from '../../../../src/engine/landform/hydrograph.ts';
import { brooks } from '../../../../src/engine/landform/brooks.ts';
import { tributaries } from '../../../../src/engine/landform/tributaries.ts';

const { hypot, min, max, ceil, abs } = Math;
const km = kingdom.geo.kmPerUnit;
const round = (x:number, digits=3) => x.toFixed(digits);
const coord = (p:Pt) => p.map(x=>round(x,4)).join('／');
const distance = (a:Pt,b:Pt) => hypot(a[0]-b[0],a[1]-b[1]);
const lerp = (a:Pt,b:Pt,t:number):Pt => [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
const at = (p:number[]):Pt => [p[0]!,p[1]!];
const segments = roads.map(r=>({...r, pts:r.pts.map(at)}));
const land = segments.filter(r=>r.openKey!=='NEVER' && r.level!=='水路');
const find = (id:string) => segments.find(r=>r.id===id)!;
const ferry = find('grey-ferry'), closed = find('old-straight-1');
assert.equal(km,.25);
assert.equal(land.length,80);
assert.equal(ferry.kind,'渡口');
assert(closed.openKey==='NEVER' && barriers.some(b=>b.road===closed.id));

// 只換新實例的道路索引，保留遊戲的河湖、地形和島嶼。先搬故事點才讓 waterAt 建立溪床快取。
// 這裡比較 routes.json 的 80 段。路口故事只指定口和尾，沒有把兩點自行連成新路。
function create(interleave:boolean,active=land) {
  function lines(trail:boolean) {
    const group=active.filter(r=>(r.level==='小徑')===trail);
    const order=interleave ? [...group.filter((_,i)=>i%2===0),...group.filter((_,i)=>i%2===1)] : group;
    return new Lines(order.map(r=>r.pts));
  }
  return new Realm(kingdom,shape as unknown as Shape,terrain,original,r=>{
    Object.assign(r,{
      roads:lines(false), trails:lines(true), bridges:[], crossroads:[],
      spots:forks.map(f=>({region:kingdom.regions.findIndex(q=>q.name===f.region), fork:f.fork, mouth:at(f.mouth), at:at(f.at)})),
      stations:r.stations.map(s=>({...s,at:at(stations.find(q=>q.id===s.id)!.at)})),
    });
    return waterAt(r);
  }).retreat(4);
}
const r = create(false), other = create(true);
const wet = waterAt(r);
// ground 先看路面。另查路面下的水，不能因為腳下是路就算沒有水。
const isWater = (p:Pt) => !r.isLand(...p) || r.isLake(...p) || !!r.rivers.near(...p,HALF.river) || wet(...p);
const streams = [...courses(r).map((path,i)=>({path,name:courseNames[i]!})),...brooks,...tributaries];
const channels = new Lines(streams.map(s=>s.path));

// 從指定段的第一點算，保留每個折點。不把 at 改成路心，也不用 kmAlongRoad 反推座標。
function project(path:Pt[],p:Pt) {
  let d=Infinity,s=0,foot=path[0]!,sum=0;
  for(let i=1;i<path.length;i++) {
    const a=path[i-1]!, b=path[i]!, len=distance(a,b);
    const t=min(1,max(0,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(len*len||1)));
    const q=lerp(a,b,t), gap=distance(q,p);
    if(gap<d){ d=gap; foot=q; s=sum+t*len; }
    sum+=len;
  }
  return {foot,s,d};
}
const sites = [...bridges,...culverts].map((b,i)=>{
  const bridge=bridges[i], n=String(i-bridges.length+1).padStart(2,'0');
  const id=bridge?.id??'C'+n, road=find(b.road), p=at(b.at);
  const hit=project(road.pts,p);
  assert(hit.d<1,id+' 離指定路段超過一格');
  if(bridge)assert(road.bridges.some(mark=>mark===id),id+' 未列入路段的橋表');
  return {id,asset:bridge?.id??'drain-'+n,bridge,road,p,river:b.river,...hit};
});
assert(bridges.length===54 && culverts.length===75 && new Set(sites.map(b=>b.id)).size===129);

// 最長一步為 1 世界像素。用前一步真的落腳點走下一步，側滑也記為偏離。
function sample(path:Pt[]) {
  const dots=[path[0]!];
  for(let i=1;i<path.length;i++) {
    const a=path[i-1]!,b=path[i]!,n=ceil(distance(a,b)*SCALE);
    for(let j=1;j<n;j++) dots.push(lerp(a,b,j/n));
    dots.push(b);
  }
  return dots;
}
function walk(points:Pt[],reverse:boolean) {
  const dir=reverse?-1:1, start=reverse?points.length-1:0;
  let p=points[start]!;
  for(let i=start+dir;i>=0 && i<points.length;i+=dir) {
    const q=points[i]!, speed=paceOf(r.ground(...p));
    if(!speed)return '起步受阻 '+coord(p);
    const result=r.step(...p,(q[0]-p[0])/speed,(q[1]-p[1])/speed);
    p=[result.x,result.y];
    if(distance(p,q)>1e-7)return '偏離 '+coord(q);
  }
  return '通';
}
const both = (path:Pt[]) => [walk(path,false),walk(path,true)] as const;

// 取樣只用來找不同水陸性質的兩端，岸界在兩點之間二分夾取。
function shore(a:Pt,b:Pt) {
  let dry=a,water=b;
  for(let j=0;j<26;j++){
    const p=lerp(dry,water,.5);
    if(isWater(p)) water=p; else dry=p;
  }
  return dry;
}
type Contact = {from:Pt;to:Pt;name:string;nearest:Pt;gap:number;first:number;last:number};
function contacts(dots:Pt[]) {
  const runs:Contact[]=[];
  let current:Contact|undefined;
  for(const [i,q] of dots.entries()) {
    if(isWater(q)){
      if(!current){
        const from=i?shore(dots[i-1]!,q):q;
        runs.push(current={from,to:q,name:'其他水面',nearest:q,gap:Infinity,first:i,last:i});
      }
      const hit=channels.near(...q,HALF.river);
      if(hit && hit.d<current.gap) Object.assign(current,{name:streams[hit.line]!.name,nearest:q,gap:hit.d});
      current.last=i;
      current.to=q;
    } else if(current) {
      current.to=shore(q,dots[i-1]!);
      current=undefined;
    }
  }
  return runs;
}

// 比較「照原路逐步走」與「兩端按沿路走」。後者會自行選路，距離變短可能是另有捷徑。
function guide(world:Realm,path:Pt[]) {
  const a=path[0]!,z=path.at(-1)!;
  const f=world.route(a,z),b=world.route(z,a);
  const delta=[length(f)-length(path),length(b)-length(path)];
  const state=!f.length||!b.length?'無路徑':max(...delta)>.001?'繞遠':min(...delta)<-.001?'較短':'相符';
  return [state,f.length?round(length(f)*km):'—',b.length?round(length(b)*km):'—'];
}
const roadTable=[['段號','起點','終點','開放','陸路公里','去程步數','正走','反走','原序尋路','正向公里','反向公里','改序尋路','改序正向公里','改序反向公里']];
const waterTable=[['段號','對應過水點','現有水面','進水公里','出水公里','入水座標','出水座標','路心水面長公尺','距河心最近樣點','樣點距河心公尺']];
const walked=new Map<string,readonly string[]>();
const crossings=new Map<string,string>();
for(const road of [...land,ferry,closed]) {
  const dots=sample(road.pts), flows=contacts(dots);
  for(const flow of flows) {
    const lo=project(road.pts,flow.from).s,hi=project(road.pts,flow.to).s;
    const within=sites.filter(b=>b.road===road && lo<=b.s && b.s<=hi);
    for(const b of within)crossings.set(b.id,flow.name);
    waterTable.push([road.id,within.map(b=>b.id).join('、')||'無',flow.name,round(lo*km,5),round(hi*km,5),
      coord(flow.from),coord(flow.to),round((hi-lo)*km*1000,1),coord(flow.nearest),round(flow.gap*km*1000,1)]);
  }
  if(road===ferry){
    assert.equal(flows.length,1,'需重新確認灰渡的岸界');
    const {first,last,from,to}=flows[0]!;
    const west=both([...dots.slice(0,first),from]),east=both([to,...dots.slice(last+1)]);
    assert([...west,...east].every(v=>v==='通'),'灰渡陸側無法抵達岸界');
    const westDrain=sites.find(b=>b.id==='C47')!;
    assert(westDrain.road===road && westDrain.s<project(road.pts,from).s,'C47 不在西岸陸段');
    walked.set('C47',west);
    assert(both(dots).every(v=>v!=='通'),'灰渡水段被當成可步行路面');
    walked.set('grey-rope',['兩岸通，水段止步','兩岸通，水段止步']);
    for(const [p,q] of [[from,dots[first]!],[to,dots[last]!]] as const){
      const offer=new Boarding().step(r,...p,{x:q[0],y:q[1]},true);
      console.log('渡岸',coord(p),'登船提示',offer?'有':'無','讀檔落點',coord(r.settle(...p)));
    }
    const end=road.pts.at(-1)!;
    console.log('灰渡東岸',coord(end),'判為孤島',cutOff(...end)?'是':'否','讀檔落點',coord(r.settle(...end)));
    continue;
  }
  const result=both(dots);
  if(road===closed){
    assert(sites.find(b=>b.id==='C65')!.road===closed,'請確認封住的涵洞編號');
    walked.set('C65',result.map(v=>v==='通'?'離路可走，需封阻':v));
    continue;
  }
  assert(result.every(v=>v==='通'),road.id+' '+result.join('／'));
  for(const b of sites)if(b.road===road)walked.set(b.id,result);
  roadTable.push([road.id,road.from,road.to,road.openKey,round(length(road.pts)*km),String(dots.length-1),...result,
    ...guide(r,road.pts),...guide(other,road.pts)]);
}
// 石橋在兩段共用的端點，補走穿越端點的一整段。草底下的封路不加入。
const joint=[...find('village-bridge').pts,...find('cape-path').pts.slice(1)];
assert(both(sample(joint)).every(v=>v==='通'),'四村石橋接縫受阻');

const table=[['編號','圖表編號','段號','開放','畫法','原座標','路心垂足','離路心公尺','表列公里','垂足公里','相差公尺（實減表）','指定水名','垂足下現有水面','正向','反向','接入提醒']];
for(const b of sites) {
  const {id,road,s,bridge}=b, diff=bridge ? s*km-bridge.kmAlongRoad : null;
  assert(isWater(b.foot)===crossings.has(id),id+' 垂足與水陸區間不符');
  const draw=road.drawnKm && !road.drawnKm.some(([a,z])=>a!<=s*km && s*km<=z!)?'隱線':road.look;
  const notes:string[]=[];
  if(diff!==null && abs(diff)>.25) notes.push('改以垂足排里程');
  if(id==='grey-rope')notes.push('需內河登船與東岸讀檔規則');
  if(id==='C47')notes.push('西岸陸段');
  if(id==='C65')notes.push('封路外觀不等於阻擋');
  if(id==='story-stone')notes.push('接 village-bridge，現有第二村溪不在此處');
  if(id==='stele')notes.push('保留原座標，補引道');
  if(id==='fifth-long'||id==='fifth-short')notes.push('由踏石過水');
  if(draw==='隱線')notes.push('保持可走，不補畫草原中段路面');
  const result=walked.get(id);
  assert(result,id+' 未驗收');
  table.push([id,b.asset,road.id,road.openKey,draw,coord(b.p),coord(b.foot),round(b.d*km*1000),bridge?.kmAlongRoad.toFixed(2)??'',
    round(s*km,5),diff===null?'':round(diff*1000,1),b.river,crossings.get(id)??'無',...result,notes.join('、')]);
}
// 套用獨立補丁後可以檢查各批路段。霧全退，這裡只驗路圖，開放時機仍由遊戲決定。
const patched=process.argv.includes('--patched');
if(patched){
  assert(!process.argv.includes('--write'),'驗證補丁時保留原始對照表');
  const stages=['START','g3','g4','g5','g6','g7'];
  let count=0;
  for(const [i,stage] of stages.entries()){
    const active=land.filter(t=>stages.slice(0,i+1).includes(t.openKey));
    const trial=create(false,active);
    for(const road of active){
      const [status]=guide(trial,road.pts);
      const shortcut=road.id==='haul-road-2' && active.some(t=>t.id==='scale-north');
      assert.equal(status,shortcut?'較短':'相符',stage+' '+road.id+' '+status);
      count+=2;
    }
  }
  const live=new Realm(kingdom,shape as unknown as Shape,terrain,original,waterAt);
  const stops=[...places.filter(s=>s.name!==kingdom.center.name),...live.stations,...live.spots];
  for(const {at:p} of stops){
    const path=live.route(kingdom.center.at,p);
    assert(path.length>2 && distance(path.at(-1)!,p)<3,'舊路網無法到達 '+coord(p));
  }
  console.log('驗過補丁，新路段雙向尋路共',count,'趟，舊路網可達',stops.length,'處');
}
for(const [file,rows] of [['walk.csv',table],['water.csv',waterTable],['routes.csv',roadTable]] as const) {
  if(patched && file==='routes.csv'){
    for(const row of rows.slice(1))assert.deepEqual(row.slice(8,11),row.slice(11),row[0]+' 的尋路結果受排列影響');
    continue;
  }
  const path=import.meta.dir+'/'+file;
  const csv='\ufeff'+rows.map(row=>{
    assert.equal(row.length,rows[0]!.length,file+' 欄數不符');
    return row.map(value=>/[",\r\n]/.test(value)?'"'+value.replaceAll('"','""')+'"':value).join(',');
  }).join('\n')+'\n';
  if(process.argv.includes('--write')) writeFileSync(path,csv);
  else assert(readFileSync(path,'utf8')===csv,file+' 與本次量測不符，請檢視差異');
  console.log(file,rows.length-1,'筆');
}
console.log('有現成水面',crossings.size,'處。水面接觸未對到過水點',waterTable.slice(1).filter(t=>t[1]==='無').length,'處。');
