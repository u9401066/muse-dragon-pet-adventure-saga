import type { Zone } from '../../../src/content/schema.ts';
import { SCALE, sample, type Realm } from '../../../src/engine/realm.ts';
import { habitatElevation, annualRain, sedimentAt } from '../../../src/engine/landform/ecology.ts';
import { waterAt } from '../../../src/engine/creeks.ts';
import { standWeights } from '../../map/road051/mix.ts';
import { forestBelt, standAt } from '../turns/stand.ts';

/** 取法血藤的三出複葉、菊花木的馬鞍葉，以及枝椏上的巢狀蕨叢。是外形，不據此指認物種。 */
export type Climber = 'trifoliate' | 'saddle' | 'creeper';
export interface Companions { vine: Climber | null; fern: boolean; seed: number; shade: number }
const rise = (a:number,b:number,v:number) => {
  const t = Math.max(0, Math.min(1, (v-a)/(b-a)));
  return t*t*(3-2*t);
};
const broad = new Set(['banyan','camphor','rain-tree']);
const supports = new Set([...broad,'fern-tree','cypress','red-cypress','taiwania']);

/** 畫樹與巡查都用原始圖腳，單位是世界像素。只看長年氣候，不讓季節換圖搬動藤根。
 * 機率是遊戲美術取樣值，並非臺灣植群普查。林帶與林隙使用原本連續的兩個斑塊尺度。 */
export function companionsAt(r:Realm, key:string, x:number, y:number): Companions | undefined {
  if (!supports.has(key)) return;
  const u=x/SCALE, v=y/SCALE, z=habitatElevation(u,v);
  if (z>=2160 || !r.dryGround(u,v) || waterAt(r)(u,v) || sedimentAt(r,u,v,z)) return;
  const w=standWeights(r,u,v);
  const valley=w.stream+w.ravine;
  const woodland=w.grove+w.cloud;
  const cover=woodland+valley+.16*w.meadow;
  if (cover<=0) return;
  const depth=standAt(x,y), belt=forestBelt(x,y);
  const shade=.55*belt+.45*depth;
  // 山谷保水，近海受鹽風。溪流邊界沿同一份河岸權重過渡。
  const humidity=rise(860,1550,annualRain(u,v));
  const damp=humidity+(1-humidity)*valley*.85;
  const habitat=cover*damp*(1-w.shore);
  return choose(key,z,Math.round(x),Math.round(y),habitat,shade,w.cloud);
}

/** 鎮內只在相連的樹籬、林地或有樹的石坡上附生。用聚落固定位址的氣候，走不同城門不換植物。 */
export function townCompanions(map:Zone, at:readonly [number,number], key:string, c:number, row:number, seed:number) {
  if(!supports.has(key) || map.ground==='snow')return;
  let company=0,nearWater=false;
  for(let y=row-1;y<=row+1;y++)for(let x=c-1;x<=c+1;x++){
    if(x===c&&y===row)continue;
    const mark=map.rows[y]?.[x];
    if(mark==='T')company++;
    if(mark==='~')nearWater=true;
  }
  if(!company || nearWater&&map.water==='sea')return;
  const rain=annualRain(...at), z=habitatElevation(...at);
  const shade=rise(0,8,company);
  const moisture=rise(900,1450,rain);
  const wet=nearWater ? .65+.35*moisture : moisture;
  const habitat=wet*(map.water==='sea' ? .42 : 1)*(.35+.65*shade);
  return choose(key,z,seed,751,habitat,shade,rise(750,1300,z)*moisture);
}

function choose(key:string,z:number,a:number,b:number,habitat:number,shade:number,cloud:number):Companions|undefined {
  // 林緣有光也需要連續支持木。深林、孤樹與高寒區的木質藤本漸少。
  const fringe=rise(.06,.46,shade)*(1-.66*rise(.57,.95,shade));
  const chance=broad.has(key) ? habitat*(.12+.58*fringe)*(1-rise(730,1490,z)) : 0;
  let vine:Climber|null=null;
  if (sample(a,b,9431)<chance) {
    // 樹皮上的貼生小葉偏向有遮蔭的林內，林窗多攀至上層的大葉。
    if (sample(a,b,9447)<.38*shade) vine='creeper';
    else vine=sample(a,b,9443)<.24+.52*shade ? 'trifoliate' : 'saddle';
  }
  const fork=key==='camphor'||key==='fern-tree'||key==='banyan' ? 1 : key==='rain-tree' ? .56 : .8;
  const fern=sample(a,b,9461)<habitat*fork*rise(.14,.82,shade)*(.35+.38*cloud)*(1-rise(1450,2160,z));
  if (!fern&&!vine) return;
  return { vine, fern, seed:Math.floor(sample(a,b,9473)*4294967296), shade };
}
