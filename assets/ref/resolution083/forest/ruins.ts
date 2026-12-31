/** 僅供勘地。徹底退霧、橋都喚過名，讀取遊戲正在用的路網和樹石，不更動存檔。
 * 從最近路心嘗試來回。另試的分段路線只供找入口，不能用它把自動帶路記為通過。
 */
import {readFileSync} from 'node:fs';
import {wayfoot} from '../../../../src/engine/foot.ts';
import {heights} from '../../../../src/engine/landform/index.ts';
import {SCALE as S, STROLL, type Pt} from '../../../../src/engine/realm.ts';
import {TownPaths} from '../../../../src/engine/walls.ts';
import {finalRadius, leftRoute, walk} from '../../../../src/engine/kingdom-walk.ts';
import {TILE} from '../../../../src/ui/world/land.ts';
import {sun} from '../../../map/daylight/sun.ts';
import {SceneryPassage} from '../../../maps/turns/passage.ts';
import {footprint} from '../../../maps/turns/footprint.ts';
import {treeClearance} from '../../../maps/turns/access.ts';
import {inspect} from '../wild/survey.ts';

const term=process.argv[2];
if(term!=='first'&&term!=='second'&&term!=='summer'&&term!=='winter') throw Error('請指定 first、summer、second 或 winter');
sun.term=term;
const rules=readFileSync('docs/ruins090/codex.md','utf8').split('## 二、')[1]?.split('不必保留')[0];
const circles=Array.from((rules??'').matchAll(/\| ([^|]+) \| \((\d+),(\d+)\) \| (\d+) \|/g),
  ([,name,x,y,radius])=>({name:name!, at:[Number(x),Number(y)] as Pt, radius:Number(radius)}));
if(circles.length!==16||new Set(circles.map(v=>v.name)).size!==circles.length)throw Error('請重新核對遺跡預留表');
const {world:r,fixtures,marks,plan}=inspect();
const field=new SceneryPassage(TILE,r,marks), walls=new TownPaths(r,field);
for(const [gate,d] of plan.walls)walls.add(gate,d);
const dist=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const tiles=new Set<string>();
const roots:{at:Pt;key:string}[]=[];
function load(a:Pt,b:Pt,margin:number) {
  // 依包圍矩形列出所有相交地磚。長斜線切短，避免預載整片山坡。
  const count=Math.max(1,Math.ceil(dist(a,b)*S/TILE));
  let x=a[0]*S,y=a[1]*S;
  for(let i=1;i<=count;i++){
    const u=(a[0]+i/count*(b[0]-a[0]))*S, v=(a[1]+i/count*(b[1]-a[1]))*S;
    for(let c=Math.floor((Math.min(x,u)-margin)/TILE);c<=Math.floor((Math.max(x,u)+margin)/TILE);c++){
      for(let d=Math.floor((Math.min(y,v)-margin)/TILE);d<=Math.floor((Math.max(y,v)+margin)/TILE);d++){
        const key=c+'/'+d;
        if(tiles.has(key))continue;
        tiles.add(key);
        const growth=plan.sow(key,fixtures);
        field.register(key,growth,growth,fixtures);
        for(const g of growth){
          const f=footprint(g);
          if(f&&treeClearance(g,fixtures,r,marks))roots.push({at:[f.x/S,f.y/S],key:g.key});
        }
      }
    }
    x=u;y=v;
  }
}

// 依同目錄 routes.ts 的 50 毫秒步幅試走。終點採半徑 1.5 格的假設見聞圈。
function follow(start:Pt,goal:Pt,direct=false) {
  const route=direct?{whole:true,path:[goal]}:wayfoot(r,start,goal);
  let at=start;
  const result=(arrived:boolean)=>({at,remaining:dist(at,goal),whole:route.whole,ok:arrived&&route.whole&&dist(at,goal)<=1.5});
  if(!route.path.length)return result(false);
  walls.release();
  const points=leftRoute(r,walls,[start,...walls.join(start,route.path)]);
  const last=finalRadius(goal,points.at(-1)!,[{at:goal,reach:1.5}]);
  for(let i=1;i<points.length;i++){
    const target=points[i]!;
    load(at,target,3*S);
    let best=dist(at,target),stalled=0;
    while(dist(at,target)>=(i===points.length-1?last:.55)){
      const steer=walls.ahead(at,target), step=STROLL*.05/S/(dist(at,steer)||1);
      const p=walk(r,walls,{x:at[0]*S,y:at[1]*S},(steer[0]-at[0])*step,(steer[1]-at[1])*step,()=>true);
      at=[p.x,p.y];
      if(dist(at,target)<best-.03){best=dist(at,target);stalled=0;}
      if(p.barred||++stalled>90)return result(false);
    }
  }
  return result(true);
}
const rows=circles.map(({name,at,radius})=>{
  load(at,at,(radius+2)*S);
  const collision=roots.filter(g=>dist(g.at,at)<radius);
  const objects=fixtures.filter(f=>dist([f.x/S,f.y/S],at)<radius).map(f=>f.key);
  const road=r.roads.near(...at,250);
  const outward=road&&follow(road.at,at);
  const back=road&&outward?.ok?follow(outward.at,road.at):null;
  return {name,at,radius,collision,objects,road:road?.at,roadDistance:road?.d,outward,back,ok:!!back?.ok};
});
function staged(points:Pt[]){
  let at=points[0]!;
  const checks:Pt[]=[at];
  for(const target of points.slice(1)){
    const from=at,n=Math.ceil(dist(from,target)/12);
    for(let i=1;i<=n;i++){
      const goal:Pt=[from[0]+i/n*(target[0]-from[0]),from[1]+i/n*(target[1]-from[1])];
      const straight=follow(at,goal,true);
      const leg=straight.ok?straight:follow(straight.at,goal);
      if(!leg.ok)return {ok:false,checks,stop:leg};
      at=leg.at;
      checks.push(at);
    }
  }
  return {ok:true,checks};
}
const city=rows.find(v=>v.name==='等了很久的城')!,lamp=rows.find(v=>v.name==='礦燈山燈座')!;
const west=city.road, bend:Pt=[288,535];
const alternatives=west?{city:staged([west,city.at,west]),lamp:staged([west,bend,lamp.at,bend,west])}:null;

// 只計高程剖面。高窗、燈座、樹冠與建築物都要另核對。每段最長 6.25 公尺。
const {elevation}=heights();
function sight(name:string,target:string){
  const start=r.stops.find(s=>s.name===name)!.at,end=rows.find(s=>s.name===target)!.at;
  const za=elevation(...start),zb=elevation(...end),n=Math.ceil(dist(start,end)*40);
  let above=0,minEye=0;
  for(let i=1;i<n;i++){
    const t=i/n;
    const z=elevation(start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t);
    above=Math.max(above,z-((za+1.5)*(1-t)+(zb+1.5)*t));
    minEye=Math.max(minEye,(z-zb*t)/(1-t)-za);
  }
  return {name,start,target,end,above,minEye};
}
const sights=[sight('風鈴哨塔','空門框'),sight('七井礦場','礦燈山燈座'),sight('星塔','夏天的雪')];
console.log(JSON.stringify({term,network:r.laid?'鋪設表':'現役底圖',rows,alternatives,sights}));
