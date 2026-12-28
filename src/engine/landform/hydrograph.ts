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

import { surveyStreams } from './tributaries.ts';
export { surveyStreams } from './tributaries.ts';

// 箭頭兩端沿同一段河心量距。長直段與密集的折點用相同間隔，河彎不沿切線飛到岸上。
function arrows(run:Pt[],minor:boolean) {
  const arc=[0], half=minor?4.4:6;
  for(let j=1;j<run.length;j++){
    const [a,b]=run[j-1]!, [x,y]=run[j]!;
    arc.push(arc[j-1]!+Math.hypot(x-a,y-b));
  }
  const total=arc.at(-1)!;
  if(total<2*half)return '';
  const count=Math.max(1,Math.round(total/(minor?23:58)));
  let marks='',i=1;
  function at(dist:number):Pt {
    while(i<run.length-1 && arc[i]!<=dist)i++;
    const [x,y]=run[i-1]!, [a,b]=run[i]!;
    const k=(dist-arc[i-1]!)/(arc[i]!-arc[i-1]!);
    return [x+k*(a-x),y+k*(b-y)];
  }
  for(let n=0;n<count;n++){
    const center=(n+.5)*total/count;
    const [a,b]=at(center-half), [x,y]=at(center+half);
    const u=(x-a)*.38, v=(y-b)*.38;
    marks+='M'+(a-v).toFixed(2)+' '+(b+u).toFixed(2)+'L'+x.toFixed(2)+' '+y.toFixed(2)+'L'+(a+v).toFixed(2)+' '+(b-u).toFixed(2)+'Z';
  }
  return marks;
}

/** 河線從上游排到下游。白霧中斷後另起一筆，不在尚未露出的地方連線。 */
export function waterPaths(r:Realm) {
  return [...courses(r),...[...brooks,...surveyStreams].map(b=>b.path)].map((path,i)=>{
    const minor=i>=courseNames.length;
    let d='', marks='';
    const run:Pt[]=[];
    for(const p of path){
      const [x,y]=p;
      if(r.fade(x,y)){
        if(run.length)marks+=arrows(run,minor);
        run.length=0;
        continue;
      }
      d+=(run.length?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
      run.push(p);
    }
    return {d,marks:marks+arrows(run,minor),minor,survey:i>=courseNames.length+brooks.length};
  });
}
