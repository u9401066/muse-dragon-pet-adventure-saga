// bun assets/map/roads074/audit/pairs.ts
// 逐站雙向重算。單線空檔分開看會漏掉轉入另一條路時接起來的長空檔。
// 比照 KingdomScene 隔點取樣再補終點，量到房屋引導前為止。方向相反不能共用首尾。
import { world,distance } from './routes.ts';
import { nearestMark, nearestPlace, nearestSpot } from '../../../../src/engine/road-interactions.ts';
import { paceOf, SCALE, STROLL, type Pt } from '../../../../src/engine/realm.ts';
import { travelMarks } from '../../../../src/ui/realm.ts';
const sites=[...world.stops,...world.stations],marks=travelMarks(world,[],()=> '');
// 每段只算一次，保留首尾無按鈕的秒數，整段無互動時將尾端接到下一段。
function leg(a:Pt,b:Pt){
 let head=0,tail=0,long=0,touched=false,wall:Pt|undefined;
 const d=distance(a,b),n=Math.ceil(d/.1);
 for(let k=0;k<n;k++){
  const t=(k+.5)/n, p:Pt=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const speed=paceOf(world.ground(...p));
  if(!speed){wall=p;break;}
  if(nearestPlace(sites,...p)||nearestSpot(world.spots,...p)>=0||nearestMark(marks,...p)){touched=true;tail=0;continue;}
  tail+=d/n*SCALE/STROLL/speed;
  if(!touched)head=tail;
  long=Math.max(long,tail);
 }
 return {head,tail,long,touched,wall};
}
const memo=new Map<string,ReturnType<typeof leg>>();
const misses=new Set<string>(),blank=new Set<string>(),blocked=new Map<string,string>();
let longest=0,n=0,worst='';
for(const from of sites)for(const to of sites){
 if(from===to) continue;
 n++;
 const way=world.route(from.at,to.at),path=way.filter((_,i)=>i%2===0);
 if(!path.length){misses.add(from.name+' → '+to.name);continue;}
 path.unshift(from.at);
 path.push(to.at);
 let gap=0,start=path[0]!;
 for(let i=1;i<path.length;i++){
  const a=path[i-1]!,b=path[i]!,key=a+'-'+b;
  if(!memo.has(key))memo.set(key,leg(a,b));
  const q=memo.get(key)!;
  if(q.wall)blocked.set(q.wall.map(v=>v.toFixed(1)).join(','),from.name+' → '+to.name);
  const m=Math.max(gap+q.head,q.long);
  if(m>longest){worst=from.name+' → '+to.name+' '+start+' '+b;longest=m;}
  if(m>30)blank.add(from.name+' → '+to.name);
  if(q.touched){start=a;gap=0;}
  gap+=q.tail;
 }
}
console.log({n,unique:memo.size,misses:misses.size,blank:blank.size,blocked:blocked.size,longest,worst});
if(misses.size || blank.size || blocked.size){
  console.error('未接通', [...misses].slice(0,5),'超過三十秒', [...blank].slice(0,5),'無法行走', [...blocked].slice(0,5));
  process.exitCode=1;
}
