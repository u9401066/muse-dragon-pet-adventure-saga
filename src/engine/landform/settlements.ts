import kingdom from '../../content/maps/kingdom.json';
import shape from '../../content/maps/kingdom-shape.json';
import type { Pt } from '../realm.ts';

// 台地中心的高程、沿谷或海岸方向、上游長、下游長、半寬、順向與側向每格高差。
// 中心沿用實際聚落。
type Terrace=[number,Pt,number,number,number,number,number];
const grades:Record<string,Terrace>={
  '學徒庭':[166,[2,3],14,21,9,-.65,-.64], // 支路旁的緩坡庭院
  '玻璃匠村':[46,[-1,2],14,19,8,-.3,-.9],
  '騎士校場':[125,[1,3],22,16,11,.08,.18], // 平直操練地，側向排水
  '燭匠街':[185,[-3,2],14,20,8,.35,-.45], // 交易路上的長街
  '北倉鎮':[1514,[1,1],20,24,12,-.78,-2.2], // 北坡山坳的乾燥倉地
  '石磨鎮':[466,[-1,2],24,15,11,-1.1,.82],
  '七井礦場':[920,[1,1],16,23,10,-.36,-2.9], // 礦脈下方留出卸礦平台
  '無聲穀窖':[1154,[1,-2],24,18,12,-.82,-.95], // 避開谷底的河階
  '岔路旅店':[198,[2,1],12,19,9,.15,-.25],
  '羊皮紙坊':[241,[-1,3],16,22,8,-2.5,.72], // 順著河道留下取水坡
  '封印書庫':[261,[-2,3],21,15,10,-.5,.8],
  '雲上牧場':[2125,[-3,1],32,40,19,-2.6,.64], // 寬緩向陽坡
  '雷痕崖':[2286,[3,-1],19,29,9,.48,-1.1],
  '東境哨站':[189,[3,2],22,16,9,-.4,-.87],
  '舊渡口':[96,[1,4],13,18,6,-.58,-1.5], // 渡頭仍在低處，東岸可存貨
  '東橋遺址':[49,[2,3],20,15,8,-.64,.72],
  '三燈港':[27,[2,-1],17,24,10,-.3,-.92], // 岸邊低岸碼頭與後方較高市街
  '梨坡關':[163,[1,0],10,15,7,.91,-1.27],
  '晚梨村':[168,[3,1],18,26,13,-.6,-1.13],
  '灰渡':[103,[1,3],16,24,11,-.55,.63],
};
const places=[kingdom.practice,...kingdom.villages,...kingdom.regions.flatMap(r=>r.stops),...kingdom.later,kingdom.finale];
export const terraces=Object.entries(grades).map(([name,[h,[a,b],back,front,width,dz,side]])=>{
  const at=places.find(p=>p.name===name)!.at as [number,number];
  const len=Math.hypot(a,b);
  return {name,at,h,back,front,width,dz,side,ux:a/len,uy:b/len};
});
const smooth=(v:number)=>{const t=Math.max(0,Math.min(v,1));return t*t*(3-2*t);};
const key=(x:number,y:number)=>Math.floor(x/32)+64*Math.floor(y/32);
const blocks=new Map<number,typeof terraces>();
for(const site of terraces){
  const [x,y]=site.at,span=Math.max(site.back,site.front)+site.width;
  for(let i=Math.floor((x-span)/32);i<=Math.floor((x+span)/32);i++)
    for(let j=Math.floor((y-span)/32);j<=Math.floor((y+span)/32);j++){
      const k=i+j*64;
      if(!blocks.has(k)) blocks.set(k,[]);
      blocks.get(k)!.push(site);
    }
}

// 在河心、海岸、湖岸保留原始高程，岸上才逐步轉入平台。
const water=new Map<number,Array<{x:number,y:number,u:number,v:number,d:number}>>();
for(const p of [...shape.rivers,...[shape.land,shape.lake].map(path=>[...path,path[0]!])]){
  for(let i=1;i<p.length;i++){
    const [x,y]=p[i-1]! as [number,number],[a,b]=p[i]! as [number,number],u=a-x,v=b-y,d=u*u+v*v;
    if(!d) continue;
    for(let j=Math.floor((Math.min(y,b)-6)/32);j<=Math.floor((Math.max(y,b)+6)/32);j++)
      for(let l=Math.floor((Math.min(x,a)-6)/32);l<=Math.floor((Math.max(x,a)+6)/32);l++){
        const k=l+j*64;
        if(!blocks.has(k)) continue;
        if(!water.has(k)) water.set(k,[]);
        water.get(k)!.push({x,y,u,v,d});
      }
  }
}
function shore(x:number,y:number,k:number){
  const lines=water.get(k);
  if(!lines) return 1;
  let d=36;
  for(const s of lines){
    const u=x-s.x,v=y-s.y,t=Math.max(0,Math.min(1,(u*s.u+v*s.v)/s.d));
    d=Math.min(d,(u-t*s.u)**2+(v-t*s.v)**2);
  }
  return smooth((Math.sqrt(d)-2.6)/3.4);
}

/** 局部河階沿谷地轉折，兩端漸收。保留原始地形的局部起伏，避免每座城都像圓丘。 */
export function settlementHeight(x:number,y:number,z:number){
  const k=key(x,y),near=blocks.get(k);
  if(!near) return z;
  for(const t of near){
    const dx=x-t.at[0],dy=y-t.at[1],along=dx*t.ux+dy*t.uy;
    if(along< -t.back || along>t.front) continue;
    const side=dy*t.ux-dx*t.uy;
    const u=along/(along<0?t.back:t.front);
    const v=side/t.width-.24*Math.sin(u*3.8);
    const w=smooth((1-Math.abs(u))/.69)*smooth((1-Math.abs(v))/.78);
    if(w>0) z+=.88*w*shore(x,y,k)*(t.h+t.dz*along+t.side*side-z);
    if(t.name==='石磨鎮'){
      // 鎮東北側泉溝朝西南降，磨坊在高一階的西岸，沒有改變道路或主要河流。
      const bed=(side+6.5-1.1*Math.sin(along/6))/4.5;
      z-=14*shore(x,y,k)*Math.max(0,1-bed*bed)**2*smooth((1-Math.abs(u))/.64);
    }
  }
  return z;
}
