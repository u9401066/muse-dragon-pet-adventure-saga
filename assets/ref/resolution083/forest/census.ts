/**
 * bun assets/ref/resolution083/forest/census.ts --all /tmp/census-all.json --write
 * bun assets/ref/resolution083/forest/census.ts first --art=/tmp/census-art.json
 * bun assets/ref/resolution083/forest/census.ts --mist --write
 * --all 重算四季，指定 first、winter、second、summer 時只查那一季。
 * 退霧最後一步逐磚查，包含海岸與離島。其他步數重查兩邊霧區和外圍緩衝。
 * 表內四季各列最後一步的株數，union 另併入退霧途中才有的樹位。清單只供開發。
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {inspect} from '../wild/survey.ts';
import {MIST,SCALE} from '../../../../src/engine/realm.ts';
import {TILE} from '../../../../src/ui/world/land.ts';
import {Survey,wayside} from '../../../../src/ui/world/survey.ts';
import {travelMarks,roadTraces} from '../../../../src/ui/realm.ts';
import {bodyOf} from '../../../../src/ui/world/props.ts';
import {sun} from '../../../map/daylight/sun.ts';
import {winterCrown} from '../../../../src/ui/world/vegetation.ts';
import {banyanAt} from '../../../../src/ui/world/banyan.ts';
import {crowns,formKey,formsFor,localForms,species} from '../../../maps/grounding/community.ts';
import {treeSeed} from '../../../maps/grounding/nursery.ts';
import {identity} from './pilot/tree.ts';

const seasons=['first','winter','second','summer'] as const;
const arg=process.argv[2]??'--all';
const selected=seasons.filter(term=>arg==='--all'||term===arg||(arg==='--mist'&&term==='first'));
if(!selected.length)throw Error('請指定季節或 --all');
const base=inspect(),{world}=base;
const last=world.faded;
const [width,height]=world.k.size,cols=Math.ceil(width*SCALE/TILE),rows=Math.ceil(height*SCALE/TILE);
const fresh=()=>new Map(Object.keys(crowns).map(key=>[key,new Set<number>()]));
const samples=new Map(selected.map(t=>[t,fresh()])),union=fresh();
const positions=new Map<number,[number,number,string]>();
const others=new Set<string>();
const artFile=process.argv.find(s=>s.startsWith('--art='))?.slice(6);
const art=new Map<number,string|number>();
const changed=new Set<number>();
const start=performance.now();
const elapsed=()=>Math.round((performance.now()-start)/1000);

// 跟正式勘地一樣，重建退霧當下的城鎮、路旁標記和樹木淨空區。
function field(step:number) {
  world.retreat(step);
  if(step===last)return base;
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'document');
  if(!descriptor)Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({})}});
  try {
    const plan=new Survey(world,step,base.plan.art,0);
    const marks=travelMarks(world,roadTraces,bodyOf);
    return {plan,fixtures:[...plan.fixtures,...wayside(marks)]};
  } finally {
    if(!descriptor)Reflect.deleteProperty(globalThis,'document');
  }
}

// 霧會往東退。各磚取距離霧心最近的點查濃度，向外再多查 24 格的屋後與相鄰地磚。
function affected(step:number) {
  world.retreat(step);
  const [x,y]=world.k.finale.at,cx=x!+MIST[step]![1],cy=y!;
  const edge=(p:number,i:number)=>Math.max(i*TILE/SCALE-24,Math.min(p,(i+1)*TILE/SCALE+24));
  const tiles=new Set<string>();
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    if(world.fade(edge(cx,i),edge(cy,j))>0)tiles.add(i+'/'+j);
  }
  return tiles;
}
const finalMist=affected(last);
// 只比較霧區裡的自然配樹。不可讀取已經套用固定表的結果，否則重跑就找不到差異。
if(arg==='--mist'){
  const first=new Map<number,{kind:string;slot:number}>(),changes=new Set<number>();
  const live=new Map<number,number>();
  const stages=[last,...MIST.map((_,i)=>i).filter(i=>i!==last)];
  const combined=new Set(stages.flatMap(i=>[...affected(i)]));
  sun.term='first';
  for(const step of stages){
    const keys=step===last?combined:new Set([...finalMist,...affected(step)]);
    const {plan,fixtures}=field(step);
    plan.resetPlants();
    for(const loc of keys){
      const tile=plan.sow(loc,fixtures);
      // 只在查驗階段查實際選圖，製表始終使用尚未固定樹形的勘地結果。
      if(!process.argv.includes('--write'))for(const [tree,{slot}] of formsFor(tile,sun.term,TILE)){
        if(species(tree.key)==='banyan')continue;
        const id=identity(tree.x,tree.y),prior=live.get(id);
        if(prior!==undefined && prior!==slot)throw Error('退霧前後的樹冠不符 '+id);
        live.set(id,slot);
      }
      for(const [tree,{slot}] of localForms(tile,sun.term,TILE)){
        const kind=species(tree.key);
        if(kind==='banyan')continue;
        const id=identity(tree.x,tree.y),previous=first.get(id);
        if(!previous)first.set(id,{kind,slot});
        else if(previous.kind!==kind)throw Error('退霧改變樹種 '+id);
        else if(previous.slot!==slot)changes.add(id);
      }
    }
  }
  const rows=[...changes].sort((a,b)=>a-b).map(id=>[id,first.get(id)!.kind,first.get(id)!.slot].join('\t'));
  const table=['id\t樹種\tslot',...rows].join('\n')+'\n';
  const path=import.meta.dir+'/mist.tsv';
  if(process.argv.includes('--write'))writeFileSync(path,table);
  else if(readFileSync(path,'utf8')!==table)throw Error('退霧樹形表需重建');
  console.log('退霧影響的樹位',rows.length);
  process.exit(0);
}
const allTiles=Array.from({length:rows*cols},(_,n)=>n%cols+'/'+Math.floor(n/cols));
console.log('全圖地磚',cols,rows,allTiles.length);
for(const step of [last,...MIST.map((_,i)=>i).filter(i=>i!==last)]){
  const keys=step===last ? allTiles : [...new Set([...finalMist,...affected(step)])];
  const {plan,fixtures}=field(step);
  for(const term of selected){
    sun.term=term;
    plan.resetPlants();
    const before=positions.size;
    for(const loc of keys){
      const tile=plan.sow(loc,fixtures),forms=formsFor(tile,term,TILE);
      for(const tree of tile){
        const {key,x,y}=tree;
        if(x<0||x>=width*SCALE||y<0||y>=height*SCALE)continue;
        const kind=species(key);
        if(!forms.has(tree)){
          if(crowns[kind])throw Error('樹種沒有配到樹形 '+kind+' '+loc);
          others.add(key);
          continue;
        }
        const id=identity(x,y),previous=positions.get(id);
        if(previous && (previous[0]!==x||previous[1]!==y||previous[2]!==kind)){
          throw Error('同一個樹號落在不同位置或樹種 '+id+' '+previous[2]+' '+kind+' '+term+' '+step);
        }
        positions.set(id,[x,y,kind]);
        union.get(kind)!.add(id);
        if(step===last)samples.get(term)!.get(kind)!.add(id);
        // 同一樹位先記下最後一步退霧的秋季常態，之後只補其他霧區才出現的樹。
        if(artFile && term===selected[0]){
          const slot=forms.get(tree)!.slot;
          const image=kind==='banyan'?banyanAt(tree).index:formKey(key,term,slot,winterCrown(key,x,y,term));
          if(image===undefined)throw Error('找不到樹圖 '+kind+' '+id);
          if(!art.has(id))art.set(id,image);
          else if(art.get(id)!==image)changed.add(id);
        }
      }
    }
    console.log('退霧、季節、查磚數、新樹位、累計、秒數',step,term,keys.length,positions.size-before,positions.size,elapsed());
  }
}
world.retreat(last);
console.log('未使用樹形模組的散景',[...others].sort().join('、'));
console.log('固定巨木',base.fixtures.filter(t=>crowns[species(t.key)]).map(t=>[t.key,t.x/SCALE,t.y/SCALE]));
console.log('另有樹木圖的驛站與觀察牌',base.fixtures.map(t=>t.key).filter(k=>/^(?:st-(?:oldest-tree|banyan-market)|way-nature-(?:tree-fern|banyan|rain-tree))$/.test(k)));
// 合成圖選樣使用兩像素座標。包含不同季節、退霧進度不會同時出現的樹，也要檢查撞號。
const cells=new Map<number,number>();
for(const [id,[x,y]] of positions){
  const cell=treeSeed(x,y);
  const other=cells.get(cell);
  if(other!==undefined)throw Error('兩棵樹落在同一個兩像素格 '+other+' '+id);
  cells.set(cell,id);
}
console.log('兩像素格、不同樹位、每款兩株最少款數',cells.size,positions.size,
  [...union.values()].reduce((sum,set)=>sum+Math.ceil(set.size/2),0));
const ids=Object.fromEntries([...union].map(([key,s])=>[key,[...s].sort((a,b)=>a-b)]));
const output=process.argv.slice(3).find(s=>!s.startsWith('--'));
if(output)writeFileSync(output,JSON.stringify(ids)+'\n');
if(artFile){
  const keys=[...art].sort(([a],[b])=>a-b).map(([id,key])=>[id,positions.get(id)![2],key]);
  writeFileSync(artFile,JSON.stringify(keys)+'\n');
  console.log('樹位圖鍵、新舊霧區同一樹位換圖數',keys.length,changed.size);
}
const table=[['樹種','圖鍵',...selected,'union','每款最多兩株所需款數'],...[...union].map(([key,s])=>
  [crowns[key]!.name,key,...selected.map(t=>samples.get(t)!.get(key)!.size),s.size,Math.ceil(s.size/2)])].map(row=>row.join('\t')).join('\n')+'\n';
console.log(table);
if(arg==='--all'){
  const path=import.meta.dir+'/census.tsv';
  if(process.argv.includes('--write'))writeFileSync(path,table);
  else if(readFileSync(path,'utf8')!==table)throw Error('全圖樹位清冊需重建');
}
