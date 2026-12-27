import kingdom from '../../content/maps/kingdom.json';
import { townStreams } from './townwater.ts';
import { spill } from './alpine.ts';
import { northValley } from './north.ts';
import { lakeValley } from './basins.ts';
import type { Pt, Realm } from '../realm.ts';
import { brooks } from './brooks.ts';
import { channels, outletChannel } from './streams.ts';
import { outletPath } from './outlet.ts';
import { onIsland } from './island.ts';
import { crossSection, streams } from './river.ts';

// 行走地圖的第五條線是湖岸。水文表的第五條是出湖河，不能把它當成環湖水流。
export const courseNames=[...streams,'鏡湖出湖河'];
export const courses=(r:Realm)=>[...r.rivers.lines.slice(0,streams.length),outletPath];

export function channelAt(r:Realm,p:Pt) {
  if (r.fade(...p) || onIsland(...p) || r.isLake(...p)) return;
  const main=r.rivers.near(...p,6), side=channels.near(...p,4);
  if(side && (!main || side.d<main.d || main.line===streams.length)) {
    if (r.fade(...side.at)) return;
    if (side.line===outletChannel)
      return {name:courseNames[4]!,at:side.at,section:crossSection(outletPath,4,side.at)};
    const brook=brooks[side.line]!;
    return {name:brook.name,at:side.at,brook};
  }
  if(!main || main.line>=streams.length || r.fade(...main.at)) return;
  return {name:streams[main.line]!,at:main.at,section:crossSection(r.rivers.lines[main.line]!,main.line,main.at)};
}

// 這幾段先供讀圖。沿用舊路通行，核定橋涵前不新增水面碰撞。
function upperMill(path:Pt[]){
  let distance=0;
  const visible:Pt[]=[path[0]!];
  for(const [x,y] of path.slice(1)){
    const [a,b]=visible.at(-1)!;
    const length=Math.hypot(x-a,y-b)*kingdom.geo.kmPerUnit;
    if(distance+length>19){
      const f=(19-distance)/length;
      visible.push([a+(x-a)*f,b+(y-b)*f]);
      break;
    }
    distance+=length;
    visible.push([x,y]);
  }
  return visible;
}
export const surveyStreams=[
  ...townStreams.map(s=>s.name==='石磨溪'?{...s,path:upperMill(s.path)}:s),
  {name:'北倉出海谷',path:northValley},
  {name:'南嶺東谷',path:lakeValley},
  {name:'冰斗湖出水口',path:spill},
];

/** 河線從上游排到下游。白霧中斷後另起一筆，不在尚未露出的地方連線。 */
export function waterPaths(r:Realm) {
  return [...courses(r),...[...brooks,...surveyStreams].map(b=>b.path)].map((path,i)=>{
    const minor=i>=courseNames.length;
    let d='', marks='', run=0, last:Pt|undefined;
    for(const p of path){
      const [x,y]=p;
      if(r.fade(x,y)) {last=undefined;run=0;continue;}
      d+=(last?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
      if(last) {
        const a=x-last[0], b=y-last[1], len=Math.hypot(a,b);
        run+=len;
        if(len && run>(minor?Math.min(21,path.length):58)) {
          const w=minor?4.4:6, u=w*a/len, v=w*b/len;
          marks+='M'+(x-u-v*.76).toFixed(1)+' '+(y-v+u*.76).toFixed(1)+'l'+(2*u+v*.76).toFixed(1)+' '+(2*v-u*.76).toFixed(1)+'l'+(-2*u+v*.76).toFixed(1)+' '+(-2*v-u*.76).toFixed(1)+'Z';
          run=0;
        }
      }
      last=p;
    }
    return {d,marks,minor};
  });
}
