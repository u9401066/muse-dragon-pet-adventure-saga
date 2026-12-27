import { writeFileSync } from 'node:fs';
import { brooks } from '../../../src/engine/landform/brooks.ts';
// 第二步只檢查選線草案。保留逐線交點，橋渡及待補水線各自以共用位置去重。
import type { Pt } from '../../../src/engine/realm.ts';
import { flagOf } from '../../../assets/map/crossings070/bridges.ts';
import { drainage,type FlowGrid } from '../../../assets/map/height074/runoff.ts';
import { distance,unit,write,z } from '../../../assets/map/roads074/audit/routes.ts';
import { scan,namedBridges,waterIndex,header,measure } from '../../../assets/map/roads074/audit/water.ts';

type Draft={id:number,name:string,path:Pt[]};
type River={key:'east'|'north',path:Pt[],flow:number[]};
const names={east:'風切河',north:'北海谷'};
export const draftHeader='故事序,道路,'+header+',方案,共用點,備註,共用X,共用Y,離共用點公里,平均坡降公尺每公里,橋頭高過水面公尺,引道,待補水線';
const bridges=namedBridges().map(({b,h})=>({p:h.p,key:h.seg.water.key,name:b.gate.name,flag:flagOf(b.gate)}));
type Hit=ReturnType<typeof scan>[number];
type Site={id:number;name:string;h:Hit;notes:string[];bridge:typeof bridges[number]|undefined;closed:boolean;residue:boolean}&ReturnType<typeof measure>;
type Group={pick:Site;sites:Site[];key:string};

export function draftScanner(flows:River[],grid:FlowGrid){
  if(flows.length!==2||new Set(flows.map(f=>f.key)).size!==2)throw Error('須提供風切河與北海谷');
  const index=waterIndex(flows.map(({key,path,flow},i)=>{
    if(!names[key]||path.length<2||path.length!==flow.length||!flow.every(q=>Number.isFinite(q)&&q>=0))
      throw Error('水量與格網河心未對齊 '+key);
    return {path,flow,i,key:names[key],source:'格網'};
  }),grid);
  return (path:Pt[])=>scan(path,index);
}
// 東門外的山溝小於全圖溪流的流域門檻。另查自然下坡的水格，不能直接補一條河。
function gateGully(path:Pt[],grid:FlowGrid) {
  const {parent,runoff,count,w,area}=grid;
  const at=(i:number):Pt=>[i%w+.5,Math.floor(i/w)+.5];
  const drains=[];
  for(let y=751;y<=796;y++)for(let x=602;x<=625;x++){
    const i=y*w+x,j=parent[i]!;
    if(i===j||j<0||count[i]!*area>=12||count[i]!*area<.4||z(...at(i))<=z(...at(j)))continue;
    drains.push({path:[at(i),at(j)],key:'東門外山溝',i,source:'小集水區'});
  }
  const crossings=scan(path,waterIndex(drains)).filter(h=>h.seg.water.source==='小集水區'&&h.km<12&&h.angle>=35);
  return crossings.sort((a,b)=>runoff[b.seg.water.i]!-runoff[a.seg.water.i]!)[0];
}

function places(drafts:Draft[],flows:River[],grid:FlowGrid){
  const find=draftScanner(flows,grid);
  const stone=drafts.find(r=>r.id===35),gully=stone&&gateGully(stone.path,grid);
  const sites:Site[]=[];
  for(const {id,name,path} of drafts){
    if(path.length<2||path.some(([x,y])=>!Number.isFinite(x+y)))throw Error('道路座標有誤 '+name);
    const hits=find(path);
    if(gully&&(id===35||id===8&&stone?.path.every((p,k)=>path[k]&&distance(p,path[k]!)<.001)))hits.push(gully);
    for(const h of hits.sort((a,b)=>a.km-b.km)){
      const notes:string[]=[], water=h.seg.water;
      const bridge=water.source!=='河段'?undefined:bridges.find(b=>b.key===water.key&&
        (b.flag==='bridge:tea'?id===95&&h.p[1]>757&&h.p[1]<765:distance(h.p,b.p)*unit<=.02));
      const closed=id===32||id===100;
      if(closed)notes.push('封閉舊路，不開放車行');
      if(id===1||id===3&&h.km<=8.1)notes.push('梨坡段需石橋木板面，關側留三柏');
      if(h===gully)notes.push('旁留石碑，季節性小溝，另查洪峰');
      if(water.source==='格網'&&z(...h.seg.a)<z(...h.seg.b))notes.push('回填後才有流路，先核查谷底');
      sites.push({id,name,h,notes,bridge,closed,residue:false,...measure(h,grid)});
    }
  }
  // 故事指定的是兩段小溪。若新路避開該溪，不可擅自把殘墩挪到幹流。
  for(const p of [[677,933],[812,974]] as const){
    const target=sites.filter(s=>s.id===12&&s.h.seg.water.source==='格網'&&distance(p,s.h.p)<10&&s.q>.6&&s.q<4)
      .sort((a,b)=>distance(a.h.p,p)-distance(b.h.p,p))[0];
    if(target)target.residue=true;
  }
  return sites;
}

