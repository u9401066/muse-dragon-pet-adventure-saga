import { SCALE, type Pt } from '../../../../src/engine/realm.ts';
import { courses,courseNames } from '../../../../src/engine/landform/hydrograph.ts';
import { crossSection,section } from '../../../../src/engine/landform/river.ts';
import { brooks } from '../../../../src/engine/landform/brooks.ts';
import { inferredStreams } from '../../../../src/engine/landform/network.ts';
import { spans,flagOf } from '../../crossings070/bridges.ts';
import { drainage, type FlowGrid } from '../../height074/runoff.ts';
import { routes,world,z,distance,unit,write } from './routes.ts';
import { goals,point } from './story.ts';

type Path=readonly Pt[];
const mains=courses(world);
const channels=[
 ...mains.map((path,i)=>({path,key:courseNames[i]!,source:'河段',i})),
 ...brooks.map(({name,path},i)=>({key:name,source:'溪口上限',path,i})),
 ...inferredStreams().map(({path},i)=>({path,key:'推估溪'+i,source:'格網',i})),
];
type Channel=typeof channels[number]&{ flow?:readonly number[] };
type Segment={water:Channel,a:Pt,b:Pt,index:number};
function cells(a:Pt,b:Pt,fn:(k:number)=>void) {
  for(let x=Math.floor(Math.min(a[0],b[0])/8);x<=Math.floor(Math.max(a[0],b[0])/8);x++)
    for(let y=Math.floor(Math.min(a[1],b[1])/8);y<=Math.floor(Math.max(a[1],b[1])/8);y++)fn(x*4096+y);
}
export function waterIndex(extra:readonly Channel[]=[]){
 const bins=new Map<number,Segment[]>();
 for(const water of [...channels,...extra]){
  const {path}=water;
  for(let i=1;i<path.length;i++){
    const a=path[i-1]!,b=path[i]!,seg={water,a,b,index:i-1};
    if(!distance(a,b))continue;
    cells(a,b,k=>{if(!bins.has(k))bins.set(k,[]);bins.get(k)!.push(seg);});
  }
 }
 return bins;
}
const original=waterIndex();
export function scan(path:Path,bins=original){
  const found=new Map<string,{seg:Segment,p:Pt,km:number,angle:number}>();
  let km=0;
  for(let j=1;j<path.length;j++){
    const l=path[j-1]!,r=path[j]!,dx=r[0]-l[0],dy=r[1]-l[1],d=distance(l,r)*unit;
    const segs=new Set<Segment>();
    cells(l,r,k=>bins.get(k)?.forEach(s=>segs.add(s)));
    for(const seg of segs){
      const {a,b,water}=seg, u=b[0]-a[0],v=b[1]-a[1],x=a[0]-l[0],y=a[1]-l[1],det=dx*v-dy*u;
      if(Math.abs(det)<1e-10)continue;
      const t=(x*v-y*u)/det,s=(x*dy-y*dx)/det;
      if(Math.min(t,s)<-1e-8||Math.max(t,s)>1+1e-8)continue;
      const p:Pt=[l[0]+t*dx,l[1]+t*dy];
      if(!world.isLand(...p)||world.isLake(...p))continue;
      const angle=Math.atan2(Math.abs(det),Math.abs(dx*u+dy*v))*180/Math.PI;
      found.set(water.key+'@'+(km+t*d).toFixed(6),{seg,p,km:km+t*d,angle});
    }
    km+=d;
  }
  return [...found.values()].sort((a,b)=>a.km-b.km);
}
function banks(p:Pt,a:Pt,b:Pt,metres:number){
  const step=metres/(unit*1000*distance(a,b)),dx=(b[1]-a[1])*step,dy=(a[0]-b[0])*step;
  return Math.abs(z(p[0]+dx,p[1]+dy)-z(p[0]-dx,p[1]-dy));
}
function mark(flow:number,width:number,depth:number,speed:number,bank:number,angle:number){
  if(angle<35||bank>5)return '先另找兩岸緩坡或正交處';
  if(width>45&&speed<1.2&&bank<1.5)return '渡船候選，核枯水與洪水';
  if(width>25||flow>15)return '多孔石橋，查河床及橋臺';
  if(width>12||flow>4)return '石拱橋或分跨木橋';
  if(depth<.23&&speed<.45&&width<7)return '踏石候選，雨季禁涉';
  return width<6?'石板小橋':'木橋';
}
export function describe({p,km,angle,seg:{a,b,water,index}}:ReturnType<typeof scan>[number],grid:FlowGrid){
  const {key,source,i}=water;
  const idx=(pt:Pt)=>Math.floor(pt[1])*grid.w+Math.floor(pt[0]);
  const fall=(z(...a)-z(...b))/(distance(a,b)*unit);
  const upper=source==='溪口上限';
  const f=water.flow,t=distance(a,p)/distance(a,b);
  const flow=f?f[index]!*(1-t)+f[index+1]!*t:upper?brooks[i]!.flow:grid.runoff[idx(a)]!/31557.6;
  const info=source==='河段'?crossSection(mains[i]!,i,p):fall>0?section(0,fall,flow*31557.6):undefined;
  const w=info?.width, q=info?.flow??flow;
  const bank=w?banks(p,a,b,w/2+10):null;
  const advice=info&&bank!==null?mark(q,info.width,info.depth,info.speed,bank,angle):'緩流段待量河槽';
  return [km.toFixed(3),key,...p.map(t=>t.toFixed(3)),angle.toFixed(1),source,q.toFixed(3),w?.toFixed(2)??'待測',bank?.toFixed(2)??'待測',banks(p,a,b,125).toFixed(2),banks(p,a,b,1000).toFixed(2),advice];
}
export const header='距起點公里,水系,X,Y,夾角度,流量口徑,年均立方公尺每秒,估寬公尺,兩岸高差公尺,各退125公尺高差,各退1公里高差,初篩';
// 遊戲橋面中心離實際路河交點可達 146 公尺。盤點和新路複查都用原路河心交點配對。
const roadHits=()=>routes.flatMap(r=>scan(r.path).map(h=>({r,h})));
export function namedBridges(existing=roadHits()){
  return spans(world).map(b=>{
    const p:Pt=[b.x/SCALE,b.y/SCALE];
    const hit=existing.filter(v=>v.h.seg.water.source==='河段').sort((u,v)=>distance(p,u.h.p)-distance(p,v.h.p))[0]!;
    if(distance(p,hit.h.p)>2)throw Error('找不到實際橋位 '+b.gate.name);
    return {b,...hit};
  });
}
if(import.meta.main)drainage(1,g=>{
  const existing=roadHits();
  const bridges=namedBridges(existing).map(({b,...hit})=>{
    const row=describe(hit.h,g);
    if(String(row.at(-1)).includes('渡船'))row[row.length-1]='保留有名橋，另查旁渡';
    return [flagOf(b.gate),b.gate.name,b.gate.material==='wood'?'木':'石',hit.r.id,...row];
  });
  if(bridges.length!==8||new Set(bridges.map(b=>b[0])).size!==8)throw Error('八橋對應異常');
  write('bridges','存檔旗標,名稱,現材質,道路,'+header,bridges);
  write('existing','代號,道路,'+header,existing.map(({r,h})=>[r.id,r.name,...describe(h,g)]));
  const rows=goals.flatMap(([a,b],i)=>scan([point(a),point(b)]).map(h=>[i+1,a,b,...describe(h,g)]));
  write('screen','故事序,起點,終點,'+header,rows);
  console.log(bridges.length,existing.length,rows.length);
});
