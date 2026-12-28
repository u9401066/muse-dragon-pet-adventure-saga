import type { Realm } from '../realm.ts';
import { crossSection, reachAt } from './river.ts';

// 岩檻取在連續下切的谷段，離開聚落、橋和路口。落差為兩段河心線的總高差，並非單一瀑高。
export const ledgeIndex = [6, 92, 111] as const;
export function cascadeAt(r:Realm,line:number) {
  const i=ledgeIndex[line];
  return i===undefined ? undefined : r.rivers.lines[line]?.[i];
}

export function riverStage(row:NonNullable<ReturnType<typeof reachAt>>){
  if(row.width<21 && row.slope>.005)return 'source';
  return row.slope<.002 || row.width>52 ? 'lower' : 'middle';
}

// 只在走近河床時給聲音與生物查閱。湖岸沿用湖濱資料，不能拿鏡湖出水的斷面套上去。
export function riverNear(r:Realm,x:number,y:number,reach=6){
  const hit=r.rivers.near(x,y,reach);
  if(!hit || hit.line>=4 || r.isLake(x,y))return null;
  const s=crossSection(r.rivers.lines[hit.line]!,hit.line,hit.at);
  if(!s)return null;
  const sill=cascadeAt(r,hit.line);
  return {stage:riverStage(s),speed:s.speed,d:hit.d,
    cascade:sill ? Math.max(0,1-Math.hypot(x-sill[0],y-sill[1])/5) : 0};
}
