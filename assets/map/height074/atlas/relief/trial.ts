import type { Field } from '../../../../../src/engine/landform/index.ts';
import { realm } from '../../../../../src/ui/realm.ts';
import { channels } from '../../../../../src/engine/landform/streams.ts';
import { northDetour,northValley } from '../../../../../src/engine/landform/north.ts';
import { Lines, type Pt } from '../../../../../src/engine/realm.ts';
import { surveyStreams } from '../../../../../src/engine/landform/hydrograph.ts';

const smooth=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v);
const r=realm(), protect=new Lines([northDetour,northValley,...surveyStreams.map(b=>b.path),[[654.6,393.8],[639.88,404.84]]]);
const buffer=(x:number,y:number)=>{
  const d=Math.min(...[protect,r.roads,r.rivers,channels].map(l=>l.near(x,y,10)?.d??10));
  return smooth((d-4)/6)*smooth((Math.hypot(x-768,y-378)-12)/9);
};
// 以 250 公尺地面向八鄰格排水。將集水較多的支溝往下刻，再沿兩岸展寬。
// 每一格最多切至比下游略高的位置，未接通的窪地先保留，不硬挖穿分水嶺。
function incision(t:Field) {
  const a=205,b=170,w=661,n=w*366,delta=new Float32Array(n),z=new Float64Array(n),mask=new Float32Array(n);
  const steps=[-w,w,-1,1,-w-1,-w+1,w-1,w+1];
  const order:number[]=[];
  for(let p=0;p<n;p++){
    const i=p%w,j=Math.floor(p/w),x=a+i,y=b+j;
    z[p]=t.elevation(x,y);
    if(z[p]!<600 || Math.min(i,j,w-1-i,365-j)<2)continue;
    const end=smooth(Math.min(i,j,w-1-i,365-j)/30);
    mask[p]=end*smooth((z[p]!-900)/900)*buffer(x,y);
    order.push(p);
  }
  order.sort((p,q)=>z[q]!-z[p]!);
  const sink=new Int32Array(n),area=new Float32Array(n).fill(.0625);
  for(const p of order){
    let q=p,max=0;
    for(const d of steps){
      const grade=(z[p]!-z[p+d]!)/(Math.abs(d)===1||Math.abs(d)===w?1:Math.SQRT2);
      if(grade>max){max=grade;q=p+d;}
    }
    if(q!==p)area[q]!+=area[p]!;
    sink[p]=q;
    delta[p]=Math.min(255,68*Math.log1p(Math.max(0,area[p]!-.22)))*smooth(max/34);
  }
  // 溝壁的侵蝕往兩側遞減，主稜不動。
  for(let iter=0;iter<5;iter++){
    const temp=delta.slice();
    for(const p of order){
      let amount=0;
      for(const d of steps)amount+=temp[p+d]!;
      delta[p]=temp[p]!*.64+amount*.045;
    }
  }
  for(let j=order.length-1;j>=0;j--){
    const p=order[j]!, q=sink[p]!;
    delta[p]=Math.min(delta[p]!*mask[p]!*smooth((area[p]!-.0625)/.3),.92*(z[p]!-z[q]!)+(p===q?0:delta[q]!));
  }
  return (x:number,y:number)=>{
    const i=Math.floor(x-a),j=Math.floor(y-b);
    if(i<0||i>=w-1||j<0||j>=365)return 0;
    const p=i+j*w,u=x-a-i,v=y-b-j;
    return (1-v)*(delta[p]!*(1-u)+delta[p+1]!*u)+v*(delta[p+w]!*(1-u)+delta[p+w+1]!*u);
  };
}
const ramp=(x:number,points:number[][])=>{
  for(let i=1;i<points.length;i++){
    const [a,z]=points[i-1]! as [number,number], [b,h]=points[i]! as [number,number];
    if(x<=b)return z+(h-z)*smooth((x-a)/(b-a));
  }
  return points.at(-1)![1]!;
};
// 鞍部試放塔西南方。兩側山脊延伸，保留東南看海線與東南來風的通道。
export function gap(x:number,y:number,base:number){
  const u=(x-765)*.68-(y-690)*.733212, v=(x-765)*.733212+(y-690)*.68;
  if(u<=-65||u>=46||Math.abs(v)>=29)return base;
  const top=u< -21?935-14.5*(Math.sqrt((u+21)**2+4)-2):u>7?969-16.4*(Math.sqrt((u-7)**2+4)-2):ramp(u,[[-21,935],[-8,824],[0,915],[7,969]]);
  const span=27+2*Math.sin(u*.19);
  const ridge=top-(2.02-1.50*smooth((Math.abs(u)-8)/16))*v*v;
  const blend=smooth((span-Math.abs(v))/12)*smooth((u+65)/5)*smooth((46-u)/10);
  const d=Math.min(r.rivers.near(x,y,12)?.d??12,channels.near(x,y,12)?.d??12);
  return base+Math.max(0,ridge-base)*blend*smooth((d-3)/7)*smooth((Math.hypot(x-765,y-690)-.5)/3);
}
// 主幹在舊河原東南收尾，只把路塔東南的支稜延到岬角。
export function cape(x:number,y:number,base:number){
  if(x<946||x>1075||y<1208||y>1315||!r.isLand(x,y))return base;
  const u=.8*(x-985)+.6*(y-1245),v=.8*(y-1245)-.6*(x-985)-2*Math.sin(u/6);
  const ridge=ramp(u,[[-25,0],[0,406],[18,342],[31,255],[49,304],[64,202],[79,143],[94,0]]);
  const d=r.coast.near(x,y,5)?.d??5;
  return base+Math.max(0,ridge-base)*smooth((15-Math.abs(v))/15)*smooth(d/5)*smooth(u/5);
}
export function preview(t:Field) {
  const depth=incision(t);
  return (x:number,y:number)=>cape(x,y,gap(x,y,t.elevation(x,y)-depth(x,y)));
}
