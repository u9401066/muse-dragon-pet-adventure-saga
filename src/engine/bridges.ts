/** 王國與鎮上的橋：架在哪裡、橋面多寬、第一次過橋要先喚回名字。名字在 content/crossings.ts */
import { sites, towns, type Crossing } from '../content/crossings.ts';
import { TILE } from './map.ts';
import { SCALE, type Realm } from './realm.ts';

/** 原地標落在河心，不一定落在路心。沿實際路線往兩側找橋頭，湖岸保留連續棧道。 */
export function bridgeSites(r: Realm) {
  return r.bridges.flatMap(b => {
    if (r.rivers.near(...b.at,1)?.line === r.rivers.lines.length - 1) return [];
    const root = r.roads.near(...b.at,1.5);
    if (!root) return [];
    const bank = (dir: number) => {
      let p = root;
      for (let i=0; i<60; i++) {
        const next = r.roads.near(p.at[0]+dir*.08*Math.cos(p.angle),p.at[1]+dir*.08*Math.sin(p.angle),.2);
        if (!next || next.d > .06) break;
        p = next;
        if (!r.rivers.near(...p.at,1.82)) break;
      }
      return p.at;
    };
    const a = bank(-1), z = bank(1), dx = z[0]-a[0], dy = z[1]-a[1];
    return [{ x:(z[0]+a[0])*SCALE/2, y:(z[1]+a[1])*SCALE/2, angle:Math.atan2(dy,dx), span:Math.hypot(dx,dy)*SCALE }];
  });
}

type Body = { x: number; y: number };
export type Span = ReturnType<typeof bridgeSites>[number] & { gate: Crossing; c: number; s: number };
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
