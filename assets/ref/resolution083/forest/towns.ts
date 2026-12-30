/** 共用場內、場外、山稜與北口的配置，按樹位去重。影子與同一張底圖的分塊不算新樹。 */
import {writeFileSync,readFileSync} from 'node:fs';
import {relative} from 'node:path';
import {files} from '../../../../src/content/maps/index.ts';
import {zoneSchema} from '../../../../src/content/schema.ts';
import {TILE} from '../../../../src/engine/map.ts';
import {SHEETS,spriteOf} from '../../../../src/ui/world/props.ts';
import {towns,townKey,sceneryKeys} from '../../../map/millstone/scenery.ts';
import {outcrop,BED,SIDE,SOUTH} from '../../../map/horizon/terrain.ts';
import {fringe} from '../../../map/verge/fringe.ts';
import {hillsOf,passes,ridgeStamps,passStamps} from '../../../map/horizon/foothills.ts';
import {townRoot,townSeed,townSpecies,type TownLayer} from '../../../map/horizon/grove.ts';
import {vistas} from '../../../map/horizon/vistas.ts';
import {cleared} from '../../../map/streets/index.ts';
import {growthProfile} from '../../../maps/grounding/growth.ts';

type Tree = [number,string,string,number,number];
const noop=()=>{};
const ink={beginPath:noop,ellipse:noop,fill:noop,fillRect:noop,moveTo:noop,quadraticCurveTo:noop,stroke:noop,
  createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasRenderingContext2D;

export function townTrees(snow:boolean){
  const seen=new Set<number>(),profiles=new Set<string>(),trees:Tree[]=[];
  const rows:(string|number)[][]=[];
  for(const raw of files){
    const zone=zoneSchema.parse(raw),id=zone.id;
    if(snow)zone.ground='snow'; else delete zone.ground;
    const keys=new Set(sceneryKeys(id));
    for(const name of towns[id]!.trees)if(!townSpecies(name))throw Error('缺少城鎮樹種 '+id+' '+name);
    const counts={street:0,edge:0,ridge:0,pass:0,clue:0};
    const add=(layer:TownLayer,name:string,c:number|undefined,r:number|undefined,foot:number,object?:string)=>{
      const kind=townSpecies(name);
      if(!kind)return;
      if(c===undefined || r===undefined)throw Error('沒有樹位 '+id+' '+name);
      if(!object && !keys.has('town-'+name))throw Error('地區未備圖 '+id+' '+name);
      const key=object??townKey('town-'+name,snow),source=SHEETS[key]?.url;
      if(!source)throw Error('缺圖 '+key);
      const n=townSeed(id,layer,c,r);
      if(seen.has(n))throw Error('樹位重複 '+id+' '+layer+' '+[c,r]);
      seen.add(n);
      const profile=kind+' '+growthProfile(kind,n).join(',');
      if(profiles.has(profile))throw Error('樹形參數重複 '+id+' '+layer+' '+[c,r]);
      profiles.add(profile);
      trees.push([n,kind,relative(process.cwd(),source),townRoot(name),foot]);
      counts[layer]++;
    };
    const map=cleared(zone);
    for(const [r,row] of map.rows.entries())for(const [c,t] of [...row].entries()){
      if(t!=='T' && t!=='#')continue;
      const shape=outcrop(map,c,r);
      if(!shape)throw Error('未配置街景，將退回舊圖 '+id+' '+[c,r]);
      add('street',shape.id,c,r,.96);
    }
    fringe(ink,zone,BED,SOUTH,noop,(name,x,y,width,foot,flip,c,r)=>add('edge',name,c,r,foot),SIDE);
    if(vistas[id]){
      const ridge=hillsOf(zone);
      let slot=0;
      if(ridge)ridgeStamps(zone,ridge,name=>add('ridge',name,slot++,0,1),noop);
      for(const centre of passes(zone)){
        let at=0;
        passStamps(zone,centre,zone.rows[0]!.length*TILE,name=>add('pass',name,centre,at++,1),noop);
      }
    }
    for(const o of zone.objects){
      const face=o.kind==='building' && towns[id]!.houses[o.id];
      const key=face?townKey('town-'+face,snow):spriteOf(o);
      add('clue',key.replace(/^town-/,'').split('~')[0]!,o.at[0],o.at[1],SHEETS[key]?.foot??.97,key);
    }
    for(const room of zone.rooms??[])for(const o of room.objects){
      if(townSpecies(spriteOf(o)))throw Error('發現尚未登錄的室內樹 '+id+' '+o.name);
    }
    rows.push([snow?'全雪':'無雪',zone.name,id,zone.rooms?.length??0,...Object.values(counts),Object.values(counts).reduce((a,b)=>a+b,0)]);
  }
  return {trees,rows};
}

if(import.meta.main){
  const normal=townTrees(false),snow=townTrees(true);
  const file=import.meta.dir+'/towns.tsv';
  const output=[['地面','地區','代號','室內間數','場內','場外','山稜','北口','地標','樹位'],...normal.rows,...snow.rows]
    .map(row=>row.join('\t')).join('\n')+'\n';
  if(process.argv.includes('--write'))writeFileSync(file,output);
  else if(readFileSync(file,'utf8')!==output)throw Error('請用 --write 更新城鎮普查');
  const dest=process.argv.find(v=>v.endsWith('.json'));
  if(dest)writeFileSync(dest,JSON.stringify(process.argv.includes("--snow")?snow.trees:normal.trees));
  console.log('城鎮樹位',normal.rows.length,'區，無雪',normal.trees.length,'全雪壓測',snow.trees.length);
}
