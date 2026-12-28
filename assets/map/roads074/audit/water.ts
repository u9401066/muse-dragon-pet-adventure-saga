import { SCALE, type Pt } from '../../../../src/engine/realm.ts';
import { courses,courseNames } from '../../../../src/engine/landform/hydrograph.ts';
import { crossSection,section } from '../../../../src/engine/landform/river.ts';
import { brooks } from '../../../../src/engine/landform/brooks.ts';
import { channelsOf } from './streams.ts';
import { spans } from '../../../../src/engine/bridges.ts';
import { flagOf } from '../../../../src/content/crossings.ts';
import { drainage, type FlowGrid } from '../../height074/runoff.ts';
import { routes,world,z,distance,unit,write } from './routes.ts';
import { goals,point } from './story.ts';

type Path=readonly Pt[];
const mains=courses(world);
const channels=[
 ...mains.map((path,i)=>({path,key:courseNames[i]!,source:'河段',i})),
 ...brooks.map(({name,path},i)=>({key:name,source:'溪口上限',path,i})),

];
type Channel=typeof channels[number]&{ flow?:readonly number[] };
type Segment={water:Channel,a:Pt,b:Pt,index:number};
function cells(a:Pt,b:Pt,fn:(k:number)=>void) {
  for(let x=Math.floor(Math.min(a[0],b[0])/8);x<=Math.floor(Math.max(a[0],b[0])/8);x++)
    for(let y=Math.floor(Math.min(a[1],b[1])/8);y<=Math.floor(Math.max(a[1],b[1])/8);y++)fn(x*4096+y);
}
export function waterIndex(extra:readonly Channel[]=[],grid?:FlowGrid){
 const bins=new Map<number,Segment[]>();
 const names=new Map<number,string>();
 if(grid)for(const river of extra){
   if(!river.flow)continue;
   const [x,y]=river.path[0]!;
   let k=Math.floor(y)*grid.w+Math.floor(x);
   if(!Number.isFinite(k)||k<0||k>=grid.parent.length)throw Error('溪源超出格網 '+river.key);
   while(grid.parent[k]!==k){
     if(names.has(k))throw Error('兩條命名溪共用同一格或流向成環 '+river.key);
     names.set(k,river.key);
     k=grid.parent[k]!;
   }
 }
 const added=grid?[...channelsOf(grid,names),...extra.filter(w=>!w.flow)]:extra;
 for(const water of [...channels,...added]){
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
// 上下游各取至多五公里的河床落差，遇河源、交會點或海岸即截短。
function slope(water:Channel,index:number,p:Pt){
  function end(inc:number){
    let d=0,a=p;
    for(let i=index+(inc>0?1:0);i>=0&&i<water.path.length;i+=inc){
      const b=water.path[i]!,step=distance(a,b)*unit;
      if(!step)continue;
      if(step+d>=5){
        const t=(5-d)/step;
        return {d:5,h:z(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))};
      }
      d+=step;a=b;
      if(!world.isLand(...a))break;
    }
    return {d,h:z(...a)};
  }
  const a=end(-1),b=end(1);
  return (a.h-b.h)/(a.d+b.d);
}
function mark(flow:number,width:number,depth:number,speed:number,bank:number,angle:number){
  if(angle<35||bank>5)return '先另找兩岸緩坡或正交處';
  if(width>45&&speed<1.2&&bank<1.5)return '渡船候選，核枯水與洪水';
  if(width>25||flow>15)return '多孔石橋，查河床及橋臺';
  if(width>12||flow>4)return '石拱橋或分跨木橋';
  if(depth<.23&&speed<.45&&width<7)return '踏石候選，雨季禁涉';
  return width<6?'石板小橋':'木橋';
}
export function measure({p,km,angle,seg:{a,b,water,index}}:ReturnType<typeof scan>[number],grid:FlowGrid){
  const {key,source,i}=water;
  const idx=(pt:Pt)=>Math.floor(pt[1])*grid.w+Math.floor(pt[0]);
  const fall=slope(water,index,p);
  const upper=source==='溪口上限';
  const f=water.flow,t=distance(a,p)/distance(a,b);
  const flow=f?f[index]!*(1-t)+f[index+1]!*t:upper?brooks[i]!.flow:grid.runoff[idx(a)]!/31557.6;
  const q=source==='河段'?crossSection(mains[i]!,i,p)!.flow:flow;
  const info=fall>0&&q>0?section(0,fall,q*31557.6):undefined;
  const w=info?.width;
  const bank=w?banks(p,a,b,w/2+10):null;
  const advice=q<1?'涵洞、石板或踏石':info&&bank!==null?mark(q,info.width,info.depth,info.speed,bank,angle):'緩流段待量河槽';
  const row=[km.toFixed(3),key,...p.map(t=>t.toFixed(3)),angle.toFixed(1),source,q.toFixed(3),w?.toFixed(2)??'待測',bank?.toFixed(2)??'待測',banks(p,a,b,125).toFixed(2),banks(p,a,b,1000).toFixed(2),advice];
  return {row,q,info,bank,fall};
}
export function describe(hit:ReturnType<typeof scan>[number],grid:FlowGrid){
  return measure(hit,grid).row;
}
export const header='距起點公里,水系,X,Y,夾角度,流量口徑,年均立方公尺每秒,估寬公尺,兩岸高差公尺,各退125公尺高差,各退1公里高差,初篩';
// 遊戲橋面中心離實際路河交點可達 146 公尺。盤點和新路複查都用原路河心交點配對。
const roadHits=(bins=original)=>routes.flatMap(r=>scan(r.path,bins).map(h=>({r,h})));
export function namedBridges(existing=roadHits()){
  // 此表限有實測斷面模型的主河。新增橋另由 crossings070/active.smoke.ts 核對，不沿用主河的流量。
  return spans(world).filter(b=>world.rivers.near(b.x/SCALE,b.y/SCALE,.3)).map(b=>{
    const p:Pt=[b.x/SCALE,b.y/SCALE];
    const hit=existing.filter(v=>v.h.seg.water.source==='河段').sort((u,v)=>distance(p,u.h.p)-distance(p,v.h.p))[0]!;
    if(distance(p,hit.h.p)>2)throw Error('找不到實際橋位 '+b.gate.name);
    return {b,...hit};
  });
}
if(import.meta.main)drainage(1,g=>{
  const index=waterIndex([],g),existing=roadHits(index);
  const bridges=namedBridges(existing).map(({b,...hit})=>{
    const row=describe(hit.h,g);
    if(String(row.at(-1)).includes('渡船'))row[row.length-1]='保留有名橋，另查旁渡';
    return [flagOf(b.gate),b.gate.name,b.gate.material==='wood'?'木':'石',hit.r.id,...row];
  });
  if(bridges.length!==8||new Set(bridges.map(b=>b[0])).size!==8)throw Error('八橋對應異常');
  write('bridges','存檔旗標,名稱,現材質,道路,'+header,bridges);
  write('existing','代號,道路,'+header,existing.map(({r,h})=>[r.id,r.name,...describe(h,g)]));
  const rows=goals.flatMap(([a,b],i)=>scan([point(a),point(b)],index).map(h=>[i+1,a,b,...describe(h,g)]));
  write('screen','故事序,起點,終點,'+header,rows);
  console.log(bridges.length,existing.length,rows.length);
});
