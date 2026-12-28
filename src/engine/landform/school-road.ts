import type { Pt } from '../realm.ts';
import { school, schoolGate } from './school.ts';
import { rimRadius } from './south.ts';

export const schoolFork:Pt=[760,1144];

// 岩壁兩面的道路不能按直線距離混選，否則谷內的人會先繞出去再折回。
export function insideRim([x,y]:Pt){
  const dx=x-school[0],dy=y-school[1];
  if(Math.abs(dx)>40 || Math.abs(dy)>40)return false;
  return Math.hypot(dx,dy)<rimRadius(Math.atan2(dy,dx));
}

// 學徒庭南邊沿用舊路，過溪後離開北面山腳，沿環形谷西側繞至南口。
// 校場路、導航與王國全圖共用這條線，瘦羊縫只讓人步行穿過。
export function schoolRoad(base:Pt[]):Pt[] {
  const end=base.at(-1);
  if(!end || end[0]!==school[0] || end[1]!==school[1])return base;
  const start=base.findIndex(([,y])=>y>=1028);
  if(start<1)return base;
  const road=base.slice(0,start+1);
  const [bank]=schoolGate;
  function bend([a,b]:Pt,[c,d]:Pt,[x,y]:Pt){
    const [u,v]=road.at(-1)!;
    const n=Math.ceil(1.6*(Math.hypot(a-u,b-v)+Math.hypot(c-a,d-b)+Math.hypot(x-c,y-d)));
    for(let j=1;j<=n;j++){
      const t=j/n,s=1-t;
      road.push([s*s*s*u+3*t*s*(s*a+t*c)+t*t*t*x,s*s*s*v+3*t*s*(s*b+t*d)+t*t*t*y]);
    }
  }
  bend([751,1038],[738,1051],[733,1068]);
  bend([728,1085],[725,1106],[734,1122]);
  bend([740,1133],[750,1144],schoolFork);
  bend([765,1144],[bank,1139],[bank,1136]);
  bend([bank,1134],[bank,1132],schoolGate);
  bend([bank,1124],[bank,1118],[bank,1113]);
  bend([bank,1107],[769,1103],school);
  return road;
}
