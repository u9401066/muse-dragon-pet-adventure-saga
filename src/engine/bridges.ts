/** 王國與鎮上的橋：架在哪裡、橋面多寬、第一次過橋要先喚回名字。名字在 content/crossings.ts */
import { feederSites, newGates, sites, towns, type Crossing } from '../content/crossings.ts';
import { channels, creekHalf, feeders } from './landform/streams.ts';
import { tributaries } from './landform/tributaries.ts';
import { TILE } from './map.ts';
import { HALF, SCALE, type Realm } from './realm.ts';

/** 橋址表：[x, y, 名字與詩句]。照資料鋪的路網，代號認得的沿用原本的名字，踏石不要求喚名 */
export const siteList = (r: Realm): readonly [number, number, Crossing][] =>
  r.laid ? r.laid.bridges.map(({ id, at, material }) => [at[0], at[1], newGates.get(id) ?? sites.find((s) => s[2].id === id)?.[2] ?? { id, name: '', verse: '', material }]) : sites;
/** 原地標落在河心，不一定落在路心。沿實際路線往兩側找橋頭，湖岸保留連續棧道。 */
export function bridgeSites(r: Realm) {
  const list = siteList(r);
  const main = r.bridges.flatMap(b => {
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
    const site=list.find(([x,y])=>Math.hypot(x-b.at[0],y-b.at[1])<3);
    if (!site) return [];
    return [{ x:(z[0]+a[0])*SCALE/2, y:(z[1]+a[1])*SCALE/2, angle:Math.atan2(dy,dx), span:Math.hypot(dx,dy)*SCALE, gate:site[2] }];
  });
  const side=(r.laid ? list.filter((s) => !main.some((b) => b.gate.id === s[2].id)) : feederSites).flatMap(([x,y,gate])=>{
    const road=r.roads.near(x,y,.25), arm=feeders.near(x,y,.25), brook=arm || !r.laid ? null : channels.near(x,y,.25), water=arm ?? brook;
    if (!road || !water) return [];
    const from=arm ? feeders : channels, half=arm ? tributaries[arm.line]!.half : creekHalf[brook!.line]!;
    // 在交會點各往前、往後量到乾岸，另留一段長度安放橋台。兩端取實際路心。
    const bank=(dir:number)=>{
      let p=road;
      for(let i=0;i<48;i++){
        const q=r.roads.near(p.at[0]+dir*.08*Math.cos(p.angle),p.at[1]+dir*.08*Math.sin(p.angle),.18);
        if (!q || q.line!==road.line) break;
        p=q;
        if (!from.near(...q.at,half+.48)) break;
      }
      return p.at;
    };
    const a=bank(-1), z=bank(1);
    return [{x:(a[0]+z[0])*SCALE/2,y:(a[1]+z[1])*SCALE/2,
      angle:Math.atan2(z[1]-a[1],z[0]-a[0]),span:Math.hypot(z[0]-a[0],z[1]-a[1])*SCALE,gate}];
  });
  return [...main,...side];
}

type Body = { x: number; y: number };
export type Span = ReturnType<typeof bridgeSites>[number] & { gate: Crossing; c: number; s: number; /** 橋面最窄處，橋軸兩側各多遠（像素） */ lo: number; hi: number };
const cache = new WeakMap<Realm, Span[]>();
export function spans(r: Realm): Span[] {
  const known = cache.get(r);
  if (known) return known;
  const result = bridgeSites(r).flatMap(b => {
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
    return [{...b,c,s,lo,hi}];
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
/** 大地圖上這一點在橋的欄杆外面、還不到橋頭的旁邊：從這裡上不了橋，也站不住 */
export function beyondRail(r: Realm,x: number,y: number): boolean {
  const b=onBridge(r,x*SCALE,y*SCALE);
  if(!b)return false;
  const side=(y*SCALE-b.y)*b.c-(x*SCALE-b.x)*b.s;
  return side<b.lo || side>b.hi;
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
  if ((entering || Math.abs(v)<Math.abs(u)-.001 || (u*v<0 && Math.abs(u)>.001)) && b.gate.verse && !allow(b.gate)) return false;
  align(b,p);
  return true;
}
export function townBridge(zone:{id:string;rows:readonly string[]},x:number,y:number) {
  return zone.rows[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]==='B' ? towns[zone.id] : undefined;
}
