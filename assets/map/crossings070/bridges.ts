import { SCALE, type Realm } from '../../../src/engine/realm.ts';
import { TILE } from '../../../src/engine/map.ts';
import { bridgeSites } from '../../maps/turns/roadside.ts';

export interface Crossing { id: string; name: string; verse: string; material: 'stone' | 'wood' }
type Body = { x: number; y: number };
const gate = (id: string, name: string, verse: string, stone = false): Crossing =>
  ({ id, name, verse, material: stone ? 'stone' : 'wood' });
/** 以固定代號存檔，河流順序和畫面尺寸都不影響已喚回的名字。 */
const sites: [number, number, Crossing][] = [
  [343,691,gate('paper','抄紙橋','竹簾撈起一張紙')],
  [191,851,gate('rain','聽雨橋','雨敲橋板人過溪')],
  [679,753,gate('tea','奉茶橋','涼茶留給趕路人')],
  [800,669,gate('persimmon','柿風橋','山風吹乾竹篩上的柿子')],
  [689,811,gate('arch','石弓橋','水裡也有半輪月',true)],
  [865,945,gate('ferry','舊渡橋','渡船歇在樟樹下')],
  [874,1027,gate('bell','繫鐘橋','過橋先聽一聲鐘')],
  [669,861,gate('study','習字橋','橋頭石上學寫字')],
];
export const towns: Partial<Record<string, Crossing>> = {
  millstone: gate('mill','石磨橋','水車轉動石磨響',true),
  'parchment-mill': gate('pulp','漉紙橋','日頭曬暖一院紙'),
  'star-tower': gate('frost','霜星橋','橋上結霜慢慢走'),
};
export const flagOf = (b: Crossing) => 'bridge:'+b.id;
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

export const bridgeFlags = new Set([...sites.map(s=>flagOf(s[2])),...Object.values(towns).map(b=>flagOf(b!))]);
