import { watercourses, wind } from './wind.ts';
import { escarpment } from './pass.ts';
import type { Pt, Shape } from '../realm.ts';

type Run = { a: Pt; dx: number; dy: number; d2: number; h: number; dh: number };
type Profile = (t:number) => number;
// 在既有水線外調整坡面。兩端的一階斜率都為零，遇到湖口或河口時保留淺灘。
const ease=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v);
function shoulder(kind:'sea'|'lake'|'river',x:number,y:number,t:number,base:number){
  if(t<=0||t>=1)return t;
  const blend=16*t*t*(1-t)*(1-t);
  if(kind==='river'){
    // 中游的河階有較平的階面和較陡的階邊。下游接到感潮平原以前收尾。
    const w=ease((base-110)/180)*ease((780-base)/210)
      *(x<500 ? ease((595-y)/38) : 1);
    const ledge=.43+.075*Math.sin(x*.18+y*.12);
    return t+w*blend*(.047*Math.tanh((t-ledge)*11)+.018*Math.sin(.16*x-.14*y));
  }
  if(kind==='lake'){
    // 湖東的山嘴與低谷相間，西側天然出湖口、南岸村落保留低緩坡地。
    const w=ease((x-307)/22)*ease((1090-y)/28);
    return t+blend*w*(.048+.085*Math.sin(.41*y-.11*x)+.043*Math.sin(.72*y+.23*x));
  }
  // 海岬處的山腳更靠近海岸。東岸留風切岩鼻，西岸與灣底仍為緩坡。
  const east=ease((x-1015)/31)*ease((674-y)/73)*ease((y-350)/54);
  const north=ease((x-310)/57)*ease((522-x)/47)*ease((290-y)/51);
  return t+blend*(east+north)*(.113+.066*Math.sin(.36*y+.21*x)+.036*Math.cos(.57*y-.41*x));
}

/** 求最接近的河段，在兩端高程間內插。把常用查詢距離也排進索引，沿路查詢只需看一格。 */
export function bands(reach:number, shelf=0, channel=false, rise=0, bend=0, kind?:Parameters<typeof shoulder>[0]) {
  const cells = new Map<number,Run[]>();
  const bin = (x:number) => Math.floor(x/reach);
  function add(points:Pt[], profile:Profile) {
    const arc=[0];
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i]!, [a,b]=points[i-1]!;
      arc.push(arc[i-1]!+Math.hypot(x-a,y-b));
    }
    const length=arc.at(-1)!;
    for(let i=1;i<points.length;i++){
      const a=points[i-1]!, [x,y]=points[i]!, dx=x-a[0], dy=y-a[1], d2=dx*dx+dy*dy;
      if(!d2) continue;
      const h=profile(arc[i-1]!/length);
      const run={a,dx,dy,d2,h,dh:profile(arc[i]!/length)-h};
      for(let j=bin(Math.min(y,a[1]))-1;j<=bin(Math.max(y,a[1]))+1;j++){
        for(let k=bin(Math.min(x,a[0]))-1;k<=bin(Math.max(x,a[0]))+1;k++){
          const key=j*4096+k;
          if(!cells.has(key)) cells.set(key,[]);
          cells.get(key)!.push(run);
        }
      }
    }
  }
  function carve(x:number,y:number, elevation:number, factor=1) {
    const candidates=cells.get(bin(y)*4096+bin(x));
    if (!candidates) return elevation;
    let closest=reach*reach, second=closest, level=elevation;
    for(const r of candidates){
      const u=x-r.a[0],v=y-r.a[1];
      const t=Math.max(0,Math.min(1,(u*r.dx+v*r.dy)/r.d2));
      const d2=(u-t*r.dx)**2+(v-t*r.dy)**2;
      if(d2<closest){second=closest;closest=d2;level=r.h+t*r.dh;}
      else if(d2<second)second=d2;
    }
    // 山谷急彎內側有兩段谷線同樣接近。依距離連續加權，谷心仍使用本段高程。
    // 寬谷容許兩側共同影響坡形。主河及小溪只接平岸上接近等距的窄帶，保留平底排水。
    // 溪岸內只混合接近等距的投影。直線上的下游端點不能拉低上游岸線，離岸後逐步放寬。
    const width=bend===1 && rise>0 ? .12+.88*ease((Math.sqrt(closest)-shelf)/.55) : bend;
    const span=width*Math.min(closest,reach*reach-closest);
    if(second-closest<span && (bend===1 || closest>shelf*shelf)) {
      let sum=0, weight=0;
      for(const r of candidates){
        const u=x-r.a[0],v=y-r.a[1];
        const t=Math.max(0,Math.min(1,(u*r.dx+v*r.dy)/r.d2));
        const d2=(u-t*r.dx)**2+(v-t*r.dy)**2;
        const k=1-(d2-closest)/span;
        if(k<=0)continue;
        sum+=k*k*(r.h+t*r.dh);
        weight+=k*k;
      }
      if(weight>0){
        // 主河兩岸的低地與舊河床交疊，保留故道剖面，只在外側接坡。
        const start=channel?3.4:shelf;
        const t=bend===1?1:Math.max(0,Math.min(1,(Math.sqrt(closest)-start)/.5));
        level=t===1?sum/weight:level+(sum/weight-level)*t*t*(3-2*t);
      }
    }
    const d=Math.sqrt(closest);
    const u=Math.max(0,d-shelf)/(reach-shelf);
    const t=kind ? shoulder(kind,x,y,u,level) : u;
    const bank=channel ? Math.min(2,(.11+.0038*level)*Math.max(0,(d-1.15))) : d*rise*factor;
    return level+bank+(elevation-level-bank)*t*t*(3-2*t);
  }
  return {add,carve};
}

