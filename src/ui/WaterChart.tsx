import { alpineLake, spill, tarnCenter } from '../engine/landform/alpine.ts';
import { memo } from 'react';
import { Lines, type Hit, type Pt } from '../engine/realm.ts';
import { channelAt, courseNames, courses, surveyStreams, waterPaths } from '../engine/landform/hydrograph.ts';
import { brooks } from '../engine/landform/brooks.ts';
import { heights } from '../engine/landform/index.ts';
import { inferredStreams } from '../engine/landform/network.ts';
import { islandPeak, onIsland } from '../engine/landform/island.ts';
import { kingdom } from './content.ts';
import { realm } from './realm.ts';
import levels from '../../assets/maps/kingdom-height.webp';

const local=new Lines(surveyStreams.map(s=>s.path));

// 和 drainage.json 的出口編號一致。兩條流向不同的溪，即使只隔一格也不能合筆。
const outlets:Record<string,number>={
  石磨溪:2, 南溪:2, 灰渡河口灣:6, 風切河:2, 北倉出海谷:6, 南嶺東谷:5, 冰斗湖出水口:6, 第二村溪:6,
};

// 格心到測線之間依距離分成 32 段的整數倍逐段驗坡。遇稜線或閉窪就留白，不用填窪高度代替地表。
function drains([x,y]:Pt,[a,b]:Pt) {
  const z=heights().elevation, n=32*Math.ceil(Math.hypot(a-x,b-y)/4);
  const start=z(x,y);
  let last=start;
  for(let j=1;j<=n;j++){
    const level=z(x+(a-x)*j/n,y+(b-y)*j/n);
    if(level>last+.00001)return false;
    last=level;
  }
  return !n || last<start-.00001;
}

// 河床有寬度，最接近的河心可能等高。沿河向下取半格試接，轉彎處再投回實際折線。
function junction(p:Pt,hit:Hit,lines:Lines){
  if(drains(p,hit.at))return hit.at;
  const [x,y]=hit.at;
  const next=lines.near(x+.5*Math.cos(hit.angle),y+.5*Math.sin(hit.angle),.5);
  if(next?.line===hit.line && drains(p,next.at))return next.at;
}

// 格網已有整條測線的流量。只收起同一條谷地的末段，不改計量值或原始格網。
export function tributaries(lines:ReturnType<typeof inferredStreams>){
  const mapped=new Lines([...courses(realm()),...brooks.map(b=>b.path)]);
  const incoming=new Map<string,number[]>();
  lines.forEach(({path},i)=>{
    const end=path.at(-1)!.join();
    if(!incoming.has(end))incoming.set(end,[]);
    incoming.get(end)!.push(i);
  });
  const heads=new Set(lines.map(row=>row.path[0]!.join()));
  const reach=2.8; // 測線與格網兩筆的外緣，加上格心取整誤差。
  const distance=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  // 幹流半寬 2.25 格，八溪半寬 1.3 格，再加最細推估線的半格。
  function bank(path:Pt[],sink:number){
    const main=mapped.near(...path.at(-1)!,2.25);
    if(!main || (brooks[main.line-courseNames.length]?.r ?? main.line)!==sink)return path;
    const margin=main.line<courseNames.length?2.25:1.8;
    if(main.d>=margin)return path;
    let i=path.length-1;
    while(i && mapped.near(...path[i-1]!,margin)?.line===main.line)i--;
    for(;i<path.length;i++){
      const p=path[i]!, hit=mapped.near(...p,margin)!;
      if(!hit.d)continue;
      const join=junction(p,hit,mapped);
      if(join)return [...path.slice(0,i+1),join];
    }
    return path;
  }
  const result=lines.map(({path,sink})=>{
    // 冰斗湖的測線只到岩檻外，格網從同一個出水格接著往下游走。
    if(sink===outlets.冰斗湖出水口 && distance(path[0]!,spill[0]!)<=Math.SQRT1_2){
      const lip=spill.at(-1)!;
      const i=path.findIndex(p=>distance(lip,p)<3.6 && drains(lip,p));
      if(i>0)return [lip,...path.slice(i)];
    }
    const end=path.at(-1)!, tail=local.near(...end,reach);
    if(tail && outlets[surveyStreams[tail.line]!.name]===sink){
      // 北岸同一出海口的最後幾格左右擺動，河口已在海上時多留半個格子的對角線。
      const mouth=surveyStreams[tail.line]!.path.at(-1)!;
      const margin=sink===6 && !realm().isLand(...end) && distance(end,mouth)<reach ? reach+Math.SQRT1_2 : reach;
      let i=path.length-1;
      while(i && local.near(...path[i-1]!,margin)?.line===tail.line)i--;
      for(;i<path.length;i++){
        const p=path[i]!, hit=local.near(...p,margin)!;
        const join=junction(p,hit,local);
        if(!join)continue;
        if(!i)return [];
        const run=path.slice(0,i+1);
        if(hit.d)run.push(join);
        return run;
      }
    }
    return heads.has(end.join()) ? path : bank(path,sink);
  });
  // 數條支流先在岸上交會，只剩最後一筆接進幹流。僅在每條來水都能各自順坡
  // 進入同一條河時，才把交會處移到河面上，以免切斷相連的溪段。
  for(const [i,path] of result.entries()){
    const line=lines[i]!;
    if(path.length!==2 || path.at(-1)===line.path.at(-1))continue;
    const sources=incoming.get(path[0]!.join());
    if(!sources || sources.some(j=>result[j]!==lines[j]!.path))continue;
    if(!mapped.near(...path[1]!,.0001) || sources.some(j=>lines[j]!.sink!==line.sink))continue;
    const joins=sources.map(j=>bank(lines[j]!.path,line.sink));
    if(joins.some((p,k)=>p===result[sources[k]!]))continue;
    sources.forEach((j,k)=>{result[j]=joins[k]!;});
    result[i]=[];
  }
  // 兩筆同谷的線可能因格心取整而略微錯開。若上游已接進測線，
  // 後段全程也在這條測線的筆幅和格心誤差內，就不再重複畫第二筆。
  for(const [i,path] of result.entries()){
    if(!path.length)continue;
    const head=path[0]!, sources=incoming.get(head.join());
    if(!sources || sources.some(j=>result[j]!.at(-1)===lines[j]!.path.at(-1)))continue;
    const same=local.near(...head,reach);
    if(same && outlets[surveyStreams[same.line]!.name]===lines[i]!.sink &&
       path.every(p=>local.near(...p,reach+Math.SQRT1_2)?.line===same.line))result[i]=[];
  }
  // 裁掉重複水線後，如果原本相接的兩段只剩一邊，沿原來的溪線補回接點。
  // 每輪只會還原格網河段，不會跨谷另接一條直線。
  let changed=true;
  while(changed){
    changed=false;
    for(const [i,row] of lines.entries()){
      const head=row.path[0]!, sources=incoming.get(head.join());
      if(!sources)continue;
      const visible=result[i]![0]===head;
      const connected=sources.some(j=>result[j]!.at(-1)===lines[j]!.path.at(-1));
      if(visible===connected)continue;
      if(connected)result[i]=row.path;
      else for(const j of sources)result[j]=lines[j]!.path;
      changed=true;
    }
  }
  return result;
}