function ferry(s:Site){return [22,23,24].includes(s.id)&&s.h.seg.water.key==='王城河'&&distance(s.h.p,[632,1105])<4;}
function groupSites(sites:Site[]){
  // 選既有橋或指定渡口，其次挑水量大且接近正交的位置。不以傳遞閉包把兩岸接成遠距離同一座橋。
  const priority=(s:Site)=>s.closed?0:s.bridge||ferry(s)||s.residue?4:s.q>=1?3:2;
  const candidates=[...sites].sort((a,b)=>priority(b)-priority(a)||b.h.angle-a.h.angle||b.q-a.q);
  const groups:Group[]=[], map=new Map<Site,Group>();
  for(const s of candidates){
    const w=s.h.seg.water.key;
    const possible=groups.filter(g=>g.pick.h.seg.water.key===w&&distance(g.pick.h.p,s.h.p)*unit<=3);
    possible.sort((a,b)=>distance(a.pick.h.p,s.h.p)-distance(b.pick.h.p,s.h.p));
    let group=possible[0];
    if(!group){
      const key=w+'@'+pair(s.h.p).join('／');
      group={pick:s,sites:[],key};
      groups.push(group);
    }
    group.sites.push(s);
    map.set(s,group);
  }
  return {groups,map};
}
function proposal(g:Group){
  const s=g.pick;
  if(s.closed)return '閉路勘查';
  if(s.bridge)return s.bridge.flag==='bridge:tea'?'移設原橋':'保留原橋';
  if(ferry(s))return '渡船';
  if(s.residue)return '殘墩踏石';
  if(s.q<1)return s.h.seg.water.key==='東門外山溝'?'石板':s.id>=41&&s.id<=90?'踏石':'涵洞';
  if(!s.info)return '橋址待測';
  if(s.info.width>25||s.q>15)return '多孔石橋';
  if(s.info.width>12||s.q>4||s.id===1)return '石拱或木橋';
  return s.info.width<6?'石板小橋':'木橋';
}
function pair(p:Pt){return p.map(n=>n.toFixed(3));}
// 預估橋臺在河槽兩側的水邊外十公尺，以原地面未墊土的低側為準。
function approach(s:Site){
  if(!s.info)return '待測';
  const {a,b}=s.h.seg,[x,y]=s.h.p;
  const step=(s.info.width/2+10)/(unit*1000*distance(a,b));
  const dx=(b[1]-a[1])*step,dy=(a[0]-b[0])*step;
  return (Math.min(z(x+dx,y+dy),z(x-dx,y-dy))-z(x,y)-s.info.depth).toFixed(2);
}
export function draftRows(drafts:Draft[],flows:River[],grid:FlowGrid){
  const sites=places(drafts,flows,grid),{groups,map}=groupSites(sites);
  const needs=(g:Group)=>proposal(g).includes('橋')&&g.pick.h.seg.water.source==='格網';
  const rows=sites.map(site=>{
    const {h,id,name,notes,row}=site,g=map.get(site)!,s=g.pick,kind=proposal(g);
    const offset=distance(h.p,s.h.p)*unit;
    if(s.bridge)notes.push(s.bridge.name+' '+s.bridge.flag);
    if(s.bridge?.flag==='bridge:tea')notes.push('移至石磨溪匯入王城河後');
    if(s.bridge?.flag==='bridge:persimmon')notes.push('原橋保留，另核東岸支溪');
    if(offset>.02)notes.push('引道尚需接至共用點');
    if(s.residue)notes.push('人行，洪水時禁涉');
    if(s.q>=1&&s.h.angle<35&&!ferry(s))notes.push('查斜交橋頭或調正引道');
    const bridge=kind.includes('橋');
    if(kind!=='渡船'&&String(row.at(-1)).includes('渡船'))row[row.length-1]='保留通航淨空，核枯水與洪水';
    const ramp=!bridge?'—':!s.info?'待測':z(...s.h.p)<250&&(s.info.width>25||s.q>15)?'兩端土堤引道':'量橋臺';
    return [id,name,...row,kind,g.key,notes.join('、'),...pair(s.h.p),offset.toFixed(3),site.fall.toFixed(3),
      bridge?approach(s):'—',ramp,needs(g)?'是':'否'];
  });
  const missing=groups.filter(needs).map(g=>{
    const {h,q,info}=g.pick;
    return [g.key,h.seg.water.key,...pair(h.p),q.toFixed(3),info?.width.toFixed(2)??'待測',proposal(g),
      [...new Set(g.sites.map(s=>s.id))].sort((a,b)=>a-b).join('／')];
  });
  return {rows,missing,groups};
}
// PR #210 第二版的故事條件。只驗這版草案，供局部試線用的 draftRows 仍接受任意路段。
function checkPlan(groups:Group[]){
  const check=(ok:boolean,note:string)=>{if(!ok)throw Error(note);};
  const on=(g:Group,id:number)=>g.sites.some(s=>s.id===id);
  const shared=(g:Group,...ids:number[])=>ids.every(id=>on(g,id));
  const sites=groups.flatMap(g=>g.sites);
  for(const g of groups){
    const s=g.pick;
    check(g.sites.every(t=>distance(s.h.p,t.h.p)*unit<=3),'離共用點超過三公里 '+g.key);
    check(!proposal(g).includes('橋')||g.sites.every(t=>t.q>=1),'小溪誤計為橋 '+g.key);
  }
  const ferries=groups.filter(g=>proposal(g)==='渡船');
  check(ferries.length===1&&shared(ferries[0]!,22,23,24),'王城河口須共用唯一渡船');
  check(groups.filter(g=>g.pick.residue&&on(g,12)).length===2,'五號路兩處殘墩');
  check(groups.some(g=>g.pick.h.seg.water.key==='灰河'&&shared(g,12,26)&&proposal(g).includes('橋')),'五號路灰河共用橋');
  check(!sites.some(s=>s.id===19&&s.h.seg.water.key==='灰河'),'第 19 線穿越灰河');
  check(sites.filter(s=>s.id===29&&distance(s.h.p,[959.5,948.5])<9).length===1,'第 29 線重複過溪');
  for(const b of bridges){
    const found=groups.filter(g=>g.pick.bridge===b);
    check(found.length===1,'原橋缺漏或重複 '+b.flag);
    if(b.flag==='bridge:tea')check(on(found[0]!,95)&&found[0]!.pick.h.p[1]>757,'奉茶橋應下移');
    if(b.flag==='bridge:paper')check(on(found[0]!,16),'第 16 線須走抄紙橋');
  }
  for(const [id,min] of [[1,1],[13,3],[14,2],[18,1]] as const)
    check(groups.filter(g=>on(g,id)&&proposal(g).includes('橋')).length>=min,'橋數不足，第 '+id+' 線');
  for(const [id,x,y,r] of [[6,1010,448,1],[10,706,411,1],[91,543,873,6]] as const)
    check(sites.some(s=>s.id===id&&distance(s.h.p,[x,y])<r),'推估溪斷流，第 '+id+' 線');
  check(sites.some(s=>s.id===35&&s.h.km<12&&s.h.seg.water.key==='東門外山溝'),'東門外山溝尚未接上');
}
// 沿格網追至下游已畫的河、湖或海。匯入同一股水後停止，避免重畫。
// 只供離線套圖，原始格心不可直接取代遊戲中的河岸或橋面。
function drawChannels(groups:Group[],grid:FlowGrid){
  const required=new Map<string,readonly Pt[]>();
  for(const group of groups){
    const water=group.pick.h.seg.water;
    if(water.source==='格網'&&proposal(group).includes('橋'))required.set(water.key,water.path);
  }
  const cell=([x,y]:Pt)=>Math.floor(y)*grid.w+Math.floor(x);
  const seen=new Set<number>();
  for(const path of required.values())for(const point of path.slice(0,-1))seen.add(cell(point));
  const lines=Array.from(required,([key,path])=>{
    const points=path.slice();
    let i=cell(points.at(-1)!);
    while(!seen.has(i)&&grid.parent[i]!==i){
      seen.add(i);
      i=grid.parent[i]!;
      points.push([i%grid.w+.5,Math.floor(i/grid.w)+.5]);
    }
    return {key,points};
  });
  const data={brooks:brooks.map(b=>b.path),lines};
  writeFileSync(import.meta.dir+'/draft-channels.json',JSON.stringify(data)+'\n');
  console.log('待補水道',lines.length);
}
if(import.meta.main){
  const drafts:Draft[]=await Bun.file(import.meta.dir+'/draft.json').json();
  const flows:River[]=await Bun.file(import.meta.dir+'/north-flows.json').json();
  drainage(1,g=>{
    const {rows,missing,groups}=draftRows(drafts,flows,g);
    checkPlan(groups);
    drawChannels(groups,g);
    write('draft-water',draftHeader,rows);
    write('draft-streams','共用點,水系,X,Y,年均立方公尺每秒,估寬公尺,方案,故事序',missing);
    console.log('道路',drafts.length,'過水紀錄',rows.length,'合併後',groups.length,'補溪',missing.length);
    console.log(Object.fromEntries([...new Set(groups.map(proposal))].map(k=>[k,groups.filter(g=>proposal(g)===k).length])));
  });
}
