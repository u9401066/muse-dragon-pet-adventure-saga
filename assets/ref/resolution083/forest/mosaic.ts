/** bun assets/ref/resolution083/forest/mosaic.ts > /tmp/forest.tsv
 * 退霧後按原始樹根計數，含換過四季也會留在原位的藤、附生蕨。只列近景合成候選，
 * 休眠中的城鎮、遠景、備援母圖和鏡頭外未繪製的樹不代表當下已上傳貼圖。
 */
import { zones } from '../../../../src/ui/content.ts';
import { stopOf } from '../../../../src/ui/flow.ts';
import { TILE } from '../../../../src/ui/world/land.ts';
import { SCALE } from '../../../../src/engine/realm.ts';
import { habitats, habitatAt } from '../../../../src/engine/landform/ecology.ts';
import { sun } from '../../../map/daylight/sun.ts';
import { cleared } from '../../../map/streets/index.ts';
import { townSeed, townSpecies } from '../../../map/horizon/grove.ts';
import { outcrop } from '../../../map/horizon/terrain.ts';
import { crowns, species } from '../../../maps/grounding/community.ts';
import { companionsAt, townCompanions, type Companions } from '../../../maps/grounding/companions.ts';
import { trunkFor } from '../../../maps/grounding/climbers.ts';
import { inspect } from '../wild/survey.ts';

function row(group:string,name:string){
  const kinds=new Set<string>();
  let hosts=0, tri=0, saddle=0, creep=0, fern=0, both=0, decorated=0;
  return {
    add(kind:string,plan: Companions|undefined){
      kinds.add(kind);hosts++;
      if(!plan)return;
      decorated++;
      if(plan.vine==='trifoliate')tri++;
      if(plan.vine==='saddle')saddle++;
      if(plan.vine==='creeper')creep++;
      if(plan.fern)fern++;
      if(plan.vine&&plan.fern)both++;
    },
    print(){
      if(decorated!==tri+saddle+creep+fern-both)throw Error('重複計入伴生植物 '+name);
      console.log([group,name,hosts,kinds.size,tri,saddle,creep,fern,both,decorated,
        [...kinds].sort().map(k=>crowns[k]!.name).join('、')||'—'].join('\t'));
    },
  };
}
console.log('範圍\t環境\t樹位\t樹種數\t三出複葉\t馬鞍葉\t貼生小葉\t附生蕨\t同時有藤與蕨\t有伴生的樹位\t樹種');
const townTotal=row('城鎮','合計');
for(const zone of zones){
  const area=row('城鎮',zone.name), map=cleared(zone), at=stopOf(zone).at;
  for(const [r,line] of map.rows.entries())for(let c=0;c<line.length;c++){
    if(line[c]!=='T'&&line[c]!=='#') continue;
    const shape=outcrop(map,c,r);
    if(!shape)continue;
    const kind=townSpecies(shape.id);
    if(!kind)continue;
    const plan=trunkFor(shape.id) ? townCompanions(map,at,kind,c,r,townSeed(map.id,'street',c,r)) : undefined;
    area.add(kind,plan); townTotal.add(kind,plan);
  }
  area.print();
}
townTotal.print();
const {world,plan,fixtures}=inspect(), [cols,rows]=world.k.size;
const biome=new Map(Object.values(habitats).map(h=>[h.id,row('野外',h.name)]));
const wildTotal=row('野外','合計');
sun.term='first';
plan.resetPlants();
for(let j=0;j<Math.ceil(rows*SCALE/TILE);j++)for(let i=0;i<Math.ceil(cols*SCALE/TILE);i++){
  for(const g of plan.sow(i+'/'+j,fixtures)){
    const kind=species(g.key);
    if(!crowns[kind])continue;
    const at=habitatAt(world,g.x/SCALE,g.y/SCALE);
    const mix=companionsAt(world,kind,g.x,g.y);
    biome.get(at.id)!.add(kind,mix);
    wildTotal.add(kind,mix);
  }
}
for(const area of biome.values())area.print();
wildTotal.print();
