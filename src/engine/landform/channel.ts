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
  if(!hit || hit.line>=4 || !r.isLand(x,y) || r.isLake(x,y))return null;
  const s=crossSection(r.rivers.lines[hit.line]!,hit.line,hit.at);
  if(!s)return null;
  const sill=cascadeAt(r,hit.line);
  return {stage:riverStage(s),speed:s.speed,d:hit.d,
    cascade:sill ? Math.max(0,1-Math.hypot(x-sill[0],y-sill[1])/5) : 0};
}

// 南、東、西三條主河的水文測線仍往海裡延伸。用最後一段跨岸折線對分找出實際海岸。
// 只從尾端回溯，另傳回岸上的頂點當流向，地圖及舊存檔座標不動。
export function outfall(r:Realm,path:readonly (readonly [number,number])[]){
  let j=path.length-1;
  while(j>=0&&!r.isLand(...path[j]!))j--;
  if(j<0||j===path.length-1)return;
  let [x,y]=path[j]!,[u,v]=path[j+1]!;
  for(let i=0;i<14;i++){
    const a=(x+u)/2,b=(y+v)/2;
    if(r.isLand(a,b)){x=a;y=b;}else{u=a;v=b;}
  }
  return [path[Math.max(0,j-1)]!,[x,y]] as const;
}
