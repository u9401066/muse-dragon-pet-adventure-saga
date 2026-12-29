/** 離線複核溪溝。bun assets/ref/span080/drain/clearance.ts，比對通過後加 --write 重製 clearance.csv。 */
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync } from 'node:fs';
import { HALF, SCALE as S, type Pt } from '../../../../src/engine/realm.ts';
import { Survey } from '../../../../src/ui/world/survey.ts';
import { relicsOf, sitesOf } from '../../../map/road051/observations.ts';
import { gullies, reaches } from '../../../map/span080/sheet.ts';
import { forks080 } from '../../../map/span080/forks/sheet.ts';
import { roads, barriers } from '../plan082.ts';
import { preview, marks082, banks } from '../preview.ts';

const r=preview(), marks=marks082(r), sites=sitesOf(r), relics=relicsOf(r);
// Survey 建地磚時需要兩張空畫布。這裡只取實際的城門和小站位置，不開瀏覽器或繪圖。
const survey=(()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'document');
  if(!old)Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({})}});
  try{return new Survey(r,r.faded,{},0)}
  finally{if(!old)Reflect.deleteProperty(globalThis,'document')}
})();
const {min,max,hypot,cos,sin,abs}=Math;
const pt=(p:number[]):Pt=>[p[0]!,p[1]!];
const path=(id:string,pts:readonly Pt[],half=0)=>({id,pts,half});
const point=(id:string,at:Pt)=>path(id,[at,at]);
type Path=ReturnType<typeof path>;
function projection(p:Pt,a:Pt,b:Pt) {
  const x=b[0]-a[0],y=b[1]-a[1],u=p[0]-a[0],v=p[1]-a[1];
  const t=min(1,max(0,(u*x+v*y)/(x*x+y*y||1)));
  return hypot(u-x*t,v-y*t);
}
// 相交歸零。未相交時最近點對中至少一點是端點，平行與零長度線段也適用。
function gap(a:Pt,b:Pt,c:Pt,d:Pt) {
  const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1],det=x*v-y*u;
  if(det) {
    const h=c[0]-a[0],k=c[1]-a[1],s=(h*v-k*u)/det,t=(h*y-k*x)/det;
    if(s>=0&&s<=1&&t>=0&&t<=1)return 0;
  }
  return min(projection(a,c,d),projection(b,c,d),projection(c,a,b),projection(d,a,b));
}

// 過橋時只讓出橋面或踏石的長度。涵口仍是路面，取斜交的水寬，前後各留八像素。
// 以橋軸和橫軸切開每段路，只略過該處的通行範圍，該路其餘部分照常檢查。
function outside(line:Path,at:Pt,angle:number,along:number,across:number){
  const out:Path[]=[];
  for(let i=1;i<line.pts.length;i++){
    const a=line.pts[i-1]!,b=line.pts[i]!,cuts=[0,1];
    const pos=(p:Pt,t:number)=>(p[0]-at[0])*cos(t)+(p[1]-at[1])*sin(t);
    const axes=[[angle,along],[angle+Math.PI/2,across]] as const;
    for(const [t,limit] of axes)for(const edge of [-limit,limit]){
      const k=(edge-pos(a,t))/(pos(b,t)-pos(a,t));
      if(k>0&&k<1)cuts.push(k);
    }
    const lerp=(k:number):Pt=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
    cuts.sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j++){
      const start=cuts[j-1]!,end=cuts[j]!,m=lerp((start+end)/2);
      if(axes.some(([angle,h])=>abs(pos(m,angle))>h))out.push(path(line.id,[lerp(start),lerp(end)]));
    }
  }
  return out;
}

