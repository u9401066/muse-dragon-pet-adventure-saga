import type { Term } from '../../../assets/map/daylight/calendar.ts';
import { habitatAt, habitatElevation, type Habitat } from '../../engine/landform/ecology.ts';
import type { Realm } from '../../engine/realm.ts';

// 只取 LAND_ART 裡已解碼的立牌。重複的樹種代表權重，空地以密度控制。
function stand(dense:number, lush:number, trees:string[], low:string[], wildlife:string[] = []) {
  return {dense,lush,trees,low,wildlife};
}
const rock = ['rock-a','rock-b'];
export const vegetation = {
  sea: stand(0,0,[],[]),
  shore: stand(.19,.43,['basalt','crag'],['reed','lily',...rock]),
  stream: stand(.39,1,['rain-tree'],['reed','fern','lily','reed','rock-a'],['night-heron']),
  ravine: stand(.34,.6,['cypress','crag'],['fern','reed',...rock]),
  marsh: stand(.09,1,['rain-tree'],['reed','reed','reed','lily','fern'],['night-heron']),
  silt: stand(0,.35,[],['reed','reed',...rock]),
  mudflat: stand(0,.12,[],['reed','rock-b']),
  badland: stand(.21,.08,['crag','rock-b'],rock),
  dune: stand(0,.28,[],['reed','reed','rock-a']),
  scrub: stand(.62,.47,['juniper','juniper','crag'],rock),
  alpine: stand(.21,.18,['rock-a','rock-b','crag'],rock),
  frost: stand(.30,0,['snow-rock','snow-rock','crag'],rock),
  fir: stand(.57,.35,['fir','fir','fir','crag'],[...rock,'reed']),
  cloud: stand(.85,.95,['camphor','cypress','fern-tree'],['tea','fern','fern','rock-a']),
  pasture: stand(.18,.87,['cypress','basalt','crag'],['reed','lily','reed','reed','rock-a'],['prop-sheep-gray']),
  dry: stand(.22,.32,['cypress','crag','crag'],['reed',...rock]),
  grove: stand(.91,1,['camphor','fern-tree','fern-tree','rain-tree'],['fern','fern','tea','rock-a'],['night-heron','leopard-cat']),
  meadow: stand(.39,.76,['camphor','rain-tree','camphor'],['reed','lily','reed','rock-b'],['leopard-cat']),
} satisfies Record<Habitat['id'],ReturnType<typeof stand>>;

export function vegetationAt(r:Realm, x:number, y:number) {
  return vegetation[habitatAt(r,x,y).id];
}

// 林線按山稜遮蔽與水分決定。積雪另依季節和坡向漸變，夏天允許高山裸岩露出。
export const lowestSnow = 800;
export function snowCover(x:number,y:number,z:number,term:Term='first',lying=0){
  const story=Math.max(0,Math.min(1,lying));
  if(story===1 || z<(term==='winter'?lowestSnow:2950))return story;
  const north=habitatElevation(x,y+3)-habitatElevation(x,y-3);
  const lower={winter:1000,second:3150,summer:4500,first:3750}[term];
  const start=lower-Math.max(-200,Math.min(200,north*.6));
  const t=Math.max(0,Math.min(1,(z-start)/(term==='winter'?480:850)));
  return Math.max(story,t*t*(3-2*t));
}

export function groundCover(r:Realm, x:number, y:number,term?:Term,lying=0) {
  const mix = r.biomes(x,y);
  const z = habitatElevation(x,y);
  const snow = snowCover(x,y,z,term,lying);
  if (snow < mix[0]!) mix[5]! += mix[0]! - snow;
  else if (snow > mix[0]!) {
    const scale = (1-snow)/(1-mix[0]!);
    for (let k=1; k<mix.length; k++) mix[k]! *= scale;
  }
  mix[0] = snow;
  return mix;
}

// 林帶邊界隨固定的地點亂數錯開，過坡時兩種樹會混生。
// 只在配置地磚時選一次。水岸、草場和背風乾坡都保留原有的低密度。
export function canopy(stand:ReturnType<typeof vegetationAt>, z:number, roll:number, mix:number, snow=0) {
  const base=stand.trees[Math.floor(roll*stand.trees.length)]!;
  const level=z+(mix-.5)*340;
  if(stand===vegetation.grove || stand===vegetation.meadow) {
    if(level<620 && roll<.29)return 'banyan';
    if(level>935 && stand===vegetation.grove && roll<.45)return 'cypress';
    return base;
  }
  if(stand===vegetation.cloud) {
    if(level<970 && roll<.45)return 'camphor';
    if(level>=2190 && roll<.78)return 'fir';
    if(level>=1380 && roll<.37)return 'red-cypress';
    // 〈哪條路比較近〉的高度題以一千五百公尺為界。混生亂數不能把撞月樹帶下山。
    if(z>=1500)return base==='cypress'?'cypress':'taiwania';
  }
  if(stand===vegetation.frost || stand===vegetation.alpine)
    return snow>mix?'snow-rock':base==='snow-rock'?'crag':base;
  if(stand===vegetation.scrub) {
    if(level<3200 && roll<.14)return snow>mix?'fir-snow':'fir';
    return base;
  }
  if(stand===vegetation.fir) {
    if(level>=2980 && roll<.3)return 'juniper';
    if(base==='fir' && snow>mix)return 'fir-snow';
  }
  return base;
}

export function crownHeight(key:string, z:number, h:number) {
  if(key==='juniper')return h*.32;
  if(key==='banyan')return h*.83;
  return key==='fir'||key==='fir-snow'?h*(1-.42*Math.min(1,Math.max(0,(z-2350)/560))):h;
}
