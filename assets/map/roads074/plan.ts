/** 只在製圖時跑。先按聚落與地形挑選山腳、河階、田界等中繼位置，再求各段的低成本路線。 */
import {Realm, length, type Pt, type Shape} from '../../../src/engine/realm.ts';
import {expandRoad, type Corridor} from '../../../src/engine/crossroads.ts';
import shape from '../../../src/content/maps/kingdom-shape.json';
import {kingdom,terrain} from '../../../src/ui/content.ts';
import {stations,originalPages,roadTraces} from '../../../src/ui/realm.ts';
import {waterAt} from '../../../src/engine/creeks.ts';
import {heights} from '../../../src/engine/landform/index.ts';

const r=new Realm(kingdom,shape as unknown as Shape,terrain,stations,waterAt,[]);
const field=heights(), unit=kingdom.geo.kmPerUnit*1000;
const d=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const obstacles=[...r.stops,...r.stations,...r.bridges,...r.spots,...roadTraces].map(s=>s.at);
for(const w of originalPages) obstacles.push(w.art);
const usable=(p:Pt)=>r.dryLand(...p,2.5) && !r.cliffs.near(...p,3) && r.massif(...p)<.38
  && !r.trails.near(...p,3) && r.ground(...p)!=='~'
  && !obstacles.some(q=>Math.abs(q[0]-p[0])<5 && d(p,q)<5);

// 每格 2 單位，向十六方試走。距離是下界，逆坡和順坡採同一代價，回程也要走得動。
function path(start:Pt,goal:Pt):Pt[] {
  const left=Math.min(start[0],goal[0])-30, right=Math.max(start[0],goal[0])+30;
  const top=Math.min(start[1],goal[1])-30, bottom=Math.max(start[1],goal[1])+30;
  const points=new Map<number,Pt>(), score=new Map<number,number>(), via=new Map<number,number>();
  const open=new Set<number>(), forbidden=new Set<number>();
  const code=([x,y]:Pt)=>x*4096+y;
  const root=code(start);
  if(!usable(start)||!usable(goal)) throw Error('中繼點沒有足夠路肩 '+start+' → '+goal);
  open.add(root); score.set(root,0); points.set(root,start);
  while(open.size) {
    let id=-1, best=Infinity;
    for(const key of open) {
      const f=score.get(key)!+d(points.get(key)!,goal);
      if(f<best){id=key;best=f;}
    }
    open.delete(id);
    const p=points.get(id)!;
    if(id===code(goal)){
      const out:Pt[]=[];
      for(let i:number|undefined=id;i!==undefined;i=via.get(i)) out.unshift(points.get(i)!);
      return out;
    }
    const z=field.elevation(...p);
    for(const dx of [-4,-2,0,2,4]) for(const dy of [-4,-2,0,2,4]){
      if (Math.max(Math.abs(dx),Math.abs(dy))===4 && Math.min(Math.abs(dx),Math.abs(dy))!==2) continue;
      const q:Pt=[p[0]+dx,p[1]+dy], j=code(q);
      if(forbidden.has(j)||q[0]<left||q[1]<top||q[0]>right||q[1]>bottom) continue;
      const step=d(p,q), base=score.get(id)!, old=score.get(j)??Infinity;
      if(base+step>=old) continue;
      if(!points.has(j) && !usable(q)){forbidden.add(j);continue;}
      const grade=Math.abs(field.elevation(...q)-z)/(step*unit);
      const cost=base+step*(1+24*grade+5*field.slope(...q)+(r.isWoods(...q) ? .28 : 0));
      if(cost<old){points.set(j,q);score.set(j,cost);via.set(j,id);open.add(j);}
    }
  }
  throw Error('找不到通路 '+start+' → '+goal);
}

function simplify(points:Pt[]):Pt[] {
  const a=points[0]!,b=points.at(-1)!;
  let widest=1.8, index=0;
  for(let i=1;i<points.length-1;i++){
    const p=points[i]!;
    const h=Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/d(a,b);
    if(h>widest){widest=h; index=i;}
  }
  return !index ? [a,b] : [...simplify(points.slice(0,index+1)).slice(0,-1),...simplify(points.slice(index))];
}

const links:[string,string,Pt[]][]=[
  ['grain','山腳運糧道',[[582,652],[560,660],[526,696],[490,710],[464,746],[458,776]]],
  ['wax','燭市舊道',[[510,914],[532,932],[564,940],[588,950]]],
  ['tea','茶棚橫路',[[706,736],[722,770],[754,792],[782,830]]],
  ['pond','百塘田間路',[[692,894],[728,884],[766,896],[804,902],[828,908],[840,898]]],
];
const routes:Corridor[]=[];
for(const [id,name,chain] of links) {
  const knots:number[][]=[];
  for(let i=1;i<chain.length;i++) {
    const pts=simplify(path(chain[i-1]!,chain[i]!));
    if(i>1) pts.shift();
    knots.push(...pts.map(p=>[...p]));
  }
  for(const i of [0,knots.length-1]) {
    const [x,y]=knots[i]!, hit=r.roads.near(x!,y!,3);
    if(!hit) throw Error('要接上既有道路 '+knots[i]);
    knots[i]=hit.at.map(q=>Math.round(q*1000)/1000);
  }
  const road={id,name,knots}, {pts}=expandRoad(road);
  for(const [i,p] of pts.entries()) {
    const prev=pts[i-1];
    if(prev && Math.abs(field.elevation(...prev)-field.elevation(...p))>=.05*unit*d(prev,p))
      throw Error(name+' 平滑後坡度超過 5% '+p);
    if(!usable(p)) throw Error(name+' 未保留路肩 '+p);
    if(d(p,pts[0]!)>8 && d(p,pts.at(-1)!)>8 && r.roads.near(...p,3))
      throw Error(name+' 穿越其他道路 '+p);
  }
  routes.push(road);
  console.log(name,Math.round(length(pts)),JSON.stringify(knots));
}
await Bun.write('src/content/maps/kingdom-crossroads.json','[\n  '+routes.map(r=>JSON.stringify(r)).join(',\n  ')+'\n]\n');
