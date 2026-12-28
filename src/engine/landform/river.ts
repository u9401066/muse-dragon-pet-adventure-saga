import { reaches } from './reaches.ts';
import type { Pt } from '../realm.ts';

export const streams=['墨水河','灰河','王城河','墨水河入湖分流'];
// 將上游各格的年水量（千立方公尺）換算成年平均流量。
const seconds = 365.25*86400, side = 1.5;


/** 梯形河槽的曼寧公式。坡降為每公里落差，寬深比及粗糙係數為設計假設。 */
export function section(basin:number, fall:number, volume:number) {
  const slope=fall/1000, steep=Math.min(1,fall/12);
  const rough=.035+.025*steep, aspect=40-16*steep;
  const flow=volume*1000/seconds;
  const areaFactor=aspect-side, radiusFactor=areaFactor/(aspect-2*side+2*Math.hypot(1,side));
  const depth=(flow*rough/(areaFactor*radiusFactor**(2/3)*Math.sqrt(slope)))**(3/8);
  const width=aspect*depth, speed=flow/(areaFactor*depth**2);
  return {basin,slope,rough,flow,width,depth,speed};
}

const profiles=reaches.map(rows=>rows.map(([start,basin,fall,volume])=>({start,...section(basin,fall,volume)})));

/** 與行走的河線頂點共用序號。湖岸沒有河流斷面。 */
export function reachAt(r:number,i:number) {
  const rows=profiles[r];
  if(!rows) return;
  let a=0,b=rows.length;
  while(a+1<b) {
    const m=(a+b)>>1;
    if(rows[m]!.start<=i) a=m; else b=m;
  }
  return rows[a];
}

export function crossSection(line:readonly Pt[],r:number,[x,y]:Pt) {
  let near=Infinity, index=0;
  for(let j=0;j<line.length;j++) {
    const [u,v]=line[j]!, d=(x-u)**2+(y-v)**2;
    if(d<near) { near=d; index=j; }
  }
  return reachAt(r,index);
}
