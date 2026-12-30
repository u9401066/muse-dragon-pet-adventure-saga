/** 離線重播正式路網，只把城站和路上的常駐見聞當作保底。世界單位為格，沿路里程為步行秒。 */
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { inspect } from '../../../../assets/ref/resolution083/wild/survey.ts';
import { nearestMark, nearestPlace, nearestSpot } from '../../../../src/engine/road-interactions.ts';
import { paceOf, SCALE, STROLL, type Pt } from '../../../../src/engine/realm.ts';
import { TownPaths } from '../../../../src/engine/walls.ts';
import { FAR } from '../../../../src/ui/content.ts';
import { travelMarks } from '../../../../src/ui/realm.ts';
import { townsOn } from '../../../../src/ui/useWalk.ts';
import { fieldAt } from '../../../../src/ui/world/exploration.ts';

export const { world:w, fixtures:actual, marks:all, plan } = inspect();
// 重算選址時排除這一批本身，才不會每量一次就往外搬一輪。
export const fixtures=actual.filter(f=>!f.key.startsWith('way-verge-'));
export const allMarks=all.filter(m=>!m.id.startsWith('verge-'));
export const walls = new TownPaths(w);
for (const [gate,dx] of plan.walls) walls.add(gate,dx);
export const towns = [...townsOn(w), ...FAR.filter(s=>s.step<=w.mistStep)];
export const live = travelMarks(w,[],()=>'');
export const marks = live.filter(m=>!m.id.startsWith('verge-'));

export type Site = {id:string; at:Pt; mark:Pt; sea:boolean; reach:number};
export type Point = {x:number; y:number; nx:number; ny:number; t:number; id:string|undefined};
export type Path = {name:string; len:number; points:Point[]};
export const d = (a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const f = (t:number)=>Number(t.toFixed(2));

// 看見已完成的野外觀察或故事圈也要讓位。只有在試放的時候才查它們。
export function active(x:number,y:number,avoid=false) {
  const town=nearestPlace(towns,x,y,walls);
  if(town)return town.name;
  const page=nearestMark(marks,x,y);
  if(page || !avoid)return page?.id;
  const spot=nearestSpot(w.spots,x,y);
  return spot>=0?'支線'+spot:fieldAt(w,x,y,[]);
}

export function measure(name:string,line:readonly Pt[]):Path {
  const points:Point[]=[];
  let len=0;
  for(let i=1;i<line.length;i++){
    const a=line[i-1]!, b=line[i]!, span=d(a,b), n=Math.ceil(span/.1);
    for(let j=0;j<n;j++){
      const x=a[0]+(b[0]-a[0])*(j+.5)/n, y=a[1]+(b[1]-a[1])*(j+.5)/n;
      const speed=paceOf(w.ground(x,y));
      assert(speed>0,name+' 無法通行 '+[x,y]);
      const dt=span/n*SCALE/(STROLL*speed);
      points.push({x,y,t:len+dt/2,nx:(a[1]-b[1])/span,ny:(b[0]-a[0])/span,id:active(x,y)});
      len+=dt;
    }
  }
  assert(points.length,name+' 找不到行走路線');
  return {name,points,len};
}

export function trip(a:string,b:string) {
  const at=(name:string)=>towns.find(q=>q.name===name)!.at;
  return measure(a+'→'+b,w.route(at(a),at(b)));
}

type Window = {id:string; a:number; b:number; t:number};
/** 一段連續亮鈕只算一次。a、b 是首末取樣時刻，t 是中點。正式驗收另量靠左行走和按鈕初亮。 */
export function windows(path:Path,sites:readonly Site[]) {
  const rows:Window[]=[];
  let last:Window|undefined;
  for(const {x,y,t,id:base} of path.points){
    const id=base??sites.find(s=>Math.abs(s.at[0]-x)<5&&
      (Math.hypot(x-s.at[0],y-s.at[1])<s.reach||Math.hypot(x-s.mark[0],y-s.mark[1])<1.5))?.id;
    if(!id){last=undefined;continue}
    if(last?.id===id){last.b=t; last.t=(last.a+t)/2;}
    else rows.push(last={id,a:t,b:t,t});
  }
  return rows;
}

export function gaps(path:Path,sites:readonly Site[]) {
  const times=[0,...windows(path,sites).map(q=>q.t),path.len];
  return times.slice(1).map((b,i)=>({a:times[i]!,b,gap:b-times[i]!}));
}

/** 每行一個候選位置，方便逐點看版本差異。 */
export const siteFile = import.meta.dir+'/proposed12.jsonl';
export function loadSites(): Site[] {
  return readFileSync(siteFile,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line));
}