// 北海谷的格網在數處淺窪斷筆。依 north-flows 的測站辨識同一谷地，
// 只認集水已達 500 平方公里的河段；不連接填窪段，也不重複加總水量。
const northStations=new Lines([[[680.5,413.5],[670.5,408.5],[656.5,411.5],[642.5,408.5],
  [630.5,402.5],[619.5,388.5],[607.5,374.5]]]);

// 只在看水文圖時展開格網。依流量分成三筆 SVG 路徑，避免為各段溪流建立獨立元件。
function prepare() {
  const r=realm(), lines=inferredStreams();
  const paths=tributaries(lines);
  const formal=[...courses(r).map((path,i)=>({name:courseNames[i]!,path})),...brooks,...surveyStreams];
  const visible:Pt[][]=[], records:typeof lines=[];
  const strokes=['','',''];
  for(const [i,row] of lines.entries()){
    const band=row.flow<.6 ? 0 : row.flow<2 ? 1 : 2;
    let run:Pt[]=[];
    const finish=()=>{
      if(run.length>1){
        visible.push(run);records.push(row);
        strokes[band]+='M'+run.map(([x,y])=>Math.round(x*100)/100+' '+Math.round(y*100)/100).join('L');
      }
      run=[];
    };
    for(const p of paths[i]!) {
      if(r.fade(...p))finish(); else run.push(p);
    }
    finish();
  }
  const index=new Lines(visible);
  return {step:r.mistStep,strokes,records,formal,lines:index,courses:waterPaths(r)};
}

// 只在白霧範圍改變時重建水文線。進出城鎮時可沿用同一份。
let cache:ReturnType<typeof prepare>|undefined;
function chart(){
  if(!cache || cache.step!==realm().mistStep) cache=prepare();
  return cache;
}

// 匯流口兩條線都能命中。優先讀出水系關係，避免點支流時只念出幹流的名字。
const mouths=[...brooks,...surveyStreams.filter(s=>outlets[s.name]===2).map(s=>({...s,r:2}))]
  .map(s=>({at:s.path.at(-1)!,name:s.name,note:s.name+'在這裡流進'+courseNames[s.r]+'。'}));
