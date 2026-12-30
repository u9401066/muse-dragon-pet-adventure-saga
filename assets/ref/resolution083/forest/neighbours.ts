/** 到每條實際道路和小徑上，每一格看一次。只帶少數要換形的樹位進遊戲。 */
import {readFileSync,writeFileSync} from 'node:fs';
import {inspect} from '../wild/survey.ts';
import {SCALE as S,type Pt} from '../../../../src/engine/realm.ts';
import {ABOVE_DECK,deck} from '../../../../src/ui/world/link.ts';
import {TILE} from '../../../../src/ui/world/land.ts';
import {sun} from '../../../map/daylight/sun.ts';
import {crowns,localForms,species} from '../../../maps/grounding/community.ts';
import {shapes} from '../../../maps/grounding/variants.ts';
import {identity} from './pilot/tree.ts';

const {world,plan,fixtures}=inspect();
const routes=[...world.roads.lines,...world.trails.lines];
const samples=readFileSync(import.meta.dir+'/biomes-first.tsv','utf8').trim().split('\n').slice(1)
  .map(line=>line.split('\t')[1]!.split(',').map(Number) as unknown as Pt);
function* stops(line:readonly Pt[]){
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
type Site={id:number;key:string;x:number;y:number;old:number;slot:number;links:Map<Site,number>};
type Plot={tree:Site;w:number;h:number;foot:number};
const sites=new Map<number,Site>(), targets=new Set<Site>();
const seasonal=new Set<number>();
const near=1, shared=2, next=4;
function pair(a:Site,b:Site,flag:number){
  if(a===b || a.key!==b.key)return;
  const mask=(a.links.get(b)??0)|flag;
  a.links.set(b,mask);b.links.set(a,mask);
}
function trace(term:typeof sun.term) {
  sun.term=term;
  plan.resetPlants();
  const cache=new Map<string,Plot[]>();
  function plot(i:number,j:number){
    const k=i+'/'+j;
    let found=cache.get(k);
    if(found)return found;
    cache.set(k,found=[]);
    const tile=plan.sow(k,fixtures);
    for(const [g,{slot}] of localForms(tile,term,TILE)){
      const key=species(g.key);
      if(key==='banyan')continue;
      const {x,y,w,h}=g,id=identity(x,y);
      let tree=sites.get(id);
      if(!tree)sites.set(id,tree={id,x,y,key,slot,old:slot,links:new Map()});
      if(tree.x!==x||tree.y!==y||tree.key!==key)throw Error('樹位或樹種改變 '+id+' '+tree.key+' '+key);
      if(tree.old!==slot)seasonal.add(id);
      found.push({tree,w,h,foot:y-plan.relief.lift(x,y)});
    }
    return found;
  }
  function view(u:number,v:number,road:boolean) {
    const frame=plan.camera(u*S,v*S,390,844),z=frame.zoom;
    const x=u*S-(road?frame.dx:0),y=v*S-(road?Math.min(frame.dy,(422-deck.height-ABOVE_DECK)/z):0);
    const dx=195/z,dy=422/z,visible:Site[]=[];
    for(let i=Math.floor((x-dx)/TILE)-1;i<=Math.floor((x+dx)/TILE)+1;i++)
      for(let j=Math.floor((y-dy)/TILE)-1;j<=Math.floor((y+dy)/TILE)+1;j++)
        for(const {tree:t,w,h,foot} of plot(i,j)){
          if(Math.abs(t.x-x)>dx+w/2||foot<y-dy||foot-h>y+dy)continue;
          for(const q of visible)pair(t,q,shared);
          visible.push(t);targets.add(t);
        }
    return visible;
  }
  let count=0,roads=0;
  for(const line of routes){
    const seen=new Set<number>(),last=new Map<string,Site>();
    let steps=0;
    for(const [u,v] of stops(line)){
      if(!world.isLand(u,v))continue;
      count++;steps++;
      for(const t of view(u,v,true)){
        if(seen.has(t.id))continue;
        seen.add(t.id);
        const prior=last.get(t.key);
        if(prior)pair(t,prior,next);
        last.set(t.key,t);
      }
    }
    if(steps)roads++;
  }
  for(const [x,y] of samples)view(x,y,false);
  console.log(term,{roads,count,wild:samples.length,trees:targets.size});
}
for(const term of ['first','winter','second','summer'] as const)trace(term);
// 也查畫面邊緣外的鄰居，避免把撞形移到路旁。
const cells=new Map<string,Site[]>();
for(const t of sites.values()){
  const x=Math.floor(t.x/245),y=Math.floor(t.y/245);
  for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
    for(const q of cells.get(i+'/'+j)??[]){
      if((targets.has(t)||targets.has(q)) && (t.x-q.x)**2+(t.y-q.y)**2<=245**2)pair(t,q,near);
    }
  }
  const k=x+'/'+y;
  if(!cells.has(k))cells.set(k,[]);
  cells.get(k)!.push(t);
}
const order=[...targets].sort((a,b)=>b.links.size-a.links.size||a.id-b.id);
const family=(t:Site,slot:number)=>shapes[t.key]![slot]!.family;
function score(t:Site,slot:number){
  let total=slot===t.old?0:1;
  for(const [q,mask] of t.links){
    if(family(q,q.slot)!==family(t,slot))continue;
    total+=((mask&near?10000:0)+(mask&shared?50:0)+(mask&next?20:0))*(mask&near && slot===q.slot?40:slot===q.slot?3:2);
  }
  return total;
}
for(let pass=0;pass<24;pass++){
  let changes=0;
  for(const t of order){
    let best=score(t,t.slot),pick=t.slot;
    for(let i=0;i<shapes[t.key]!.length;i++){
      const cost=score(t,i);
      if(cost<best){best=cost;pick=i;}
    }
    if(pick!==t.slot){changes++;t.slot=pick;}
  }
  if(!changes)break;
}
// 單獨換一株會撞上第三株時，試著讓鄰株一起換。只收整體重複分數確實下降的結果。
for(const t of order){
  const count=shapes[t.key]!.length;
  for(const [q,mask] of t.links){
    if(!targets.has(q)||q.id>=t.id||!(mask&(near|next))||family(t,t.slot)!==family(q,q.slot))continue;
    const a=t.slot,b=q.slot;
    let best=0,left=a,right=b;
    const base=score(t,a);
    for(let i=0;i<count;i++){
      const delta=score(t,i)-base;
      t.slot=i;
      const old=score(q,b);
      for(let j=0;j<count;j++){
        const cost=delta+score(q,j)-old;
        if(cost<best){left=i;right=j;best=cost;}
      }
      t.slot=a;
    }
    t.slot=left;q.slot=right;
  }
}
const keys=Object.keys(crowns);
const changed=order.filter(t=>t.old!==t.slot||seasonal.has(t.id)).sort((a,b)=>a.id-b.id);
if(process.argv.includes('--pairs')){
  for(const t of order)for(const [q,mask] of t.links){
    if((mask&near) && t.old===q.old && Math.floor(t.x/TILE)!==Math.floor(q.x/TILE))
      console.log('跨磚',t.key,t.id,q.id,t.old,t.slot,q.slot);
    if((mask&near) && t.slot===q.slot)console.log('近鄰同圖',t.key,t.id,q.id,targets.has(q));
  }
}
const report=[['樹種','樹位','換形','近鄰對數','原同冠','現同冠','原同圖','現同圖','同框對數','原同冠','現同冠','沿路相鄰對數','原同冠','現同冠']];
for(const key of keys.slice(1)){
  const list=order.filter(t=>t.key===key);
  const row=[crowns[key]!.name,list.length,changed.filter(t=>t.key===key).length];
  for(const flag of [near,shared,next]){
    const edges=list.flatMap(t=>[...t.links].filter(([q,m])=>m&flag && (!targets.has(q)||q.id<t.id)).map(([q])=>[t,q] as const));
    row.push(edges.length);
    for(const field of ['old','slot'] as const)row.push(edges.filter(([a,b])=>family(a,a[field])===family(b,b[field])).length);
    if(flag===near)for(const field of ['old','slot'] as const)row.push(edges.filter(([a,b])=>a[field]===b[field]).length);
  }
  report.push(row.map(String));
}
const table=report.map(row=>row.join('\t')).join('\n')+'\n';
console.log(table);
// 退霧途中某株鄰樹還沒長出來，先套用最後一步的結果。路線表已挑過的樹以沿路配對為準。
const overrides=new Map(changed.map(t=>[t.id,keys.indexOf(t.key)*10+t.slot]));
for(const row of readFileSync(import.meta.dir+'/mist.tsv','utf8').trim().split('\n').slice(1)){
  const [code,kind,slot]=row.split('\t');
  const id=Number(code);
  if(!shapes[kind!]?.[Number(slot)]||!Number.isSafeInteger(id))throw Error('霧區樹形資料有誤 '+row);
  if(!overrides.has(id))overrides.set(id,keys.indexOf(kind!)*10+Number(slot));
}
const data=[...overrides].sort(([a],[b])=>a-b).map(([id,n])=>'['+id+','+n+']').join(',\n');
const source='// 由 assets/ref/resolution083/forest/neighbours.ts 產生。樹位對應樹種序號與個位數的樹形。\nexport const roadCrowns=new Map<number, number>([\n'+data+'\n]);\n';
for(const [path,content] of [['/../../../maps/grounding/road-crowns.ts',source],['/neighbours.tsv',table]] as const){
  const file=import.meta.dir+path;
  if(process.argv.includes('--write'))writeFileSync(file,content);
  else if(readFileSync(file,'utf8')!==content)throw Error('請重建沿路樹形表 '+path);
}
