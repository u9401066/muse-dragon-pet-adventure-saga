import { Lines } from '../realm.ts';
import { outletHalf, outletPath } from './outlet.ts';
import { tributaries } from './tributaries.ts';
import { brooks } from './brooks.ts';

// 小溪在行走畫面上要看得清楚。岸線與碰撞共用同一半寬，單位是地圖格。
// 出湖河是獨立河段。放在溪流索引末尾，保留原有的湖岸與八橋編號。
export const outletChannel=brooks.length;
export const channels=new Lines([...brooks.map(b=>b.path),outletPath]);
export const creekHalf=[...brooks.map(b=>b.half),outletHalf];
const widest=Math.max(...creekHalf);
// 地磚以相鄰兩端判斷線段是否需畫。長測線先等分，避免兩端都在畫面外時河面中斷。
export const feeders=new Lines(tributaries.map(({path})=>path.flatMap(([x,y],i)=>{
  const a=path[i-1];
  if (!a) return [[x,y] as const];
  const dx=x-a[0],dy=y-a[1],steps=Math.ceil(Math.hypot(dx,dy)/1.5);
  return Array.from({length:steps},(_,n)=>[a[0]+dx*(n+1)/steps,a[1]+dy*(n+1)/steps] as const);
})));
const maxHalf=Math.max(...tributaries.map(t=>t.half));
export function inCreek(x:number,y:number,margin=0) {
  const hit=channels.near(x,y,widest+margin);
  if (hit && (hit.d<creekHalf[hit.line]!+margin || (hit.line!==outletChannel && !!outflow.near(x,y,outletHalf+margin)))) return true;
  const arm=feeders.near(x,y,maxHalf+margin);
  return !!arm && arm.d<tributaries[arm.line]!.half+margin;
}

// 在西谷溪口，最近的河心可能是較窄的支流。兩股水面取聯集。
const outflow = new Lines([outletPath]);
