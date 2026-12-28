import type { Pt } from '../../../src/engine/realm.ts';
import type { Field } from '../../../src/engine/landform/index.ts';
import { encodeSteps } from '../../../src/engine/landform/steps.ts';

type Elevation=Field['elevation'];
// 各格間再驗 32 點，最長一段約 354 公尺。不能用填窪後的水位代替地面。
export function falls(h:Elevation,[x,y]:Pt,[u,v]:Pt){
  let z=h(x,y);
  for(let j=1;j<=32;j++){
    const next=h(x+(u-x)*j/32,y+(v-y)*j/32);
    if(next>z+.00001)return false;
    z=next;
  }
  return true;
}

// 格網只決定集水和出口。保留交會點，內點依實際坡向解出連續的河心。
// 以格心到格心為初值，抑制偏離原谷、坡向差和急折；遇鄰溪縮窄搜尋範圍。
export function channelSteps(cells:number[],w:number,trace:Uint8Array,h:Elevation) {
  const base:Pt[]=cells.map(k=>[k%w+.5,Math.floor(k/w)+.5]);
  const last=cells.length-1;
  const here=new Set(cells);
  const limit=cells.map((k,i)=>{
    if(!i||i===last)return 0;
    let width=1.8;
    for(let b=-5;b<=5;b++)for(let a=-5;a<=5;a++){
      const p=k+b*w+a;
      if(trace[p] && !here.has(p))width=Math.min(width,Math.hypot(a,b)*.32);
    }
    return width;
  });
  // 半格中央差分。投影到橫坡，沿河方向的取樣間隔由原折線決定。
  const fall=base.slice(1).map(([a,b],i):Pt=>{
    const [u,v]=base[i]!,x=(a+u)/2,y=(b+v)/2,dx=a-u,dy=b-v;
    const gx=h(x-.5,y)-h(x+.5,y),gy=h(x,y-.5)-h(x,y+.5);
    const cross=(dx*gy-dy*gx)/Math.max(.01,Math.hypot(gx,gy)*Math.hypot(dx,dy));
    return [-cross*dy,cross*dx];
  });
  let next=base;
  for(let pass=0;pass<36;pass++){
    const prev=next;
    next=base.map(([x,y],i):Pt=>{
      if(!i||i===last)return [x,y];
      const [a,b]=prev[i-1]!,[u,v]=prev[i+1]!,[p,q]=fall[i-1]!,[r,s]=fall[i]!;
      const dx=(a+u-2*x+.8*(p-r))/2.04,dy=(b+v-2*y+.8*(q-s))/2.04;
      const f=Math.min(1,limit[i]!/Math.max(.001,Math.hypot(dx,dy)));
      return [x+f*dx,y+f*dy];
    });
  }
  // 儲存前先量化回遊戲讀到的精度。某段跨向上坡，只收回相鄰點，再檢查兩側。
  const offset=next.map(()=>1);
  const move=(i:number):Pt=>{
    const [x,y]=base[i]!,[a,b]=next[i]!;
    return [x+Math.round(64*(a-x)*offset[i]!)/64,y+Math.round(64*(b-y)*offset[i]!)/64];
  };
  const path=next.map((_,i)=>move(i));
  for(let j=1;j<=last;){
    const [x,y]=path[j-1]!,[a,b]=path[j]!;
    if(Math.hypot(a-x,b-y)>.25 && falls(h,path[j-1]!,path[j]!)){j++;continue;}
    for(const i of [j-1,j]){
      offset[i]!*=.5;
      path[i]=move(i);
    }
    if(offset[j]!<.001 && offset[j-1]!<.001)throw Error('原格線逆坡 '+cells[j]);
    j=Math.max(1,j-1);
  }
  return encodeSteps(path);
}
