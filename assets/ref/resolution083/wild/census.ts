/** 用 bun assets/ref/resolution083/wild/census.ts 逐磚檢查。
 * 四季的代號為 first、winter、second、summer，可在指令末尾指定一季。
 * 只比對實際排入的個體與合成用的種子，沒有把地面底紋算進來。 */
import { sun } from '../../../map/daylight/sun.ts';
import { crowns, species } from '../../../maps/grounding/community.ts';
import { treeSeed } from '../../../maps/grounding/nursery.ts';
import { specimen } from '../../../maps/grounding/scatter.ts';
import { animalArt } from '../../../../src/ui/world/fauna.ts';
import { TILE } from '../../../../src/ui/world/land.ts';
import { SCALE } from '../../../../src/engine/realm.ts';
import { inspect } from './survey.ts';

const term=process.argv[2]??'first';
if(term!=='first' && term!=='second' && term!=='winter' && term!=='summer') throw Error('請指定季節');
sun.term=term;
const {plan,fixtures,world}=inspect();
const [width,height]=world.k.size;
const groups=new Map<string,Set<number>>();
let trees=0,animals=0,props=0,repeated=0;
for(let i=0;i<Math.ceil(width*SCALE/TILE);i++)for(let j=0;j<Math.ceil(height*SCALE/TILE);j++){
  for(const g of plan.sow(i+'/'+j,fixtures)){
    const key=species(g.key);
    const seen=groups.get(key)??new Set<number>();
    const seed=crowns[key]?treeSeed(g.x,g.y):specimen(g.x,g.y);
    if(seen.has(seed)){
      if(++repeated<=10)console.warn('重複',key,g.x,g.y,seed);
    }
    seen.add(seed);
    groups.set(key,seen);
    if(crowns[key])trees++;
    else if(animalArt[g.key])animals++;
    else props++;
  }
}
console.log('季節',term,'樹木',trees,'動物',animals,'草石與其他物件',props,'總計',trees+animals+props,'同類種子重複',repeated);
if(repeated)process.exitCode=1;
