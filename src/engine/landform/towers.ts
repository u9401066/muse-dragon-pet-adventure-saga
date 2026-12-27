import kingdom from '../../content/maps/kingdom.json';
import type { Pt } from '../realm.ts';

/** 王國座標每格 250 公尺。前方朝向要看守的路口，後方接上較長的山脊。
 * 依序為塔址海拔、朝向點、前坡長、後坡長、兩翼寬與坡面曲率。 */
type Site=[number,Pt,number,number,number,number];
const relief:Record<string,Site> = {
  '衡塔':[2040,[587,337],51,68,37,1.53], // 北倉鎮與運糧大道
  '書塔':[535,[173,869],33,46,25,1.84], // 林間大道，西南長尾稜
  '風鈴哨塔':[915,[726,719],46,55,34,1.96], // 高原西南入口
  '星塔':[2480,[1014,463],39,47,28,1.7], // 高原北緣，南側低鞍
  '路塔':[425,[1019,1272],31,40,24,1.91], // 海角西北來路，海崖由 cape.ts 收坡
  '潮塔':[245,[614,1477],23,32,17,1.78], // 面向西北航道的岬角
  '長明塔':[435,[590,745],35,30,29,1.81], // 多路交會的都城台地
};
const places=[...kingdom.regions.flatMap(region=>region.stops),...kingdom.later];
export const towerHills=Object.entries(relief).map(([name,[peak,watch,front,back,width,power]])=>{
  const at=places.find(place=>place.name===name)!.at as [number,number];
  const dx=watch[0]-at[0],dy=watch[1]-at[1],len=Math.hypot(dx,dy);
  return {name,at,peak,watch,front,back,width,power,ux:dx/len,uy:dy/len};
});

/** 塔址在稜端。前坡往下逐漸放緩，讓山腳大道和塔互相看得見。兩翼留次稜。 */
export function towerHeight(x:number,y:number,base:number) {
  for(const t of towerHills){
    if(t.name==='路塔')continue;
    const dx=x-t.at[0],dy=y-t.at[1];
    const extent=Math.max(t.back,t.front,t.width);
    if(Math.abs(dx)>extent || Math.abs(dy)>extent) continue;
    const along=dx*t.ux+dy*t.uy, across=dy*t.ux-dx*t.uy;
    const side=across/t.width, axial=along/(along>0?t.front:t.back);
    const d=Math.sqrt(side*side+axial*axial);
    if(d>=1)continue;
    // 塔心半徑 125 公尺，坡面從平台邊緣逐漸下降。
    const r=Math.hypot(dx,dy);
    if(r<=.5)return t.peak;
    const u=d*(r-.5)/(r-.5*d);
    const ribs=1+.16*Math.sin(3*Math.atan2(side,axial))*u;
    return base+Math.max(0,t.peak-base)*(1-u)**t.power*ribs;
  }
  return base;
}

// 七層石塔在離岸小島，船靠在島南方。塔址採用實際繪島中心，航線上的登船點維持海平面。
export const beacon:Pt=[542.181,1411.34];
export function beaconHeight(x:number,y:number) {
  const u=(x-beacon[0])/5.6,v=(y-beacon[1])/3.85;
  const d=Math.hypot(u,v), r=Math.hypot(x-beacon[0],y-beacon[1]);
  if(r<=.5)return 84;
  return 84*Math.max(0,1-d*d*Math.min(1,(r-.5)/1.5))**2;
}
