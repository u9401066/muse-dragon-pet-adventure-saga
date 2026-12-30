/** 開發用。載入正式路網和實際地磚，比對只滑行、林間帶路與沒有樹幹三種試走。 */
import {offRoad,wayfoot} from '../../../../src/engine/foot.ts';
import {nearestMark,nearestSpot} from '../../../../src/engine/road-interactions.ts';
import {inspect} from '../wild/survey.ts';
import {sun} from '../../../map/daylight/sun.ts';
import {TILE} from '../../../../src/ui/world/land.ts';
import {SCALE as S, STROLL, type Pt} from '../../../../src/engine/realm.ts';
import {TownPaths} from '../../../../src/engine/walls.ts';
import {finalRadius,leftRoute, walk} from '../../../../src/engine/kingdom-walk.ts';
import {sitesOf,walkOf,relicsOf} from '../../../map/road051/observations.ts';
import {giants} from '../../../../src/ui/world/exploration.ts';
import {SceneryPassage} from '../../../maps/turns/passage.ts';
import {footprint,blockedByFootprints,type Footprint} from '../../../maps/turns/footprint.ts';
import {treeClearance} from '../../../maps/turns/access.ts';

const term=process.argv[2]??'first';
if(term!=='first'&&term!=='second'&&term!=='summer'&&term!=='winter')throw Error('請指定季節');
sun.term=term;
const {world:r,fixtures,marks,plan}=inspect(), field=new SceneryPassage(TILE,r,marks);
const paths=new TownPaths(r,field), plain=new TownPaths(r);
for(const [g,d] of plan.walls){paths.add(g,d); plain.add(g,d);}
const tiles=new Set<string>(), feet:Footprint[]=[];
function load(x:number,y:number){
  const key=Math.floor(x/TILE)+'/'+Math.floor(y/TILE);
  if(tiles.has(key))return;
  tiles.add(key);
  const layout=plan.sow(key,fixtures);
  field.register(key,layout,layout,fixtures);
  for(const g of layout){
    const f=footprint(g);
    if(f&&treeClearance(g,fixtures,r,marks)) feet.push(f);
  }
}
const dist=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const entries=new Map<string,number>();
const lines:{type:string;id:string;line:readonly Pt[]}[]=[];
const add=(type:string,id:number|string,line:readonly Pt[])=>{
  if(line.length){entries.set(type,(entries.get(type)??0)+1);lines.push({type,id:String(id),line});}
};
r.roads.lines.forEach((line,i)=>add('大道',i+1,line));
r.trails.lines.forEach((line,i)=>add('小徑',i+1,line));
for(const [i,[g,d]] of plan.walls.entries())add('城門',i,[[g.at.x/S,g.at.y/S],[(g.x+d)/S,(g.y+24)/S]]);
for(const m of marks)add('見聞',m.id,[m.at,m.view?.at??m.roadside??m.at]);
for(const p of r.stops)add('聚落',p.id,[p.at,p.at]);
for(const p of r.stations){add('驛站',p.id,[p.at,p.at]);if(p.isle)add('離島',p.id,[p.isle,p.isle]);}
for(const [i,s] of r.spots.entries())add('支線入口',i,[s.mouth,s.mouth]);
for(const [i,s] of [...sitesOf(r),...walkOf(r).stops].entries())add('自然觀察',i,[s.at,s.mark]);
for(const [i,s] of relicsOf(r).entries())add('遺跡',i,[s.stop,s.at]);
for(const [i,s] of giants.entries())add('巨木',i,[s.start,s.root]);
let segments=0,hits=0;
for(const {type,id,line} of lines){
  for(let j=1;j<line.length;j++){
    const a=line[j-1]!,b=line[j]!, steps=Math.max(1,Math.ceil(dist(a,b)*S/80));
    for(let n=0;n<=steps;n++)for(const dx of [-60,60])for(const dy of [-60,60]){
      load((a[0]+(b[0]-a[0])*n/steps)*S+dx,(a[1]+(b[1]-a[1])*n/steps)*S+dy);
    }
    segments++;
    if(feet.some(f=>((a[0]*S-f.x)/f.rx)**2+((a[1]*S-f.y)/f.ry)**2<1)||blockedByFootprints(feet,a[0]*S,a[1]*S,b[0]*S,b[1]*S)){
      console.log('樹幹占用引道',type,id,a,b);
      hits++;
    }
  }
}
console.log({term,segments,hits,tiles:tiles.size,feet:feet.length,entries:Object.fromEntries(entries)});
const original=feet.slice();
const dt=50, stride=STROLL*dt/1000/S;
function trial(walls:TownPaths,line:readonly Pt[],guide:boolean,radius=.55) {
  const todo=leftRoute(r,walls,line);
  let a=todo[0]!, steps=0;
  walls.release();
  for(let i=1;i<todo.length;i++){
    const b=todo[i]!;
    let best=dist(a,b), stalled=0;
    while(dist(a,b)>=(i===todo.length-1?radius:.55)) {
      const c=guide?walls.ahead(a,b):b;
      const d=dist(a,c)||1;
      const p=walk(r,walls,{x:a[0]*S,y:a[1]*S},(c[0]-a[0])*stride/d,(c[1]-a[1])*stride/d,()=>true);
      steps++;
      a=[p.x,p.y];
      const gap=dist(a,b);
      if(gap<best-.03){best=gap;stalled=0;}
      if(++stalled>90||p.barred)return {ok:false,steps,at:a,to:b};
    }
  }
  return {ok:true,steps,at:a};
}
const report:Record<string,{all:number;none:number;slide:number;guide:number;steps:number}>={};
const errors:string[]=[];
function run(type:string,id:string,line:readonly Pt[],arrived?:(p:Pt)=>boolean,radius=.55) {
  const stat=report[type]??={all:0,none:0,slide:0,guide:0,steps:0};
  stat.all++;
  const a=trial(plain,line,false);
  const b=trial(paths,line,false), c=trial(paths,line,true,radius);
  if(arrived)for(const result of [a,b,c])result.ok=result.ok&&arrived(result.at);
  if(a.ok)stat.none++;
  if(b.ok)stat.slide++;
  if(c.ok)stat.guide++; else errors.push([type,id,a.ok?'新增卡點':'基準也不通',...c.at].join(' '));
  stat.steps+=c.steps;
}
for(const {type,id,line} of lines)if(type==='大道'||type==='小徑'){
  run(type,id,line,type==='小徑'?at=>nearestSpot(r.spots,...at)===Number(id)-1:undefined);
  run(type,id+'回',[...line].reverse());
}
// 從最近的大道往回約八格，按遊戲的帶路順序，實踩至見聞觸發範圍。
for(const m of marks){
  const road=r.roads.near(...m.at,300);
  if(!road)throw Error('找不到道路 '+m.id);
  const pts=r.roads.lines[road.line]!;
  const start=pts.filter(p=>dist(p,road.at)>7).sort((a,b)=>dist(a,road.at)-dist(b,road.at))[0]??pts[0]!;
  const raw=r.route(start,m.at);
  const path=offRoad(r,m.at)||!raw.length?wayfoot(r,start,m.at).path:[...raw.filter((_,i)=>i%2===0),m.at];
  const line=[start,...paths.join(start,path)];
  // 原野路點可能相距十多格。沿線載入地磚，避免只在兩端量到樹。
  line.forEach(([x,y],i)=>{
    const a=line[i-1]??line[i]!, steps=Math.max(1,Math.ceil(dist(a,line[i]!)*S/80));
    for(let n=0;n<=steps;n++)for(const dx of [-100,100])for(const dy of [-100,100]){
      load((a[0]+(x-a[0])*n/steps)*S+dx,(a[1]+(y-a[1])*n/steps)*S+dy);
    }
  });
  run('見聞',m.id,line,p=>nearestMark([m],...p)===m,finalRadius(m.at,line.at(-1)!,marks));
}

