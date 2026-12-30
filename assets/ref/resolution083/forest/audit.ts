/** 只供開發者。每條陸路按行走距離連續取景，用遊戲的勘地、樹種、樹形與退讓規則。 */
import { writeFileSync } from 'node:fs';
import { inspect } from '../wild/survey.ts';
import { SCALE as S, type Pt } from '../../../../src/engine/realm.ts';
import { habitats, habitatAt, habitatElevation } from '../../../../src/engine/landform/ecology.ts';
import { TILE, type Growth } from '../../../../src/ui/world/land.ts';
import { animalArt } from '../../../../src/ui/world/fauna.ts';
import { covered, vegetation, winterCrown } from '../../../../src/ui/world/vegetation.ts';
import {shapes} from '../../../maps/grounding/variants.ts';
import { beds, highForms, bedding, hillside, crowns, fitForm, formsFor, alternative, habitatBed, species } from '../../../maps/grounding/community.ts';
import { sun } from '../../../map/daylight/sun.ts';
import { habitatMix } from '../../../map/road051/mix.ts';
import { district, localArt } from '../../../../src/ui/world/district.ts';
import { inCreek } from '../../../../src/engine/landform/streams.ts';
import { lowPlant } from '../../../maps/turns/roadside.ts';

const {world:r,plan,fixtures}=inspect();
const season=process.argv[2]??'first';
if(season!=='first'&&season!=='summer'&&season!=='winter'&&season!=='second')throw Error('請指定季節');
sun.term=season;
const unique=(s:string[])=>[...new Set(s)].sort().join('、')||'—';
// --mix 只印出當季同框組合，避免改寫入冊的四季樣本。
const report=process.argv.includes('--mix');
const write=(file:string,rows:unknown[][])=>!report&&writeFileSync(import.meta.dir+'/'+file+'.tsv',rows.map(row=>row.join('\t')).join('\n')+'\n');
const atlas=Object.values(habitats).map(({id,name,plants,animals})=>{
  const v=vegetation[id],bed=habitatBed[id];
  return [id,name,unique([...plants]),unique(v.trees),unique(v.low),unique([...animals]),unique(v.wildlife),bed===null?'留白':beds[bed],v.dense,v.lush];
});
write('habitats',[['棲地','名稱','手札植物','基礎樹岩池','低草石池','手札動物','基礎動物池','林下優先','樹岩密度','低草石密度'],...atlas]);
write('trees',[['樹種','鍵','樹形組合','第二樹形','季節原畫','其他季節圖','使用限制','主輪廓'],...Object.entries(crowns).map(([key,c])=>{
  const list=shapes[key]!;
  return [c.name,key,list.length,list[1]!.green??list[1]!.art,list[0]!.winter??'—',unique(list.flatMap(t=>[t.green,t.winter].filter((k):k is string=>!!k))),c.high?'山區分包':'依棲地與雪量',new Set(list.map(t=>t.family)).size];
})]);
function* points(line:readonly Pt[]){
  let gap=0;
  for(let i=1;i<line.length;i++){
    const [u,v]=line[i-1]!,[a,b]=line[i]!,d=Math.hypot(a-u,b-v);
    if(!d)continue;
    while(gap<d){yield [u+(a-u)*gap/d,v+(b-v)*gap/d] as Pt;gap+=7;}
    gap-=d;
  }
  if(line.length) yield line[line.length-1]!;
}
const cache=new Map<string,ReturnType<typeof plot>>(), packs=new Map<number,Set<string>>();
function plot(i:number,j:number){
  const layout=plan.sow(i+'/'+j,fixtures),forms=formsFor(layout,sun.term,TILE);
  return layout.map(g=>({g,choice:forms.get(g)}));
}
type Plant={g:Growth; shape:string; family:number; bed:string};
const byTree=new Map(Object.keys(crowns).map(key=>[key,{
  road:0,wild:0,groups:[] as number[],pairs:0,similar:0,same:0,twins:0,slopes:new Set<string>(),under:new Set<string>()
}]));
function screen(u:number,v:number,road=false){
  const x=u*S,y=v*S,{zoom}=plan.camera(x,y,390,844);
  const dx=195/zoom,dy=422/zoom;
  const area=district(u,v);
  let pack=packs.get(area);
  if(!pack)packs.set(area,pack=new Set(localArt(r,u,v)));
  const seen:Plant[]=[],low:string[]=[],animals:string[]=[];
  for(let i=Math.floor((x-dx)/TILE);i<=Math.floor((x+dx)/TILE);i++)for(let j=Math.floor((y-dy)/TILE);j<=Math.floor((y+dy)/TILE);j++){
    const key=i+'/'+j;
    let tile=cache.get(key);
    if(!tile)cache.set(key,tile=plot(i,j));
    for(const {g,choice} of tile){
      if(Math.abs(x-g.x)>dx||Math.abs(y-g.y)>dy)continue;
      const tree=crowns[species(g.key)];
      if(!tree){
        if(lowPlant(g.key)||g.key==='lily')low.push(g.key);
        if(animalArt[g.key])animals.push(g.key);
        continue;
      }
      const winter=winterCrown(g.key,g.x,g.y);
      const wish=choice?alternative(g.key,sun.term,winter,choice.slot):undefined;
      const alt=wish&&(!highForms.has(wish)||pack.has(wish))?wish:undefined;
      const shape=alt??winter??g.key;
      const {w,h}=fitForm(g,plan.art[shape]!,shape),px=g.x;
      const family=shapes[species(g.key)]![alt&&choice?choice.slot:0]!.family;
      const habitat=covered(g.x/S,g.y/S)?'snow':habitatAt(r,g.x/S,g.y/S).id;
      const b=bedding(r,g.key,habitat,px,g.y,w,h,choice?.col);
      if(b){
        const radius=b.span*.61/S;
        if(r.verge(px/S,g.y/S,2)<radius||!r.dryLand(px/S,g.y/S,radius)||inCreek(px/S,g.y/S,radius))throw Error('林下景物越界 '+px+','+g.y);
      }
      seen.push({g,shape,family,bed:b?beds[b.row]+(b.col+1):''});
    }
  }
  const counts=new Map<string,number>();
  for(const a of seen){
    const key=species(a.g.key), stat=byTree.get(key)!;
    counts.set(key,(counts.get(key)??0)+1);
    const slope=hillside(r,a.g.x/S,a.g.y/S);
    stat.slopes.add(slope.steep<.2?'緩地':slope.exposure>.15?'向陽坡':slope.exposure<-.15?'背陽坡':'側坡');
    if(a.bed)stat.under.add(a.bed);
  }
  for(const [key,count] of counts){
    const stat=byTree.get(key)!;
    stat[road?'road':'wild']++;
    stat.groups.push(count);
  }
  let same=0,identical=0,twins=0,similar=0;
  for(let i=0;i<seen.length;i++)for(let j=i+1;j<seen.length;j++){
    const a=seen[i]!,b=seen[j]!;
    if(species(a.g.key)!==species(b.g.key)||Math.hypot(a.g.x-b.g.x,a.g.y-b.g.y)>245)continue;
    same++;
    const stat=byTree.get(species(a.g.key))!;
    stat.pairs++;
    if(a.family===b.family){similar++;stat.similar++;}
    if(a.shape===b.shape){
      identical++;stat.same++;
      if(a.bed===b.bed){twins++;stat.twins++;}
    }
  }
  return {seen,low,animals,same,identical,twins,similar};
}
// 陸路不穿過每種棲地。另取離道路遠近不一的地點，帳上保留沒有植被的海域、裸岩及沙丘。
const wild=new Map(Object.values(habitats).map(h=>[h.id,[] as Pt[]] as const));
for(const step of [13,5,2]){
  const todo=new Set([...wild].filter(([,q])=>q.length<4).map(([id])=>id));
  if(!todo.size)break;
  for(let y=45;y<r.k.size[1]&&todo.size;y+=step)for(let x=45;x<r.k.size[0]&&todo.size;x+=step){
    const id=habitatAt(r,x,y).id;
    if(!todo.has(id))continue;
    const picks=wild.get(id)!;
    if(picks.some(([i,j])=>Math.hypot(i-x,j-y)<14))continue;
    picks.push([x,y]);
    if(picks.length>=4)todo.delete(id);
  }
}
const wildRows:unknown[][]=[['棲地','位置','海拔','地表混合','樹圖','林下','低草石','目擊動物']];
for(const [id,picks]of wild){
  if(!picks.length)throw Error('找不到棲地 '+id);
  for(const [u,v]of picks){
    const p=screen(u,v);
    const mix=habitatMix(r,u,v,season);
    const terrain=Object.entries(mix.weights).filter(([,w])=>w>.1).map(([k,w])=>k+Math.round(100*w)).join('、');
    wildRows.push([habitats[id].name,u+','+v,Math.round(mix.elevation),terrain,unique(p.seen.map(a=>a.shape)),
      unique(p.seen.map(a=>a.bed).filter(Boolean)),unique(p.low),unique(p.animals)]);
  }
}
write('biomes-'+season,wildRows);
const rows:unknown[][]=[['路段','格座標','棲地','海拔','樹','原畫樹形','林下叢','低草石','近鄰同種','近鄰同樹形','近鄰同樹形同林下','優先複看','樹圖','林下','草石','動物','同冠近鄰']];
let same=0,identical=0,twins=0,similar=0,trees=0,planted=0,review=0;
const forest=new Set<string>();
const layers=new Map<string,number[]>();
function record(habitat:string,trees:Plant[],low:string[]){
  const canopy=new Set(trees.map(p=>species(p.g.key))).size;
  const herb=new Set(low.filter(k=>k==='tea'||k==='fern'||k==='reed'||k==='lily')).size;
  for(const label of [habitat,'合計']){
    const stats=layers.get(label)??[0,0,0,0,0];
    const values=[true,canopy>=2,herb>=2,canopy>=2&&herb>=2,herb===0];
    layers.set(label,stats.map((n,i)=>n+Number(values[i])));
  }
}
for(const [kind,lines] of [['大道',r.roads.lines],['小徑',r.trails.lines]] as const){
  for(const [id,line] of lines.entries())for(const [u,v] of points(line)){
    if(!r.isLand(u,v))continue;
    const at=habitatAt(r,u,v);
    const p=screen(u,v,true),t=p.seen.length,b=p.seen.filter(a=>a.bed).length;
    if(report)record(at.name,p.seen,p.low);
    const shapes=p.seen.map(s=>s.shape),litter=p.seen.map(s=>s.bed).filter(Boolean);
    const flags=[];
    if(t>=4&&new Set(shapes).size===1)flags.push('單一樹形');
    if(p.twins>=2)flags.push('近鄰重複');
    if(t>=3&&b<t*.5&&habitatBed[at.id]!==null&&!covered(u,v))flags.push('林下偏空');
    if(!t&&!p.low.length&&habitatMix(r,u,v,season).weights.森林>.65&&!covered(u,v))flags.push('林帶空窗');
    if(flags.length)review++;
    p.seen.forEach(a=>forest.add(a.shape));
    trees+=t;planted+=b;same+=p.same;similar+=p.similar;identical+=p.identical;twins+=p.twins;
    rows.push([kind+(id+1),u.toFixed(2)+','+v.toFixed(2),at.name,Math.round(habitatElevation(u,v)),t,new Set(shapes).size,b,p.low.length,p.same,p.identical,p.twins,flags.join('、'),unique(shapes),unique(litter),unique(p.low),unique(p.animals),p.similar]);
  }
}
write('views-'+season,rows);
write('usage-'+season,[['樹種','鍵','陸路視窗','補樣視窗','同框九成值','同框最高','同種近鄰','同形近鄰','同景近鄰','坡向','林下圖','陸路總視窗','同冠近鄰'],
 ...[...byTree].map(([key,s])=>{
   s.groups.sort((a,b)=>a-b);
   return [crowns[key]!.name,key,s.road,s.wild,s.groups[Math.ceil(s.groups.length*.9)-1]??0,
     s.groups.at(-1)??0,s.pairs,s.same,s.twins,unique([...s.slopes]),unique([...s.under]),rows.length-1,s.similar];
 })]);
if(report){
  console.log('棲地\t視野\t兩類以上主樹\t兩類以上低矮植物\t兩層各兩類以上\t無獨立低矮植物');
  const print=(name:string)=>console.log([name,...layers.get(name)!].join('\t'));
  for(const h of Object.values(habitats))if(layers.has(h.name))print(h.name);
  print('合計');
}else console.log({season,windows:rows.length-1,offRoad:wildRows.length-1,tiles:cache.size,trees,planted,same,identical,twins,similar,review,forest:[...forest]});
