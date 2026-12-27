import { HALF, SCALE, type Realm } from '../../../src/engine/realm.ts';
import { TILE } from '../../../src/engine/map.ts';
import { bridgeSites } from '../../maps/turns/roadside.ts';
import { sites, towns, type Crossing } from '../../../src/content/crossings.ts';
export { bridgeFlags, flagOf, towns, type Crossing } from '../../../src/content/crossings.ts';

type Body = { x: number; y: number };
type Span = ReturnType<typeof bridgeSites>[number] & { gate: Crossing; c: number; s: number; lo:number; hi:number };
const cache = new WeakMap<Realm, Span[]>();
export function spans(r: Realm): Span[] {
  const known = cache.get(r);
  if (known) return known;
  const result = bridgeSites(r).flatMap(b => {
    const site = sites.find(([x,y]) => Math.hypot(x-b.x/SCALE,y-b.y/SCALE)<6);
    if(!site)return [];
    const c=Math.cos(b.angle),s=Math.sin(b.angle);
    // 直橋下的舊路可能是彎的。只在建橋時量兩側最窄處，保留道路外緣的碰撞餘裕。
    let lo=-29,hi=29;
    for(let u=-b.span/2;u<=b.span/2;u+=6){
      const x=b.x+u*c,y=b.y+u*s;
      const road=r.roads.near(x/SCALE,y/SCALE,1);
      if(!road)continue;
      const offset=(road.at[1]*SCALE-y)*c-(road.at[0]*SCALE-x)*s;
      lo=Math.max(lo,offset-HALF.road*SCALE);
      hi=Math.min(hi,offset+HALF.road*SCALE);
    }
    return [{...b,gate:site[2],c,s,lo,hi}];
  });
  cache.set(r,result);
  return result;
}
function contains(b:Span,x:number,y:number){
  const dx=x-b.x,dy=y-b.y;
  return Math.abs(dx)<=b.span/2+80 && Math.abs(dy)<=b.span/2+80 &&
    Math.abs(dx*b.c+dy*b.s)<=b.span/2+.1 && Math.abs(dy*b.c-dx*b.s)<72;
}
export function onBridge(r: Realm,x: number,y: number) {
  for (const b of spans(r)) if(contains(b,x,y))return b;
  return undefined;
}
/** 座標為世界像素。只限制橫向離橋，縱向仍可通行。橋端逐漸放寬，接回彎路。 */
export function align(b: Span,p: Body) {
  const x=p.x-b.x,y=p.y-b.y,side=y*b.c-x*b.s;
  const flare=Math.max(0,Math.abs(x*b.c+y*b.s)-b.span/2+24)*.55;
  const over=side-Math.max(b.lo-flare,Math.min(b.hi+flare,side));
  p.x+=b.s*over; p.y-=b.c*over;
}
export function walking(r:Realm,from:Body,p:Body,allow:(b:Crossing)=>boolean) {
  const b=onBridge(r,p.x,p.y);
  if(!b)return true;
  const u=(from.x-b.x)*b.c+(from.y-b.y)*b.s;
  const v=(p.x-b.x)*b.c+(p.y-b.y)*b.s;
  // 斜橋的側邊會碰到乾岸。不可隔著欄杆從岸上吸附到橋中段，必須從橋頭進入。
  const entering=!contains(b,from.x,from.y);
  if(entering && Math.abs(u)<=b.span/2+.1)return false;
  // 橋上的舊存檔可往近岸退。進橋或朝另一岸前進時才問。
  if ((entering || Math.abs(v)<Math.abs(u)-.001 || (u*v<0 && Math.abs(u)>.001)) && !allow(b.gate)) return false;
  align(b,p);
  return true;
}
export function townBridge(zone:{id:string;rows:readonly string[]},x:number,y:number) {
  return zone.rows[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]==='B' ? towns[zone.id] : undefined;
}
/** 一次只由當前開啟的書安裝通行規則，換書即卸下，沒有全域通關清單。 */
export const passage: { allow?: (b:Crossing)=>boolean } = {};
export const mayPass = (b:Crossing) => passage.allow?.(b) ?? false;
