import { useMemo } from 'react';
import { heights } from '../engine/landform/index.ts';
import { length, type Pt } from '../engine/realm.ts';
import { kingdom } from './content.ts';
import type { Place } from './place-index.ts';
import { realm } from './realm.ts';

const unit=kingdom.geo.kmPerUnit;
const distance=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const directions=['東','東南','南','西南','西','西北','北','東北'];
function heading(a:Pt,b:Pt){
  return directions[(8+Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*4/Math.PI))%8]!;
}

// 山頂、湖岸從西向東量。河道依實際曲線量里程，山口沿勘查線量兩側。
// 只算正在看的地點，測量到霧邊就停。霧後的高程與距離都不計入座標軸。
export function profileOf(place:Place){
  const r=realm(), [x,y]=place.at;
  if(r.fade(x,y))return;
  const radius=place.id==='lake'?80:place.id==='island'?4:place.id==='tarn'?8:16;
  const line:readonly Pt[]=place.profile??[[x-radius,y],place.at,[x+radius,y]];
  const i=Math.floor(line.length/2);
  const z=heights().elevation;
  function half(path:readonly Pt[]){
    const total=length(path), samples=[{at:place.at,z:z(x,y),d:0}];
    let seg=1, start=0;
    for(let j=1;j<=32;j++){
      const d=total*j/32;
      let a=path[seg-1]!, b=path[seg]!, size=distance(a,b);
      while(d>start+size && seg<path.length-1){
        if(r.fade(...b))return samples;
        start+=size;a=b;b=path[++seg]!;size=distance(a,b);
      }
      const u=size?Math.min(1,(d-start)/size):0;
      const point:Pt=[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])];
      if(r.fade(...point))break;
      samples.push({at:point,z:z(...point),d});
    }
    return samples;
  }
  const left=half(line.slice(0,i+1).reverse()), right=half(line.slice(i));
  const start=left.at(-1)!, end=right.at(-1)!, span=start.d+end.d;
  if(!span)return;
  const dots=[...left.reverse().slice(0,-1).map(s=>({...s,d:-s.d})),...right];
  const lo=Math.floor(Math.min(...dots.map(p=>p.z))), hi=Math.max(lo+1,Math.ceil(Math.max(...dots.map(p=>p.z))));
  const points=dots.map(s=>({...s,u:10+260*(s.d+start.d)/span,v:102-73*(s.z-lo)/(hi-lo)}));
  return {points,km:span*unit,marked:points[left.length-1]!,river:place.id.startsWith('river:'),
    masked:dots.length<65,from:heading(end.at,start.at),to:heading(start.at,end.at)};
}

export function AtlasProfile({place}:{place:Place}){
  const data=useMemo(()=>profileOf(place),[place]);
  if(!data)return <p>這一帶還有白霧。</p>;
  const {points,marked,river,masked,from,to,km}=data;
  const distance=km<1?Math.round(km*1000)+' 公尺':km.toFixed(1)+' 公里';
  const color=river?'#196476':'#355738';
  const line=points.map(({u,v})=>u.toFixed(1)+','+v.toFixed(1)).join(' ');
  const first=points[0]!, last=points.at(-1)!;
  const a=from+'　'+Math.round(first.z)+' 公尺', b=to+'　'+Math.round(last.z)+' 公尺';
  const label=river?'由上游到下游':'地形剖面';
  return <figure style={{padding:'6px 4px'}}>
    <svg role="img" viewBox="0 0 280 137" style={{display:'block',width:'100%',maxWidth:420,margin:'auto'}}
      aria-label={place.name+'，'+label+'，從'+a+'到'+b+'，全長約'+distance}>
      <g fill="#44331f" fontSize={15}>
        <text x={7} y={18}>{a}</text><text x={273} y={18} textAnchor="end">{b}</text>
        <text x={140} y={128} textAnchor="middle">{label}　約 {distance}</text>
      </g>
      <polygon fill={river?'#86aaa5':'#a9b77b'} fillOpacity={.65} points={'10,106 '+line+' 270,106'}/>
      <polyline points={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round"/>
      <path d={'M10 103v6m0-3h260m0-3v6M'+marked.u+' 106V'+marked.v} stroke="#564126" strokeWidth={1.5}/>
      <circle cx={marked.u} cy={marked.v} r={5} fill="#932911" stroke="#fff5d1" strokeWidth={2}/>
    </svg>
    <figcaption>紅點是你選的位置，海拔約 {Math.round(marked.z)} 公尺。{masked?'只畫出白霧前的這一段。':''}
      {river?'橫向距離沿河道量。':place.chart==='water'?'湖裡只標水面高度。':''}每張圖的高度比例不同。</figcaption>
  </figure>;
}
