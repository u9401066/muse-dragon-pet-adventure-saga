import wetSand from '../../assets/nature074/plates/tide-sand.webp';
import { fieldIds, fieldTalks, type FieldTopic } from '../content/field-talks.ts';
import { habitatAt } from '../engine/landform/ecology.ts';
import { saddle } from '../engine/landform/south.ts';
import { cleftEnds, northLookout, school, schoolGate } from '../engine/landform/school.ts';
import { paceOf, type Pt, type Realm } from '../engine/realm.ts';
import { apart } from '../engine/company.ts';
import { has } from '../engine/quest.ts';
import type { Overheard } from '../content/overheard.ts';
import type { Said } from '../engine/overheard.ts';
import type { SaveData } from '../save/types.ts';
import { pictures } from './nature/pictures.ts';
import north from '../../assets/map/roads074/posts/north-watch.webp';
import south from '../../assets/map/roads074/posts/south-watch.webp';
import arena from '../../assets/maps/depth/knights.webp';
import high from '../../assets/battle/cloud-pasture.webp';
import bare from '../../assets/battle/thunder-cliff.webp';
import gap from '../../assets/map/relief080/saddle.webp';
import tree from '../../assets/map/relief080/frost.webp';
import dipper from '../../assets/map/fauna083/dipper.webp';
import { visibleWildlife } from './world/link.ts';
import salt from '../../assets/map/wheel055/salt1.webp';
import cleft from '../../assets/map/roads074/posts/cleft-sign.webp';

export const fieldArt: Record<FieldTopic, string> = {
  marsh:pictures['spike-rush']!, mudflat:pictures.fiddler!, silt:wetSand,
  badland:bare, dune:pictures['screw-pine']!, scrub:tree, alpine:high,
  north, south, school:arena, pass:gap, frost:tree, stream:pictures['blue-magpie']!, shore:salt, pasture:high, dry:bare, cleft,
  reeds:pictures['farmland-frog']!, shoal:pictures.milkfish!,
  sea:pictures['humpback-dolphin']!, grove:pictures['tree-fern']!, cloud:pictures.mikado!,
  ravine:dipper, fir:pictures.fir!, meadow:pictures['leopard-cat']!,
};
type Progress = Pick<SaveData['progress'], 'talks'|'flags'|'story'>;
function words(key:FieldTopic): Said {
  const [spot,first,second,note]=fieldTalks[key];
  return {id:'wild/'+key+'/0',zone:'kingdom',spot,version:'',note,
    lines:[{who:'dragon',text:first},{who:'sylvie',text:second}]};
}
export function heardInField(p: Progress): Said[] {
  return Array.from(fieldIds, ([id,key])=>p.talks[id]==='' ? [words(key)] : []).flat();
}

// 優先說腳邊可辨認的地標。沒有地標才用植被查詢，與沿路散布共用低解析高程格網。
const sites: readonly [FieldTopic,Pt,number][] = [
  ['north',northLookout,4], ['south',schoolGate,4], ['school',school,6], ['pass',saddle,6], ['cleft',cleftEnds[0],6],
];
export function nextInField(file:Overheard,r:Realm,p:Progress,at:Pt, wildlife:Iterable<string>=visibleWildlife.values()):Said|null {
  const [x,y]=at;
  if(apart(p) || has(p,file.hush.from)&&!has(p,file.hush.until) || r.fade(x,y)>0 || !paceOf(r.ground(x,y)))return null;
  const site=sites.find(([,pos,d])=>Math.hypot(x-pos[0],y-pos[1])<=d && !r.fade(...pos));
  // 動物入鏡、醒著，而且沒被遠景霧遮住，才能說「看見了」。保留舊手札的代號。
  let key=site?.[0];
  if(!key) {
    const ground=habitatAt(r,x,y).id;
    const seen=Array.from(wildlife);
    // 兩尾魚和白背豚都必須在眼前，不能只由地名猜。
    if(seen.includes('humpback-dolphin') && seen.filter(k=>k==='milkfish').length>=2) key='shoal';
    for(const animal of seen) {
      if(key)break;
      if(animal==='farmland-frog')key='reeds';
      if(animal==='humpback-dolphin')key='sea';
      if(animal==='leopard-cat') key='meadow';
      if(animal==='dipper') key='ravine';
      if(animal==='mikado') key='cloud';
      if(animal==='magpie' && ground==='grove') key='stream';
      if(key) break;
    }
    if(!key) {
      if(ground==='sea'||ground==='meadow'||ground==='stream'||ground==='ravine'||ground==='cloud') return null;
      key=ground;
    }
  }
  return 'wild/'+key+'/0' in p.talks ? null : words(key);
}
