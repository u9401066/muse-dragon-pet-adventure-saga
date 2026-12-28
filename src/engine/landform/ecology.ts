import { HALF, type Realm } from '../realm.ts';
import { inCreek } from './streams.ts';
import grid from './ecology-grid.json';

// 只供王國植被與手札共用。高程格距 1 公里，年雨量格距 4 公里，河岸另取實際水線。
// 不在進場時啟動高程模型，也不逐株重算兩季風向。改山形後跑 bun scripts/ecology-grid.ts。
function read(layer: typeof grid.height, x: number, y: number) {
  const u = Math.max(0, Math.min(layer.rows[0]!.length-1, x/layer.step));
  const v = Math.max(0, Math.min(layer.rows.length-1, y/layer.step));
  const i = Math.min(layer.rows[0]!.length-2, Math.floor(u));
  const j = Math.min(layer.rows.length-2, Math.floor(v));
  const a = layer.rows[j]!, b = layer.rows[j+1]!;
  return ((a.charCodeAt(i)*(i+1-u) + a.charCodeAt(i+1)*(u-i))*(j+1-v)
    + (b.charCodeAt(i)*(i+1-u) + b.charCodeAt(i+1)*(u-i))*(v-j) - 35) * layer.unit;
}

export const habitatElevation = (x:number, y:number) => read(grid.height,x,y);
export const annualRain = (x:number, y:number) => read(grid.rain,x,y);

// west、sea 是西風與東南風的降水倍率。盆地遮蔽度由 0 到 1，距海以公里計。
export function weatherTerrain(x:number,y:number) {
  return {
    west:read(grid.west,x,y), sea:read(grid.sea,x,y),
    inlandKm:read(grid.inlandKm,x,y), basin:read(grid.basin,x,y),
  };
}

// 王國俗名，對照 assets/map/millstone/art.tsv。林線、雨量界線是洛恩的設計值。
function zone<T extends string>(id:T, name:string, plants:readonly string[], animals:readonly string[], note:string) {
  return {id,name,plants,animals,note};
}
export const habitats = {
  sea: zone('sea','外海',[],[],'從船上往岸邊看，哪裡有礁石，哪裡能靠岸？'),
  shore: zone('shore','臨海岩岸',['芒草','百合'],[],'沿著礁岩往上看，石縫間有幾叢白花？'),
  stream: zone('stream','河畔與湖濱',['芒草','蕨草','百合','四衣樹'],['木頭爵士','夜泳客'],'留意水面的細紋。夜泳客游過時，常常只露出鼻尖和一小段背。'),
  ravine: zone('ravine','山溪石灘',['蕨草','芒草','扁柏'],[],'找找兩塊大石頭之間，背著風的石縫裡長了些什麼？'),
  frost: zone('frost','高山雪岩',['圓柏','高山草叢'],[],'往山下望，第一排樹從哪裡開始？'),
  fir: zone('fir','冷杉林',['冷杉','圓柏','芒草'],[],'沿著山路往上走，看看哪裡還有一整片杉林。'),
  cloud: zone('cloud','山地霧林',['紅檜','扁柏','撞月樹','蕨草','山茶'],[],'撞月樹的樹幹直直往上長。你能看見它最低的那根枝條嗎？'),
  pasture: zone('pasture','高原草坡',['芒草','百合','扁柏'],['灰羊'],'順著草穗倒向的那頭看，牧人把羊趕到哪裡去了？'),
  dry: zone('dry','背風石坡',['芒草','扁柏'],[],'翻過山稜，看看兩側的樹隔得一樣遠嗎？'),
  grove: zone('grove','潮溼闊葉林',['榕樹','樟樹','四衣樹','筆筒樹','蕨草','山茶'],['林邊貓','木頭爵士'],'從樹蔭裡往上看，葉子像一把大傘撐開的，就是筆筒樹。'),
  meadow: zone('meadow','田野與疏林',['榕樹','樟樹','四衣樹','芒草','百合'],['林邊貓','木頭爵士'],'走到田邊停一停。林邊貓身上的斑點，藏進草叢就很難找了。'),
};
export type Habitat = (typeof habitats)[keyof typeof habitats];

export function habitatAt(r: Realm, x:number, y:number): Habitat {
  if (!r.isLand(x,y)) return habitats.sea;
  const z = habitatElevation(x,y);
  if (z >= 3000) return habitats.frost;
  if (z >= 2500) return habitats.fir;
  if (r.isLake(x,y) || r.rivers.near(x,y,HALF.river+2.6) || inCreek(x,y,2.2))
    return z >= 900 ? habitats.ravine : habitats.stream;
  if (r.coast.near(x,y,5.5)) return habitats.shore;
  const rain = annualRain(x,y);
  if (z >= 1000 && (r.biomeAt(x,y,.5) === 2)) return habitats.pasture;
  if (rain < 850) return habitats.dry;
  if (z >= 950) return rain >= 1150 ? habitats.cloud : z >= 1800 ? habitats.fir : habitats.dry;
  if (r.isWoods(x,y) || rain > 1320) return habitats.grove;
  return habitats.meadow;
}
