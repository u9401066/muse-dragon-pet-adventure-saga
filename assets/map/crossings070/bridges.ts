import { SCALE, type Realm } from '../../../src/engine/realm.ts';
import { TILE } from '../../../src/engine/map.ts';
import { bridgeSites } from '../../maps/turns/roadside.ts';
import { sites, towns, type Crossing } from '../../../src/content/crossings.ts';
export { bridgeFlags, flagOf, towns, type Crossing } from '../../../src/content/crossings.ts';

type Body = { x: number; y: number };
type Span = ReturnType<typeof bridgeSites>[number] & { gate: Crossing; c: number; s: number };
const cache = new WeakMap<Realm, Span[]>();
export function spans(r: Realm): Span[] {
  const known = cache.get(r);
  if (known) return known;
  const result = bridgeSites(r).flatMap(b => {
    const site = sites.find(([x,y]) => Math.hypot(x-b.x/SCALE,y-b.y/SCALE)<6);
    return site ? [{ ...b, gate: site[2], c: Math.cos(b.angle), s: Math.sin(b.angle) }] : [];
  });
  cache.set(r,result);
  return result;
}
export function onBridge(r: Realm,x: number,y: number) {
  for (const b of spans(r)) {
    const dx=x-b.x,dy=y-b.y;
    if(Math.abs(dx)>b.span/2+80 || Math.abs(dy)>b.span/2+80) continue;
    if(Math.abs(dx*b.c+dy*b.s)<=b.span/2+.1 && Math.abs(dy*b.c-dx*b.s)<72) return b;
  }
  return undefined;
}
/** 座標為世界像素。只限制橫向離橋，縱向仍可通行。橋端逐漸放寬，接回彎路。 */
export function align(b: Span,p: Body) {
  const x=p.x-b.x,y=p.y-b.y,side=y*b.c-x*b.s;
  const limit=29+Math.max(0,Math.abs(x*b.c+y*b.s)-b.span/2+24)*.55;
  const over=side-Math.max(-limit,Math.min(limit,side));
  p.x+=b.s*over; p.y-=b.c*over;
}
export function walking(r:Realm,from:Body,p:Body,allow:(b:Crossing)=>boolean) {
  const b=onBridge(r,p.x,p.y);
  if(!b)return true;
  const u=(from.x-b.x)*b.c+(from.y-b.y)*b.s;
  const v=(p.x-b.x)*b.c+(p.y-b.y)*b.s;
  // 橋上的舊存檔可往近岸退。進橋或朝另一岸前進時才問。
  if ((Math.abs(u)>b.span/2 || Math.abs(v)<Math.abs(u)-.001 || (u*v<0 && Math.abs(u)>.001)) && !allow(b.gate)) return false;
  align(b,p);
  return true;
}
export function townBridge(zone:{id:string;rows:readonly string[]},x:number,y:number) {
  return zone.rows[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]==='B' ? towns[zone.id] : undefined;
}
/** 一次只由當前開啟的書安裝通行規則，換書即卸下，沒有全域通關清單。 */
export const passage: { allow?: (b:Crossing)=>boolean } = {};
export const mayPass = (b:Crossing) => passage.allow?.(b) ?? false;
