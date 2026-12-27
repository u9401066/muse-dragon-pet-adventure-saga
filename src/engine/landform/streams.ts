import { Lines } from '../realm.ts';
import { outletHalf, outletPath } from './outlet.ts';
import { brooks } from './brooks.ts';

// 小溪在行走畫面上要看得清楚。岸線與碰撞共用同一半寬，單位是地圖格。
// 出湖河是獨立河段。放在溪流索引末尾，保留原有的湖岸與八橋編號。
export const outletChannel=brooks.length;
export const channels=new Lines([...brooks.map(b=>b.path),outletPath]);
export const creekHalf=[...brooks.map(b=>.21+.075*Math.sqrt(b.flow)),outletHalf];
const widest=Math.max(...creekHalf);
export function inCreek(x:number,y:number) {
  const hit=channels.near(x,y,widest);
  if (!hit) return false;
  return hit.d<creekHalf[hit.line]! || (hit.line!==outletChannel && !!outflow.near(x,y,outletHalf));
}

// 在西谷溪口，最近的河心可能是較窄的支流。兩股水面取聯集。
const outflow = new Lines([outletPath]);
