import {writeFileSync} from 'node:fs';
import {inspect} from '../../wild/survey.ts';
import {SCALE as S, type Pt} from '../../../../../src/engine/realm.ts';
import {deck, ABOVE_DECK} from '../../../../../src/ui/world/link.ts';
import {TILE} from '../../../../../src/ui/world/land.ts';
import {formsFor} from '../../../../maps/grounding/community.ts';
import {shapes} from '../../../../maps/grounding/variants.ts';
import {sun} from '../../../../map/daylight/sun.ts';
import {identity,shape} from './tree.ts';
import {type Plot,assign} from './layout.ts';
import {stock,version} from './stock.ts';

function* frames(line:readonly Pt[]){
  let gap=0;
  for(let i=1;i<line.length;i++){
    const [x,y]=line[i-1]!,[a,b]=line[i]!,d=Math.hypot(a-x,b-y);
    while(gap<d){
      yield [x+(a-x)*gap/d,y+(b-y)*gap/d] as Pt;
      gap+=1;
    }
    gap-=d;
  }
  if(line.length)yield line[line.length-1]!;
}
const {world,plan,fixtures}=inspect();
const lines=[...world.roads.lines.map((line,i)=>({line,name:'大道 '+(world.roadIds[i]??i)})),
  ...world.trails.lines.map((line,i)=>({line,name:'小徑 '+(i+1)}))];
type Site=Plot&{w:number;h:number;foot:number};
const roots=new Map<number,Site>();
const views=new Map<string,{x:number;y:number;trees:number[]}>();
function trace(season:typeof sun.term){
  sun.term=season;
  plan.resetPlants();
  const cache=new Map<string,Site[]>();
  function tile(key:string){
    const layout=plan.sow(key,fixtures),forms=formsFor(layout,season,TILE);
    return layout.filter(g=>g.key==='banyan').map(g=>{
      const {x,y}=g;
      const id=identity(x,y),old=forms.get(g)!.slot;
      const other=roots.get(id);
      if(other&&(x!==other.x||y!==other.y||old!==other.old))throw Error('座標撞號或換季樹形變動 '+id);
      return {x,y,id,old,w:g.w,h:g.h,foot:y-plan.relief.lift(x,y)};
    });
  }
  let windows=0;
  const paths=lines.flatMap(({line,name})=>{
    const seen=new Map<number,Plot>();
    let steps=0;
    for(const [u,v] of frames(line)){
      if(!world.isLand(u,v))continue;
      steps++;
      // 跟隨遊戲的地標取景。連樹冠可能掃到邊界的樹位也保留，寧可多排，不讓路緣重複。
      const frame=plan.camera(u*S,v*S,390,844),zoom=frame.zoom;
      const x=u*S-frame.dx,y=v*S-Math.min(frame.dy,(422-deck.height-ABOVE_DECK)/zoom);
      const dx=195/zoom,dy=422/zoom,here:number[]=[];
      for(let i=Math.floor((x-dx)/TILE-1);i<=Math.floor((x+dx)/TILE+1);i++)
        for(let j=Math.floor((y-dy)/TILE-1);j<=Math.floor((y+dy)/TILE+1);j++){
          const k=i+'/'+j;
          let list=cache.get(k);if(!list)cache.set(k,list=tile(k));
          for(const t of list)if(Math.abs(t.x-x)<=dx+t.w/2&&t.foot>=y-dy&&t.foot-t.h<=y+dy){
            seen.set(t.id,t);roots.set(t.id,t);here.push(t.id);
          }
        }
      if(here.length){
        const key=here.slice().sort((a,b)=>a-b).join('/');
        if(!views.has(key))views.set(key,{x:u,y:v,trees:here});
      }
    }
    windows+=steps;
    return steps?[{name,steps,trees:[...seen.values()]}]:[];
  });
  console.log(season,{windows,unique:roots.size,paths:paths.length});
  return paths;
}
const paths=trace('first');
for(const season of ['winter','second','summer'] as const){
  if(JSON.stringify(trace(season))!==JSON.stringify(paths))throw Error('沿線樹位或樣式隨季節不同，請合併四季樹位重算');
}
const picks=assign(paths,stock);
const rows=paths.map(({name,steps,trees})=>{
  const selected=trees.map(t=>picks.get(t.id)!);
  const n=trees.length,repeat=(xs:number[])=>n-new Set(xs).size;
  return {name,steps,n,old:repeat(trees.map(t=>t.old)),before:repeat(trees.map(t=>shapes.banyan![t.old]!.family)),
    after:repeat(selected.map(i=>shape(stock[i]!))),duplicates:repeat(selected),selected,prior:trees.map(t=>t.old)};
});
if(rows.some(row=>row.duplicates||row.after))throw Error('同路撞形');
const totals=rows.reduce((a,row)=>[a[0]!+row.n,a[1]!+row.old,a[2]!+row.before],[0,0,0]);
console.log({roads:rows.filter(r=>r.n).length,used:new Set(picks.values()).size,totals});
console.log(rows.toSorted((a,b)=>b.n-a.n).slice(0,5).map(({name,n,old,before,after})=>[name,n,old,before,after]));
const places=[...views.values()].sort((a,b)=>b.trees.length-a.trees.length);
console.log(places.slice(0,2));
const out=import.meta.dir+'/';
writeFileSync(out+'routes.tsv',['路段\t陸地取景\t榕樹\t原圖重見\t原冠形重見\t新樹重見\t新冠形重見',
  ...rows.map(t=>[t.name,t.steps,t.n,t.old,t.before,t.duplicates,t.after].join('\t')),''].join('\n'));
const dir=process.argv[2];
if(dir)writeFileSync(dir+'/routes.json',JSON.stringify({version,places:places.slice(0,70),rows:rows.filter(r=>r.n),assignment:[...picks]}));
