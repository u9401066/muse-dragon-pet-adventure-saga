import { terrainTones } from '../../../assets/map/road051/transition.ts';
import { standWeights } from '../../../assets/map/road051/mix.ts';
import { snowTerm, type Term } from '../../engine/weather.ts';
import { habitatAt, habitatElevation, type Habitat } from '../../engine/landform/ecology.ts';
import { lowestSnow, snowCover } from '../../engine/landform/snow.ts';
import { SCALE, sample, type Realm } from '../../engine/realm.ts';
import { waterAt } from '../../engine/creeks.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { lyingOn, pinsOn, snowOn } from '../../../assets/map/daylight/weather.ts';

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

const belts = ['marsh','silt','mudflat','badland','dune','shore','stream','ravine',
  'meadow','grove','pasture','dry','cloud','fir','scrub','alpine','frost'] as const;

// 鳥獸和手札仍以原棲地為準。布景才傳入同一株固定的亂數，挑相鄰林帶的樹草，
// 疏密則取所有林帶的加權平均。潮間帶、泥灘和溪岸可以混生，水面不放陸生植株。
export function vegetationAt(r:Realm, x:number, y:number, roll?:number) {
  if (roll === undefined) return vegetation[habitatAt(r,x,y).id];
  if (!r.dryGround(x,y) || waterAt(r)(x,y)) return vegetation.sea;
  const weights = standWeights(r,x,y);
  let dense = 0, lush = 0, sum = 0;
  let choice = vegetation.sea;
  for (const key of belts) {
    const part = weights[key], stand = vegetation[key];
    dense += part * stand.dense;
    lush += part * stand.lush;
    if (sum <= roll && roll < sum + part) choice = stand;
    sum += part;
  }
  return {dense,lush,trees:choice.trees,low:choice.low,wildlife:choice.wildlife};
}

/** 百合、蕨、茶樹、樹蕨在積雪兩到五成間逐株被蓋住。芒草和石頭留在雪地上。 */
const TENDER: ReadonlySet<string> = new Set(['lily','fern','tea','fern-tree']);
// 取整到世界像素，鄰磚和重訪都用同一個深淺。坡向、天候和故事仍只問原本的雪線。
const shelter = (x:number, y:number) => sample(Math.round(x),Math.round(y),357);
export const buried = (key:string, x:number, y:number) => TENDER.has(key) &&
  snowOn(sun,x/SCALE,y/SCALE,habitatElevation(x/SCALE,y/SCALE)) >= .2 + .3*shelter(x,y);

/** 預載先照存檔季節，進場後和地面共用故事積雪與雪線。 */
function coverAt(x: number, y: number, term: Term | undefined) {
  return snowCover(x, y, habitatElevation(x, y), snowTerm(term, pinsOn(sun)), lyingOn(sun, x, y));
}
export const covered = (x: number, y: number, term = sun.term) => coverAt(x, y, term) >= .5;

/** 欒樹按季換葉，樟樹在樹蕨退去的雪線開始掛雪。座標為世界像素。 */
const forestSnow = (x:number,y:number) => .04 + .08*shelter(x,y);
// 主樹要能在這道坡上越冬。以同一套雪線和坡向查冬季常態，劇情裡一場雪不會種出另一種樹。
export function standForWinter(key:string,u:number,v:number,z:number){
  return key==='fern-tree' && snowCover(u,v,z,'winter')>forestSnow(u*SCALE,v*SCALE) ? 'cypress' : key;
}
export const winterCrown = (key: string, x: number, y: number, term = sun.term) =>
  (key === 'rain-tree' && term === 'winter') || (key === 'camphor' && coverAt(x / SCALE, y / SCALE, term) > forestSnow(x,y))
    ? key + '-winter' : undefined;

// 積雪的規則在 engine，天氣和畫面問同一份。
export { lowestSnow, snowCover };

export function groundCover(r:Realm, x:number, y:number,term?:Term,lying=0) {
  const mix = terrainTones(r,x,y);
  const z = habitatElevation(x,y);
  const snow = snowCover(x,y,z,term,lying);
  if (snow>0) for (let k=1; k<mix.length; k++) mix[k]! *= 1-snow;
  mix[0] = snow;
  return mix;
}

// 林帶邊界隨固定的地點亂數錯開，過坡時兩種樹會混生。
// 只在配置地磚時選一次。水岸、草場和背風乾坡都保留原有的低密度。
export function canopy({trees}:ReturnType<typeof vegetationAt>, z:number, roll:number, mix:number, snow=0) {
  const pick=trees[Math.floor(roll*trees.length)]!;
  const level=z+(mix-.5)*340;
  if(trees===vegetation.grove.trees || trees===vegetation.meadow.trees) {
    if(level<620 && roll<.29)return 'banyan';
    if(level>935 && trees===vegetation.grove.trees && roll<.45)return 'cypress';
    return pick;
  }
  if(trees===vegetation.cloud.trees) {
    if(level<970 && roll<.45)return 'camphor';
    if(level>=2190 && roll<.78)return snow>mix*.5?'fir-snow':'fir';
    if(level>=1380 && roll<.37)return 'red-cypress';
    // 〈哪條路比較近〉以一千五百公尺為界。山腰的扁柏間逐漸混入撞月樹，
    // 只在界線上方增加，不讓整片山坡在同一條等高線上換樹。
    if(pick==='fern-tree' && z>=1500)return z-1500>mix*100?'taiwania':'cypress';
  }
  if(trees===vegetation.frost.trees || trees===vegetation.alpine.trees)
    return snow>mix?'snow-rock':pick==='snow-rock'?'crag':pick;
  if(pick==='fir' && snow>mix*.5)return 'fir-snow';
  return pick;
}

export function crownHeight(key:string, z:number, h:number) {
  if(key==='juniper')return h*.32;
  if(key==='banyan')return h*.83;
  return key==='fir'||key==='fir-snow'?h*(1-.42*Math.min(1,Math.max(0,(z-2350)/560))):h;
}
