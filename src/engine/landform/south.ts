import { school, northPass } from './school.ts';
import type { Pt } from '../realm.ts';

/** 走向由西南至東北。製圖和高程使用同一組地標，座標單位為 250 公尺。 */
export const southRidge:Pt[]=[[325,1195],[355,1175],[385,1165],[425,1135],[465,1105],[485,1095]];
export const saddle:Pt=[405,1150];
export const southBasin:Pt=[405,1075];
// 盆底在南嶺東谷水路上，地理誌把人帶到西岸。
export const basinBank:Pt=[404,1075];
export const crater={center:school, radius:30};

// 中段山勢最厚。南側的山腳落在海岸大道內側，西北側谷地向鏡湖敞開。
const prominence=[800,940,1110,1380,1070,710];
const cap=(d:number)=>Math.max(0,1-d*d)**2;
export const rimRadius=(a:number)=>crater.radius+1.3*Math.cos(3*a)+.85*Math.sin(5*a);
export function southernHills(x:number,y:number,z:number){
  if(x<260 || x>550 || y<1010 || y>1260) return z;
  const [bx,by]=southBasin;
  const basin=cap(Math.hypot((x-bx)/61,(y-by)/42));
  let sum=0;
  for(const [i,[cx,cy]] of southRidge.entries()){
    const dx=x-cx,dy=y-cy;
    const along=.84*dx-.54*dy, across=.54*dx+.84*dy;
    const reach=i===0 || i===southRidge.length-1?35:59;
    const peak=prominence[i]!*cap(Math.hypot(along/reach,across/52));
    sum+=(peak/1000)**6;
  }
  const ridge=z+.86*basin*(45-z)+1000*sum**(1/6);
  const cut=cap(Math.hypot((x-saddle[0])/21,(y-saddle[1])/24));
  return ridge+cut*(890-ridge);
}

/** 直徑約 15 公里的古撞擊坑。小於高程格網的坑緣另行取樣，南側留出侵蝕缺口。 */
export function impact(x:number,y:number,z:number){
  const dx=x-crater.center[0],dy=y-crater.center[1];
  if(Math.abs(dx)>50 || Math.abs(dy)>50) return z;
  const r=Math.hypot(dx,dy), a=Math.atan2(dy,dx);
  const rim=rimRadius(a);
  // 老谷底由沖積物填平。中心方圓約 3 公里，向南留千分之一排水坡。
  const t=Math.max(0,Math.min(1,(r-12)/16));
  const floor=98-.25*dy+.009*dx*dx;
  const base=floor+(z-floor)*t*t*(3-2*t);
  const notch=dy>0 ? cap(dx/11) : 0;
  const height=554+40*Math.cos(3*a)+55*Math.sin(2*a);
  return base+height*cap((r-rim)/(r>rim?10:17))*(1-notch)*northPass(dx,dy);
}
