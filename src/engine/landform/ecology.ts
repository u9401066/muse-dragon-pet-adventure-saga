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
  marsh: zone('marsh','淡水草澤',['蘆葦','針藺'],[],'站在乾地上，順著草叢的邊緣看。水淺的地方，鳥的腿露出多少？'),
  mudflat: zone('mudflat','河口泥灘',[],[],'沿著水邊找一找。水退下去後，細泥上留了哪些小洞？'),
  silt: zone('silt','故道泥地',['芒草'],[],'這裡曾經有條河。雨後，哪一條低低的溝最後才乾？'),
  badland: zone('badland','泥岩惡地',[],[],'乾硬的泥岩一遇水就容易散開。看看坡上的細溝，猜猜下雨時水往哪裡流。'),
  dune: zone('dune','海岸沙丘',['芒草'],[],'海風吹起細沙。草叢後面背著風，沙子就慢慢堆高了。'),
  scrub: zone('scrub','林線矮曲林',['圓柏','高山草叢'],[],'往下看，哪裡還有一整片森林？再往上找找，最後一棵站得直的樹在哪裡？'),
  alpine: zone('alpine','高山草原與碎石坡',['高山草叢'],[],'草叢貼著地面長。岩石兩側，哪邊的草比較密？'),
  frost: zone('frost','高寒岩坡',[],[],'向陽的坡和背陰的坡，哪邊的雪留得久？'),
  fir: zone('fir','冷杉林',['冷杉','圓柏','芒草'],[],'沿著山路往上走，看看哪裡還有一整片杉林。'),
  cloud: zone('cloud','山地霧林',['紅檜','扁柏','撞月樹','蕨草','山茶'],[],'撞月樹的樹幹直直往上長。你能看見它最低的那根枝條嗎？'),
  pasture: zone('pasture','高原草坡',['芒草','百合','扁柏'],['灰羊'],'順著草穗倒向的那頭看，牧人把羊趕到哪裡去了？'),
  dry: zone('dry','背風石坡',['芒草','扁柏'],[],'翻過山稜，看看兩側的樹隔得一樣遠嗎？'),
  grove: zone('grove','潮溼闊葉林',['榕樹','樟樹','四衣樹','筆筒樹','蕨草','山茶'],['林邊貓','木頭爵士'],'從樹蔭裡往上看，葉子像一把大傘撐開的，就是筆筒樹。'),
  meadow: zone('meadow','田野與疏林',['榕樹','樟樹','四衣樹','芒草','百合'],['林邊貓','木頭爵士'],'走到田邊停一停。林邊貓身上的斑點，藏進草叢就很難找了。'),
};
export type Habitat = (typeof habitats)[keyof typeof habitats];

// 風吹得強的稜頂與乾坡，成片杉林提早退去。高程是遊戲設計值，非臺灣實測。
export function forestLimit(x:number,y:number) {
  const {west,sea,basin}=weatherTerrain(x,y);
  const exposed=Math.max(0,Math.max(west,sea)-1);
  const dry=Math.max(0,1-annualRain(x,y)/1100);
  return Math.max(2840,Math.min(3320,3140+180*basin-230*exposed-300*dry));
}

// 只在沉積區、泥岩帶和沙源海岸查鄰近地形。兩公里剖面估算排水快慢，
// 避免把陡岸整片染成沼澤。沿用原水域與橋路判定，這裡僅描述岸上地表。
function gentle(x:number,y:number) {
  const dx=habitatElevation(x+4,y)-habitatElevation(x-4,y);
  const dy=habitatElevation(x,y+4)-habitatElevation(x,y-4);
  return dx*dx+dy*dy < 140*140;
}
export function sedimentAt(r:Realm,x:number,y:number,z:number) {
  if(z>280||y<885)return;
  if(x<350 && y<1210) {
    if(y>1152 && ((x-268)/21)**2+((y-1178)/14)**2<1 && z<145 && gentle(x,y))return 'marsh';
    if(y>985&&y<1105 && z<100 && r.rivers.near(x,y,6)?.line===r.rivers.lines.length-1 && gentle(x,y))return 'marsh';
  }
  if(x>810) {
    if(x>=970 && z<45 && r.rivers.near(x,y,6)?.line===1 && gentle(x,y))return 'mudflat';
    if(x<950 && r.dry.near(x,y,4.5) && gentle(x,y))return 'silt';
    const u=x-951+(y-1189)*.43;
    if((u/24)**2+((y-1189)/36)**2<1)return 'badland';
  }
  if(x>478 && x<578 && y>1080 && y<1210 && z<72 && r.coast.near(x,y,8) && gentle(x,y))return 'dune';
}

export function habitatAt(r: Realm, x:number, y:number): Habitat {
  if (!r.isLand(x,y)) return habitats.sea;
  const z = habitatElevation(x,y);
  if (z >= 4000) return habitats.frost;
  if (z >= 3500) return habitats.alpine;
  if (z >= 2840 && z >= forestLimit(x,y)) return habitats.scrub;
  if (z >= 2500) return habitats.fir;
  if (r.isLake(x,y)) return habitats.stream;
  const soil=sedimentAt(r,x,y,z);
  if (soil) return habitats[soil];
  if (r.rivers.near(x,y,HALF.river+2.6) || inCreek(x,y,2.2))
    return z >= 900 ? habitats.ravine : habitats.stream;
  if (r.coast.near(x,y,5.5)) return habitats.shore;
  const rain = annualRain(x,y);
  if (z >= 1000 && (r.biomeAt(x,y,.5) === 2)) return habitats.pasture;
  if (rain < 850) return habitats.dry;
  if (z >= 950) return rain >= 1150 ? habitats.cloud : z >= 1800 ? habitats.fir : habitats.dry;
  if (r.isWoods(x,y) || rain > 1320) return habitats.grove;
  return habitats.meadow;
}