export function readWater(at:Pt):{at:Pt;note?:string;name?:string}|undefined {
  const r=realm();
  if(r.fade(...at))return;
  if(Math.hypot(at[0]-islandPeak[0],at[1]-islandPeak[1])<=3) return {at:islandPeak};
  if(alpineLake(...at))return {at:tarnCenter};
  if(r.isLake(...at) || onIsland(...at))return {at};
  const mouth=mouths.find(p=>Math.hypot(p.at[0]-at[0],p.at[1]-at[1])<.5);
  if(mouth && !r.fade(...mouth.at)) return mouth;
  const main=channelAt(r,at), near=local.near(...at,3);
  const {lines,records}=chart(), test=lines.near(...at,3);
  // 測線畫在格網上方，落在筆畫內（半寬 1.3 格）時先讀測線，筆畫外仍能點鄰谷。
  if(near && !r.fade(...near.at) && (!test || near.d<=1.3 || near.d<=test.d+.6) && (!main || near.d<Math.hypot(main.at[0]-at[0],main.at[1]-at[1])))
    return {at:near.at,name:surveyStreams[near.line]!.name,note:surveyStreams[near.line]!.name+'　沿著箭頭找找水往哪裡流。'};
  if(main && (!test || Math.hypot(main.at[0]-at[0],main.at[1]-at[1])<=test.d+.6))return {at:main.at,name:main.name};
  if(!test)return;
  const row=records[test.line]!;
  const dest=courseNames[row.sink] ?? (row.sink===5 ? '鏡湖' : '海洋');
  const north=row.sink===6 && row.area>=500 && northStations.near(...row.path.at(-1)!,4);
  return {at:test.at,note:(north?'北海谷　':'')+'推估流向'+dest+'。'};
}

// 等高線底圖上印字的地方，位置照 assets/map/atlas053/draw.ts。溪流畫完以後，把這幾塊底圖再蓋回來，線就不會穿過地名。
type Name=readonly [x:number,y:number,letters:number,size:number,space?:number,turn?:number];
const moved:Readonly<Record<string,Name>>={
  長明城:[600,850,3,34,6], 北倉鎮:[638,345,3,18], 騎士校場:[681,1106,4,18], 星塔:[973,437,2,20],
  舊渡口:[816,971,3,21], 東橋遺址:[820,1068,4,21], 衡塔:[521,320,2,21], 路塔:[964,1276,2,21],
};
const names=():Name[]=>[
  ...[...kingdom.regions.flatMap(r=>r.stops),...kingdom.villages,kingdom.practice,kingdom.center]
    .map(({name,at:[x,y]}):Name=>moved[name] ?? [x!,y!+26,name.length,22]),
  [512,405,4,22,5],[937,513,4,22,4],[393,620,3,19,3,-67],[792,762,2,20,5,72],[895,1154,2,15,3,81],[278,1065,2,17],
  [178,530,3,17],[351,904,4,17,2,-66],[978,819,3,17,2,48],
];
/** 字的外框，留一點紙邊 */
const frameOf=([x,y,letters,size,space=1,turn=0]:Name)=>{
  const w=letters*(size+space)+size*.2;
  return {x:-w/2,y:-size*.98,width:w,height:size*1.28,rx:size*.2,transform:`translate(${x} ${y}) rotate(${turn})`};
};

export const WaterChart=memo(function WaterChart(){
  const {strokes,courses}=chart();
  return <svg className="river-lines" viewBox="0 0 1200 1680" role="img" aria-label="水文圖，箭頭指向下游，淺藍細線為推估溪流">
    <rect x="118" y="75" width="429" height="83" fill="#f8e9c1" rx="6"/>
    <text x="332" y="124" textAnchor="middle" fontSize="50" fontWeight="700" letterSpacing="10" fill="#422712">洛恩水文圖</text>
    <text x="332" y="150" textAnchor="middle" fontSize="18" fill="#422712">深藍為已標河道　淺藍為推估溪流</text>
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {/* 先畫所有河岸，再畫水面和箭頭。支流匯入時，淺色岸線不會橫斷水口。 */}
      {courses.map(({d,minor},i)=><path key={i} d={d} stroke="#fff2c7" strokeWidth={minor?4.4:7}/>)}
      {strokes.map((d,i)=><path key={i} d={d} stroke="#267caa" strokeWidth={[1,1.55,2.1][i]} opacity=".78"/>)}
      {courses.map(({d,minor,survey},i)=><path key={i} d={d} stroke={survey?'#398cb3':'#005779'} strokeWidth={minor?2.6:4.5}/>)}
      {courses.map(({marks,survey},i)=><path key={i} d={marks} stroke="#ffefb2" strokeWidth="1.3" fill={survey?'#28769b':'#003457'}/>)}
    </g>
    <clipPath id="water-names">{names().map((n,i)=><rect key={i} {...frameOf(n)}/>)}</clipPath>
    <image href={levels} width={kingdom.size[0]} height={kingdom.size[1]} clipPath="url(#water-names)"/>
  </svg>;
});

export type RiverEntry={name:string;at:Pt};
// 只收正式河道，從中段往兩端找一個能點回同一條河的位置。
let directory:{step:number;rows:RiverEntry[]}|undefined;
export function riverDirectory(){
  const r=realm();
  if(directory?.step===r.mistStep)return directory.rows;
  const rows:RiverEntry[]=[];
  for(const {name,path} of chart().formal){
    if(r.fade(...path.at(-1)!))continue;
    for(let j=0;j<path.length;j++){
      const at=path[Math.floor(path.length/2)+(j%2?-1:1)*Math.ceil(j/2)]!;
      if(at && readWater(at)?.name===name){
        rows.push({name,at});
        break;
      }
    }
  }
  directory={step:r.mistStep,rows};
  return rows;
}
