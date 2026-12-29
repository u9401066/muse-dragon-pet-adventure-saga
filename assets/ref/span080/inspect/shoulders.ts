// 沿著真實路程找能站得住的路肩。只在長空檔內找，不按固定里程塞路標。
import { Lines, type Pt, type Realm } from '../../../../src/engine/realm.ts';
import { heights } from '../../../../src/engine/landform/index.ts';
import { habitatMix, pickPlant } from '../../../map/road051/mix.ts';
import { reaches,gullies } from '../../../map/span080/sheet.ts';
import { marks082 } from '../preview.ts';
import { sitesOf,relicsOf } from '../../../map/road051/observations.ts';
import type { roads } from '../plan082.ts';
export type Sample={x:number;y:number;at:number;km:number};
type Road=typeof roads[number];
const {abs,hypot,min,round}=Math;
const {elevation:habitatElevation}=heights();
const drain=gullies.map(g=>({line:new Lines([g.path]),half:g.half}));
export function surveyor(w:Realm){
  const taken:Pt[]=[...marks082(w).flatMap(m=>[m.at,m.view?.at??m.at]),...w.spots.flatMap(s=>[s.at,s.mouth]),
    ...w.stations.map(s=>s.at),...w.stops.map(s=>s.at),...sitesOf(w).map(s=>s.mark),...relicsOf(w).map(s=>s.at),
    ...reaches.map(s=>s.at)];
  const list: (string|number)[][]=[];
  const stops: number[]=[];
  const near=(x:number,y:number)=>taken.some(([a,b])=>abs(a-x)<6&&hypot(a-x,b-y)<4.2);
  const pick=(r:Road,points:Sample[],start:number,end:number,link=false)=>{
    if(end-start<=30)return;
    const n=link?2:Math.ceil((end-start)/26);
    let last=start;
    for(let k=1;k<n;k++){
      const ideal=last+(end-last)/(n-k+1);
      let best=-Infinity,chosen:Sample|undefined,row:(string|number)[]|undefined;
      for(let i=1;i<points.length-1;i+=4){
        const p=points[i]!,{x,y,at,km}=p;
        if(km<1.1||points.at(-1)!.km-km<1.1)continue;
        if(at-last<10 || at-last>29.7 || end-at<10*(n-k) || end-at>29.7*(n-k) || abs(at-ideal)>10 || near(x,y))continue;
        if(!['=','.','t'].includes(w.ground(x,y)))continue;
        const a=points[i-1]!,b=points[i+1]!,angle=Math.atan2(b.y-a.y,b.x-a.x);
        for(const side of [-1,1]){
          const u=x-side*2.45*Math.sin(angle),v=y+side*2.45*Math.cos(angle);
          if(near(u,v)||w.verge(u,v)<1||!w.dryLand(u,v,.8)||!['.','t'].includes(w.ground(u,v)))continue;
          if(drain.some(g=>g.line.near(u,v,g.half+1)))continue;
          if(!w.dryLand((x+u)*.5,(y+v)*.5,.25))continue;
          const ridge=abs(habitatElevation(u+2,v)-habitatElevation(u-2,v))+abs(habitatElevation(u,v+2)-habitatElevation(u,v-2));
          const score=min(ridge/18,1.8)-abs(at-ideal)*.19+.7*Math.sin(.8*u+v*1.6);
          if(score<=best)continue;
          const mix=habitatMix(w,u,v);
          const key=pickPlant(mix,'low',Math.abs(Math.sin(95*u+37*v)*9871)%1);
          if(!key)continue;
          best=score;chosen=p;
          // 路程方向，兩邊各一公里。取九個等距點以免彎道切過山壁。
          const zs=Array.from({length:9},(_,j)=>{
            const target=km+(j-4)/4;
            let pos=i;
            while(pos>0&&points[pos]!.km>target)pos--;
            while(pos+1<points.length&&points[pos+1]!.km<target)pos++;
            const z=points[pos]!,t=points[pos+1]??z,f=(target-z.km)/(t.km-z.km||1);
            return round(habitatElevation(z.x+(t.x-z.x)*f,z.y+(t.y-z.y)*f));
          });
          row=[r.id,round(km*10),...[x,y,u,v].map(t=>+t.toFixed(4)),key,...zs];
        }
      }
      if(!row||!chosen)return;
      list.push(row);stops.push(chosen.at);last=chosen.at;taken.push([chosen.x,chosen.y]);
    }
  };
  return {pick,list,stops};
}