const routes=roads.flatMap(s=>{
  const half=s.level==='小徑'||s.level==='水路'?HALF.trail:HALF.road;
  const pts=s.pts.map(pt);
  const parts=(s.drawnParts??[]).map(p=>p.map(pt));
  if(s.id==='grey-ferry')parts.push([...pts.slice(0,7),banks[0]],[banks[1],...pts.slice(7)]);
  return [pts,...parts].map(p=>path(s.id,p,half));
});
const stories082=r.spots.map(s=>({...s,id:forks080.find(f=>f.region===s.region&&f.fork===s.fork)!.id}));
const branches=stories082.map(s=>path(s.id,[s.mouth,s.at],HALF.trail));
const towns=r.stops.map(s=>point(s.name,s.at));
const stops=r.stations.map(s=>point(s.id,s.at));
const stories=stories082.map(s=>point(s.id,s.at));
const gates=survey.walls.map(([g,dx])=>{
  const at:Pt=[g.at.x/S,g.at.y/S];
  const name=[...towns,...stops].find(t=>projection(at,t.pts[0]!,t.pts[0]!)<.001)!.id;
  // TownPaths.add 的門檻在立圖腳點下方 24 像素。
  return path(name,[at,[(g.x+dx)/S,(g.y+24)/S]]);
});
const signs=marks.map(m=>path(m.id,[m.at,m.view?.at??m.roadside??m.at]));
const nature=[...sites.map(s=>path(s.ref,[s.at,s.mark])),...relics.map(s=>path(s.id,[s.stop,s.at]))];
const blockades=[...barriers.map(s=>point(s.name,pt(s.at))),...banks.map((at,i)=>point('灰渡'+(i+1),at))];
const results=[['溝代號','通行處','半寬格','過橋區外路心','其他路面','故事小徑','城鎮','小站','故事點','門檻引道','見聞牌與痕跡','自然觀察與古物','路障與渡頭','其他橋涵','其他溝岸']
  .flatMap((s,i)=>i<3?[s]:[s,'淨距格'])];
const limits=new Map<string,number>();
for(const g of gullies){
  const list=reaches.filter(s=>g.sites.includes(s.id));
  const others:Path[]=[], own:Path[]=[];
  for(const route of routes) {
    const b=list.find(s=>s.road===route.id);
    if(!b){others.push(route);continue}
    const h=b.build==='culvert'?g.half/abs(sin(b.flow-b.angle))+8/S:b.beam/(2*S);
    own.push(...outside(route,b.at,b.angle,h,(b.lane+14)/(2*S)));
  }
  const trails=branches.filter(f=>{
    if(g.id!=='banyan'||f.id!=='w3-village-with-two-stories')return true;
    // 西側木棧道只在路口向外延伸 65 像素，路尾仍要驗。
    const b=list[0]!;
    own.push(...outside(f,b.at,b.angle,28/S,(b.lane/2+7-4+65)/S));
    return false;
  });
  const crossings=reaches.filter(s=>!g.sites.includes(s.id)).map(s=>point(s.id,s.at));
  const water=gullies.filter(s=>s!==g).map(s=>path(s.id,s.path,s.half));
  const row=[g.id,g.sites.join('／'),String(g.half)];
  for(const group of [own,others,trails,towns,stops,stories,gates,signs,nature,blockades,crossings,water]){
    let nearest='',d=Infinity;
    for(const {id,pts,half} of group)for(let i=1;i<pts.length;i++){
      const a=pts[i-1]!,b=pts[i]!;
      for(let j=1;j<g.path.length;j++) {
        const c=g.path[j-1]!,e=g.path[j]!;
        const clearance=gap(a,b,c,e)-g.half-half;
        if(clearance<d){nearest=id;d=clearance}
      }
    }
    const key=results[0]![row.length]!;
    limits.set(key,min(limits.get(key)??Infinity,d));
    assert(Number.isFinite(d)&&d>0,[g.id,key,nearest,d].join(' '));
    row.push(nearest,d.toFixed(4));
  }
  results.push(row);
}
const output='\ufeff'+results.map(row=>row.join(',')).join('\n')+'\n';
const file=import.meta.dir+'/clearance.csv';
if(process.argv.includes('--write'))writeFileSync(file,output);
else assert.equal(readFileSync(file,'utf8'),output,'淨距表變動，請先比對地點與通行處');
console.log('溪溝',gullies.length,'道路',roads.length,'故事',stories.length,'城鎮',towns.length,'小站',stops.length,'實牆門口',gates.length,
  '見聞及痕跡',signs.length,'自然觀察',sites.length,'古物',relics.length,'路障及渡頭',blockades.length);
console.table(Object.fromEntries([...limits].map(([k,v])=>[k,Number(v.toFixed(4))])));
