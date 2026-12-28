import { alpineLake, spill, tarnCenter } from '../engine/landform/alpine.ts';
import { memo } from 'react';
import { Lines, type Hit, type Pt } from '../engine/realm.ts';
import { channelAt, courseNames, courses, surveyStreams, waterPaths } from '../engine/landform/hydrograph.ts';
import { brooks } from '../engine/landform/brooks.ts';
import { heights } from '../engine/landform/index.ts';
import { inferredStreams } from '../engine/landform/network.ts';
import { islandPeak, onIsland } from '../engine/landform/island.ts';
import { realm } from './realm.ts';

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
  const reach=2.8; // 測線與格網兩筆的外緣，加上格心取整誤差。
  const distance=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  return lines.map(({path,sink})=>{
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
    // 主河與八溪原先在距河心 1.2 格內收筆，補齊可順流到達的河口。
    const main=mapped.near(...end,1.2);
    if(main && main.d && (brooks[main.line-courseNames.length]?.r ?? main.line)===sink){
      const join=junction(end,main,mapped);
      if(join)return [...path,join];
    }
    return path;
  });
}

// 北海谷在 250 公尺格網上有一處淺窪。從測站和窪地出口分別沿已畫的溪段追流，
// 不連接填窪段、不另外描線，也不把同一條溪的水量算兩次。
function northSea(lines:ReturnType<typeof inferredStreams>) {
  const starts=new Map(lines.map(row=>[row.path[0]!.join(),row]));
  const north=new Set<typeof lines[number]>();
  const above=lines.find(row=>row.path.some(([x,y])=>x===680.5 && y===413.5));
  if(above)north.add(above);
  let next=starts.get('674.5,407.5');
  while(next && !north.has(next)){
    north.add(next);
    next=starts.get(next.path.at(-1)!.join());
  }
  return north;
}

// 只在看水文圖時展開格網。依流量分成三筆 SVG 路徑，避免為各段溪流建立獨立元件。
function prepare() {
  const r=realm(), lines=inferredStreams();
  const paths=tributaries(lines);
  const visible:Pt[][]=[], records:typeof lines=[];
  const strokes=['','',''];
  for(const [i,row] of lines.entries()){
    const band=row.flow<.6 ? 0 : row.flow<2 ? 1 : 2;
    let run:Pt[]=[];
    const finish=()=>{
      if(run.length>1){
        visible.push(run);records.push(row);
        strokes[band]+='M'+run.map(([x,y])=>x+' '+y).join('L');
      }
      run=[];
    };
    for(const p of paths[i]!) {
      if(r.fade(...p))finish(); else run.push(p);
    }
    finish();
  }
  return {step:r.mistStep,strokes,records,north:northSea(lines),lines:new Lines(visible),courses:waterPaths(r)};
}

// 只在白霧範圍改變時重建水文線。進出城鎮時可沿用同一份。
let cache:ReturnType<typeof prepare>|undefined;
function chart(){
  if(!cache || cache.step!==realm().mistStep) cache=prepare();
  return cache;
}

// 匯流口兩條線都能命中。優先讀出水系關係，避免點支流時只念出幹流的名字。
const mouths=[...brooks,...surveyStreams.filter(s=>outlets[s.name]===2).map(s=>({...s,r:2}))]
  .map(s=>({at:s.path.at(-1)!,note:s.name+'在這裡流進'+courseNames[s.r]+'。'}));
export function readWater(at:Pt):{at:Pt;note?:string}|undefined {
  const r=realm();
  if(r.fade(...at))return;
  if(Math.hypot(at[0]-islandPeak[0],at[1]-islandPeak[1])<=3) return {at:islandPeak};
  if(alpineLake(...at))return {at:tarnCenter};
  if(r.isLake(...at) || onIsland(...at))return {at};
  const mouth=mouths.find(p=>Math.hypot(p.at[0]-at[0],p.at[1]-at[1])<.5);
  if(mouth && !r.fade(...mouth.at)) return mouth;
  const main=channelAt(r,at), near=local.near(...at,3);
  const {lines,records,north}=chart(), test=lines.near(...at,3);
  // 測線畫在格網上方，落在筆畫內（半寬 1.3 格）時先讀測線，筆畫外仍能點鄰谷。
  if(near && !r.fade(...near.at) && (!test || near.d<=1.3 || near.d<=test.d+.6) && (!main || near.d<Math.hypot(main.at[0]-at[0],main.at[1]-at[1])))
    return {at:near.at,note:surveyStreams[near.line]!.name+'　沿著箭頭找找水往哪裡流。'};
  if(main && (!test || Math.hypot(main.at[0]-at[0],main.at[1]-at[1])<=test.d+.6))return {at:main.at};
  if(!test)return;
  const row=records[test.line]!;
  const dest=courseNames[row.sink] ?? (row.sink===5 ? '鏡湖' : '海洋');
  const note=(north.has(row)?'北海谷　':'')+'推估流向'+dest+'，這段末端集水約 '+Math.round(row.area)+' 平方公里，年平均流量每秒約 '+row.flow.toFixed(1)+' 立方公尺。';
  return {at:test.at,note};
}

export const WaterChart=memo(function WaterChart(){
  const {strokes,courses}=chart();
  return <svg className="river-lines" viewBox="0 0 1200 1680" role="img" aria-label="水文圖，箭頭指向下游，淺藍細線為推估溪流">
    <rect x="118" y="75" width="429" height="83" fill="#f8e9c1" rx="6"/>
    <text x="332" y="124" textAnchor="middle" fontSize="50" fontWeight="700" letterSpacing="10" fill="#422712">洛恩水文圖</text>
    <text x="332" y="150" textAnchor="middle" fontSize="18" fill="#422712">深藍為已標河道　淺藍為推估溪流</text>
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {strokes.map((d,i)=><path key={i} d={d} stroke="#267caa" strokeWidth={[1,1.55,2.1][i]} opacity=".78"/>)}
      {courses.map(({d,marks,minor,survey},i)=><g key={i}>
        <path d={d} stroke="#fff2c7" strokeWidth={minor?4.4:7} />
        <path d={d} stroke={survey?'#398cb3':'#005779'} strokeWidth={minor?2.6:4.5} />
        <path d={marks} stroke="#ffefb2" strokeWidth="1.3" fill={survey?'#28769b':'#003457'}/>
      </g>)}
    </g>
  </svg>;
});