export const lakeLevel=28;

/** 依既有山區、河階與平原兩岸的低處設計縱剖面。沿弧長每十分之一或二十分之一取高程（公尺）。
 * 河口有一段感潮平地，實際入海點之後由海岸線歸零。 */
const beds=[
  [1550,920,610,385,270,155,78,38,15,4,0],
  [665,610,530,360,300,251,205,155,112,98,87,74,61,45,28,21,12,8,4,2,0],
  [970,760,500,266,181,147,102,57,23,5,0],
];
function interpolate(bed:number[],t:number){
  const p=t*(bed.length-1),i=Math.min(bed.length-2,Math.floor(p));
  return bed[i]!+(bed[i+1]!-bed[i]!)*(p-i);
}

export const greyBed = (t:number) => interpolate(beds[1]!, t);

export function valleys(shape:Shape){
  const {rivers,lake}=watercourses(shape);
  // 鏡湖岸外一公里每格升 .75 公尺（3‰），再平順接回底圖。
  const shore=bands(14,0,false,0,0,'sea'),river=bands(19,2.1,true,0,.005,'river'),tarn=bands(18,4,false,.75,0,'lake');
  for(const path of [shape.land,...shape.isles]) {
    const ring=wind(path,3.3,.5,[],true);
    shore.add([...ring,ring[0]!],()=>0);
  }
  rivers.forEach((path,i)=>{
    const start=path[0]!;
    const bed=beds[i] ?? [river.carve(start[0],start[1],130),lakeLevel];
    river.add(path,t=>interpolate(bed,t));
  });
  tarn.add([...lake,lake[0]!],()=>lakeLevel);
  // 入湖分流的河心與淺灘不抬高，往兩岸才逐漸恢復湖岸緩坡。
  const inlet=bands(8,1.15);
  if (rivers[3]) inlet.add(rivers[3],()=>0);
  // 風切高原沿斷崖有窄稜。故道的遞降剖面在 basins.ts。
  const rim=bands(6);
  for(const cliff of shape.cliffs) rim.add(cliff,()=>240);
  return (x:number,y:number,z:number) => {
    const spine=rim.carve(x,y,0);
    const relief=Math.max(0,z+(spine ? spine*escarpment(x,y) : 0));
    return shore.carve(x,y,tarn.carve(x,y,river.carve(x,y,relief),inlet.carve(x,y,1)));
  };
}