for(let i=0;i<original.length;i+=Math.ceil(original.length/240)){
  const f=original[i]!, theta=(i%17)*Math.PI/17;
  const a:Pt=[(f.x-Math.cos(theta)*380)/S,(f.y-Math.sin(theta)*380)/S];
  const b:Pt=[(f.x+Math.cos(theta)*380)/S,(f.y+Math.sin(theta)*380)/S];
  for(let n=0;n<=10;n++)for(const dx of [-110,110])for(const dy of [-110,110]) load((a[0]+(b[0]-a[0])*n/10)*S+dx,(a[1]+(b[1]-a[1])*n/10)*S+dy);
  if(!trial(plain,[a,b],false).ok||!trial(plain,[b,a],false).ok)continue;
  run('穿林',String(i),[a,b]);run('穿林',i+'回',[b,a]);
}
// 人工壓力場景。五個連在一起的最大幹心，原路點在另一端，不可穿過或取消碰撞。
field.clear();
const x=510*S,y=709*S;
const row=[-32,-16,0,16,32].map(d=>({key:'banyan',x,y:y+d,w:170,h:152,flip:false}));
field.register(Math.floor(x/TILE)+'/'+Math.floor(y/TILE),row,row,[]);
for(const dir of [1,-1])for(const shift of [-24,-16,-8,0,8,16,24]){
  run('人工密林',dir+'/'+shift,[[(x-320*dir)/S,(y+shift)/S],[(x+320*dir)/S,(y+shift)/S]]);
}
console.log(report,errors,{loaded:tiles.size,registered:feet.length});
if(errors.length||hits)process.exitCode=1;
