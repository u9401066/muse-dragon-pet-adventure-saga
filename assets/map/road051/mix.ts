import { HALF, Lines, type Realm } from '../../../src/engine/realm.ts';
import { tarnBank } from '../../../src/engine/landform/alpine.ts';
import { annualRain, forestLimit, habitatElevation, sedimentAt } from '../../../src/engine/landform/ecology.ts';
import { channels, feeders } from '../../../src/engine/landform/streams.ts';
import { snowCover } from '../../../src/engine/landform/snow.ts';
import type { Term } from '../../../src/engine/weather.ts';

const { min, max, floor, hypot } = Math;
const tarn = new Lines([tarnBank], true);
const unit = (v: number) => max(0, min(1, v));
function rise(a: number, b: number, v: number) {
  const t = unit((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}
const fall = (a: number, b: number, v: number) => 1 - rise(a, b, v);
const groups = {
  tree: ['banyan', 'camphor', 'rain-tree', 'fern-tree', 'cypress', 'red-cypress', 'taiwania', 'fir', 'fir-snow', 'juniper'],
  low: ['reed', 'fern', 'tea', 'lily', 'rock-a', 'rock-b', 'snow-rock'],
} as const;
type Plant = (typeof groups)[keyof typeof groups][number];
type Habitat = '森林' | '霧林' | '冷杉林' | '河岸' | '溪谷' | '湖泊' | '溼地' | '河口' | '海岸' |
  '沙丘' | '草原' | '山地' | '岩坡' | '乾坡' | '雪地' | '外海';
export interface HabitatMix {
  /** 高度（公尺）、年雨量（毫米）、坡度（升高除以水平距離）。 */
  elevation: number;
  rain: number;
  slope: number;
  /** 地景可共存，不把森林與河岸拆成互斥的兩區。 */
  weights: Record<Habitat, number> & Record<string, number>;
  /** 圖鍵對應適性。先按 density 或 lush 決定疏密，再按適性挑圖。 */
  plants: Record<Plant, number> & Record<string, number>;
  density: number;
  lush: number;
  /** 六種地色合計為一，限陸地著色，不改水線或通行。 */
  ground: Record<'grass' | 'soil' | 'sand' | 'gravel' | 'mud' | 'snow', number>;
}

// 林界、草場、湖面與沉積區原先有硬邊。固定在世界座標每兩格取樣，再內插；
// 只記住同一張地圖的固定地形，季節、故事雪量與實際水線都在呼叫時查。
function terrainNode(r: Realm, x: number, y: number) {
  const soil = sedimentAt(r, x, y, habitatElevation(x, y));
  const region = r.biomes(x, y);
  return {
    woods: r.isWoods(x, y) ? 1 : region[1]!,
    pasture: region[2]!,
    lake: +r.isLake(x, y),
    marsh: +(soil === 'marsh'), mud: +(soil === 'mudflat' || soil === 'silt'),
    mudflat: +(soil === 'mudflat'), silt: +(soil === 'silt'),
    dune: +(soil === 'dune'), rock: +(soil === 'badland'),
  };
}
type Node = ReturnType<typeof terrainNode>;
const grids = new WeakMap<Realm, Map<number, Node>>();
function field(r: Realm, x: number, y: number) {
  let grid = grids.get(r);
  if (!grid) grids.set(r, grid = new Map());
  const at = (a: number, b: number) => {
    const key = a * 65536 + b;
    let value = grid.get(key);
    if (!value) {
      if (grid.size >= 2048) grid.clear();
      grid.set(key, value = terrainNode(r, a, b));
    }
    return value;
  };
  const i = floor(x / 2) * 2, j = floor(y / 2) * 2;
  const a = at(i, j), b = at(i + 2, j), c = at(i, j + 2), d = at(i + 2, j + 2);
  const u = rise(0, 2, x - i), v = rise(0, 2, y - j);
  return (k: keyof Node) => (a[k] * (1-u) + b[k] * u) * (1-v) + (c[k] * (1-u) + d[k] * u) * v;
}

// 沉積區外還有兩格的內插範圍。草叢、泥沙刷和換季重畫都用同一個外框。
export function nearSediment(west:number,north:number,east:number,south:number) {
  return (south>983 && north<1212 && west<352)
    || (south>1078 && north<1212 && west<580 && east>476)
    || (south>883 && north<1282 && west<1122 && east>808);
}
const bare = { marsh:0, mudflat:0, silt:0, dune:0, badland:0 };
/** 王國格座標。五種地表共用同一批取樣，剩下的權重留給原地表。 */
export function sedimentMix(r:Realm,x:number,y:number):Readonly<typeof bare> {
  if (!nearSediment(x,y,x,y)) return bare;
  return sedimentWeights(field(r,x,y));
}
function sedimentWeights(sample: ReturnType<typeof field>) {
  return {
    marsh:sample('marsh'), mudflat:sample('mudflat'), silt:sample('silt'),
    dune:sample('dune'), badland:sample('rock'),
  };
}

/** 中央差分與地貌圖使用同一尺度。地圖 y 往南增大，南向下坡時 south 為正。 */
export function terrainSlope(r:Realm,x:number,y:number){
  const east=habitatElevation(x-4,y)-habitatElevation(x+4,y);
  const south=habitatElevation(x,y-4)-habitatElevation(x,y+4);
  const length=hypot(east,south);
  return {slope:length/(8000*r.k.geo.kmPerUnit),south:length?south/length:0};
}

// 迎風坡的冷杉林往下接霧林，背風坡則提早接上疏林。往上先縮成矮曲林，
// 再讓出高山草坡。每個高度都是一段混生帶，林線跟著當地雨量、風勢起伏。
function forestBands(z: number, rain: number, limit: number) {
  const damp = rise(875, 1200, rain);
  const fir = rise(1800, 2120, z) * (1-damp) + rise(1970, 2550, z) * damp;
  const scrub = rise(limit - 260, limit + 130, z);
  const bare = rise(min(limit + 50, 3200), 3500, z);
  return { damp, fir, scrub, bare };
}

// 匯流口兩支溪都能給附近的坡腳補水，換了最近的水道也不會跳色。
function banks(r: Realm, x: number, y: number, lake: number) {
  const coast = r.coast.near(x, y, 9)?.d ?? 9;
  const river = r.rivers.near(x, y, 6)?.d ?? 6;
  const stream = min(channels.near(x, y, 4)?.d ?? 4, feeders.near(x, y, 4)?.d ?? 4);
  const bank = max(fall(HALF.river, 6, river), fall(.6, 4, stream), lake);
  return { coast, river, stream, bank, shore:fall(.5, 9, coast) };
}

/** 樹冠與腳邊低草共用一份配比。只查長年氣候，季節和故事降雪不移動樹根。 */
export function standWeights(r: Realm, x: number, y: number) {
  const z = habitatElevation(x, y), rain = annualRain(x, y);
  const { damp, fir, scrub, bare } = forestBands(z, rain, forestLimit(x,y));
  const frost = rise(3690, 4200, z);
  const wooded = (1-bare) * (1-scrub);
  const sample = field(r,x,y);
  const sediment = sedimentWeights(sample);
  const {marsh, silt, mudflat, badland, dune} = sediment;
  const water = banks(r,x,y,sample('lake'));
  const land = max(0, 1-marsh-silt-mudflat-badland-dune);
  const waterside = land * water.bank * fall(2050,2500,z);
  const ravine = waterside * rise(680,1180,z);
  const shore = (land-waterside) * water.shore * fall(800,1800,z);
  const inland = land-waterside-shore;
  const foothill = inland * wooded * (1-fir);
  const pasture = foothill * sample('pasture') * rise(720, 1290, z);
  const hill = rise(730, 1210, z);
  const plain = (foothill-pasture) * (1-hill);
  const cloud = (foothill-pasture) * hill * damp;
  const green = plain * rise(690, 1050, rain);
  const grove = green * max(sample('woods'), rise(1150, 1490, rain));
  return {
    ...sediment, shore, ravine, stream: waterside-ravine,
    meadow: green-grove, grove, pasture, dry: (plain-green) + (foothill-pasture) * hill * (1-damp),
    cloud, fir: inland * wooded * fir, scrub: inland * (1-bare) * scrub,
    alpine: inland * bare * (1-frost), frost: inland * bare * frost,
  };
}

/**
 * 在地磚布景時以地圖格取樣，一格 250 公尺。可傳入同地點算好的季節與故事雪量。
 * 例如溪岸林下先問 const bank = habitatMix(realm, 340, 702, 'first')，
 * 再用 pickPlant(bank, 'low', sample(340, 702, 11)) 挑一株草或一顆石頭。
 */
export function habitatMix(r: Realm, x: number, y: number, term?: Term, lying = 0): HabitatMix {
  const sample = field(r, x, y), z = habitatElevation(x, y), rain = annualRain(x, y);
  const {slope} = terrainSlope(r,x,y);
  const flat = fall(.025, .10, slope), humid = rise(800, 1550, rain);
  const steep = rise(.05, .23, slope), high = rise(500, 1550, z);
  const limit = forestLimit(x, y), bands = forestBands(z,rain,limit);
  const alpine = max(bands.scrub, bands.bare);

  // 與畫面共用河湖、山溪及支流的空間索引。同類河段共用漸淡半徑，
  // 匯流口換了最近的線時，兩側的權重仍然連續。
  const lake = sample('lake'), onLand = r.isLand(x,y);
  const {coast, river, stream, shore, bank: humidBank} = banks(r,x,y,lake);
  const sea = onLand ? 0 : rise(0, 2, coast), bank = humidBank * (1-sea);
  const valley = bank * max(steep, rise(620, 1350, z));
  const mud = sample('mud'), reeds = sample('marsh'), dune = sample('dune');
  const estuary = shore * bank * flat;
  const marsh = max(reeds, .6 * mud, flat * bank * fall(100, 360, z) * (.22 + .48 * humid));
  const rock = max(steep, sample('rock'), rise(3300, 4050, z), .6 * valley);
  const dry = fall(690, 1080, rain) * (1 - max(bank, marsh)) * (1 - sea);
  const open = sample('pasture') * high;
  const cloud = rise(750, 1300, z) * fall(2100, 2650, z) * humid * (1 - .8 * open);
  const fir = bands.fir * (1 - alpine);
  const grove = max(sample('woods'), .74 * rise(1180, 1650, rain), cloud, fir);
  const forest = grove * (1 - .82 * open) * (1 - .8 * marsh) * (1 - .84 * shore) *
    (1 - .76 * rock) * (1 - alpine) * (1 - max(lake, sea));
  const grass = max(open, (1 - forest) * (.92 - .45 * dry)) * (1 - max(rock, lake, sea, marsh, shore));
  const snow = snowCover(x, y, z, term, lying) * (1 - sea);
  const weights = {
    森林: forest, 霧林: cloud, 冷杉林: fir, 河岸: bank, 溪谷: valley, 湖泊: lake, 溼地: marsh,
    河口: estuary, 海岸: shore, 沙丘: dune, 草原: grass, 山地: high, 岩坡: rock, 乾坡: dry, 雪地: snow, 外海: sea,
  };

  // 離岸再近也不讓樹腳落到水面上。冰斗湖岸另計，鏡湖岸已在幹流索引中。
  const land = onLand && !r.isLake(x, y) ? rise(0, 1.1, coast) * (1-lake) *
    rise(0, 1.1, tarn.near(x, y, 1.1)?.d ?? 1.1) *
    rise(HALF.river, HALF.river+1, river) * rise(.8, 1.8, stream) : 0;
  const density = land * unit(.14 + .8 * forest + .17 * bank) *
    (1 - max(.91 * marsh, .84 * rock, .82 * shore, bands.bare, rise(limit, limit + 400, z)));
  const lush = land * (.32 + .68 * max(humid, bank, marsh, grass)) * (1 - .82 * rock) * (1 - .94 * snow);
  const mild = fall(750, 1450, z), tender = fall(0, .5, snow);
  const branch = land * (1 - max(rock, shore, marsh, alpine));
  const shade = max(forest, bank * .85, marsh * .6);
  const stones = land * (.16 + .84 * max(rock, bank, shore, dry));
  const plants = {
    banyan: branch * fall(380, 760, z) * (.3 + .7 * humid),
    camphor: branch * mild, 'rain-tree': branch * mild * (.5 + .5 * max(grass, bank)),
    'fern-tree': branch * shade * mild * humid * tender,
    cypress: branch * rise(360, 1200, z) * fall(2200, 2880, z),
    'red-cypress': branch * cloud * rise(1050, 1620, z),
    // 〈哪條路比較近〉以 1500 公尺為界。撞月樹不能出現在這條線下。
    taiwania: branch * cloud * rise(1500, 1790, z),
    fir: branch * fir * (1 - snow), 'fir-snow': branch * fir * snow,
    juniper: land * rise(limit - 330, limit, z) * (1-bands.bare),
    reed: land * max(grass, bank, marsh, shore) * fall(3100, 3750, z),
    fern: land * shade * (.35 + .65 * humid) * fall(2000, 2600, z) * tender,
    tea: branch * max(forest, cloud) * rise(120, 650, z) * fall(1730, 2310, z) * tender,
    lily: land * .38 * max(grass, shore, bank) * fall(1700, 2400, z) * tender,
    'rock-a': stones * (1 - snow), 'rock-b': stones * (.45 + .55 * dry) * (1 - snow),
    'snow-rock': stones * snow,
  };

  const leaf = .12 + .84 * max(grass, forest) * (1 - max(rock, dry * .66, marsh, shore));
  const soil = .12 + .55 * dry + .38 * forest, sand = max(shore, dune) * (1 - .75 * rock);
  const gravel = max(rock, .75 * bank, dry * .43), silt = max(marsh, mud, estuary);
  const scale = (1 - snow) / (leaf + soil + sand + gravel + silt);
  return { elevation: z, rain, slope, weights, density, lush, plants,
    ground: { grass: leaf * scale, soil: soil * scale, sand: sand * scale, gravel: gravel * scale, mud: silt * scale, snow } };
}

/** roll 用地磚既有的固定亂數。整組都不適合生長時，保留空地。 */
export function pickPlant(mix: HabitatMix, layer: keyof typeof groups, roll: number): Plant | undefined {
  const keys = groups[layer];
  let sum = 0;
  for (const key of keys) sum += mix.plants[key];
  let target = min(unit(roll), 1 - Number.EPSILON) * sum;
  for (const key of keys) if ((target -= mix.plants[key]) < 0) return key;
  return undefined;
}
