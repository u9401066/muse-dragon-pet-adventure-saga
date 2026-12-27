import { Lines } from '../realm.ts';
import { brooks } from './brooks.ts';

// 小溪在行走畫面上要看得清楚。岸線與碰撞共用同一半寬，單位是地圖格。
export const channels=new Lines(brooks.map(b=>b.path));
export const creekHalf=brooks.map(b=>.21+.075*Math.sqrt(b.flow));
const widest=Math.max(...creekHalf);
export function inCreek(x:number,y:number) {
  const hit=channels.near(x,y,widest);
  return !!hit && hit.d<creekHalf[hit.line]!;
}
