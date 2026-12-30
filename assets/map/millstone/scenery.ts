import { clearTown, snowyTown } from './sheet.ts';
import { art as districtArt, houses as districtHouses } from '../quarters090/sheet.ts';
import coldRoom from '../bld-old-beacon.webp';
import { courts } from './footings.ts';
import northBarn from '../granary.webp';
import { stoneObject } from '../../../src/engine/stones.ts';
import { stoneAt } from '../../../src/ui/content.ts';
import { streetKeys } from '../streets/index.ts';
import { streetSheets } from '../streets/catalog.ts';
import { workshops } from '../craft049/workshop.ts';
import { afterKeys } from '../after049/plan.ts';
import store from '../semester/relay-house.webp';
import mine from '../../ref/expedition/mine.webp';
import bookTower from '../../ref/expedition/tower-book.webp';
import roadTower from '../../ref/expedition/tower-road.webp';
import scaleTower from '../../ref/expedition/tower-scale.webp';
import starTower from '../../ref/expedition/tower-star.webp';
import tideTower from '../../ref/expedition/tower-tide.webp';
import stable from '../bld-stable.webp';
import smithy from '../smithy.webp';
import vergeAtlas from '../route-depth/verge.webp';
import { atlas, heaps, pieces } from '../route-depth/banks.ts';
import trades from '../town-life/trades.webp';
import { sheet } from '../town-life/atlas.ts';
import { layout } from '../town-life/layout.ts';
import { vistas } from '../horizon/vistas.ts';
import { harborKeys } from '../harbor070/index.ts';
import { standKeys } from '../errands/stands.ts';
import { cityFiles, cityPoints, cityClues } from '../old-city/sheets.ts';
import fisher from './fisher.webp';
import shipyard from './shipyard.webp';
import quayinn from './quayinn.webp';
import binder from './binder.webp';
import dome from './dome.webp';
import cottage from './cottage.webp';
import stores from './stores.webp';
import ivyinn from './ivyinn.webp';
import mill from './mill.webp';
import granary from './granary.webp';
import school from './school.webp';
import rose from './rose.webp';
import vacant from './vacant.webp';
import lodge from '../traces/empty-lodge.webp';
import { fits } from '../traces/sheet.ts';
import bridge from './bridge.webp';
import bankA from './bank-a.webp';
import bankB from './bank-b.webp';
import bankC from './bank-c.webp';
import tideline from './tideline.webp';
import jetty from './jetty.webp';
import jettyPlanks from './jetty-planks.webp';
import camphor from './camphor.webp';
import banyan from './banyan.webp';
import shale from '../horizon/shale.webp';
import pine from '../horizon/pine.webp';
import marble from '../horizon/marble.webp';
import basalt from '../horizon/basalt.webp';
import crag from './crag.webp';
import cypress from './cypress.webp';
import fernTree from './fern-tree.webp';
import fern from './fern.webp';
import firSnow from './fir-snow.webp';
import grain from './grain.webp';
import lily from './lily.webp';
import logs from './logs.webp';
import pots from './pots.webp';
import reed from './reed.webp';
import rope from './rope.webp';
import snowRock from './snow-rock.webp';
import tea from './tea.webp';
import rainTree from './rain-tree.webp';
import taiwania from './taiwania.webp';
import leopardCat from './leopard-cat.webp';
import nightHeron from './night-heron.webp';
import otter from './otter.webp';
import roots from './roots.webp';
import type { Zone } from '../../../src/content/schema.ts';
import type { Sheet } from '../../../src/ui/world/props.ts';
import { landmark } from '../streets/landmark/sheet.ts';

const [gateArt, hallArt] = landmark;

const files = {
  northBarn,coldRoom,
  ...cityFiles,
  mine, bookTower, roadTower, scaleTower, starTower, tideTower, stable, smithy, store,
  fisher,
  shipyard,
  quayinn,
  binder,
  dome,
  cottage,
  stores,
  ivyinn,
  mill,
  granary,
  school,
  rose,
  vacant,
  lodge,
  bridge,
  'bank-a': bankA,
  'bank-b': bankB,
  'bank-c': bankC,
  tideline,
  jetty,
  'jetty-planks': jettyPlanks,
  camphor,
  shale, pine, marble, basalt,
  crag,
  cypress,
  'fern-tree': fernTree,
  fern,
  'fir-snow': firSnow,
  grain,
  lily,
  logs,
  pots,
  reed,
  rope,
  'snow-rock': snowRock,
  tea,
  'rain-tree': rainTree,
  taiwania,
  'leopard-cat': leopardCat,
  'night-heron': nightHeron,
  otter,
  roots,
  // 長明城三個城區的地標（docs/town-renewal.md 第六節）：市場用榕樹原圖，保持原先樹冠寬度。
  'great-gate': gateArt.url, 'market-hall': hallArt.url, 'banyan-square': banyan, 'wall-houses': cityFiles.wall,
};
type Art = keyof typeof files;
type Town = {
  houses: Record<string, string>;
  trees: Art[];
  edges: Art[];
  rock?: Art;
  ledges?: Art[];
  extras?: Art[];
};

const banks: Art[] = ['bank-a', 'bank-b', 'bank-c'];
// 海蝕臺、雪線和雲霧帶共用原畫。每地只載入會畫到的樹石與岸線。
const snow: Town = {
  houses: {}, trees: ['fir-snow'], rock: 'snow-rock', ledges: ['shale', 'pine'], edges: ['reed'],
};
const headland: Town = {
  houses: {}, trees: ['fern-tree', 'camphor'], rock: 'basalt', ledges: ['basalt', 'marble'],
  edges: ['reed', 'fern'], extras: ['tideline'],
};
const heights: Town = {
  houses: {}, trees: ['taiwania', 'cypress'], rock: 'crag', ledges: ['marble'], edges: ['fern', 'tea'],
};
export const towns: Record<string, Town> = {
  'book-tower': { ...heights, houses: { 'tower-door': 'bookTower' }, trees: ['cypress', 'camphor', 'taiwania'], edges: ['fern', 'lily'] },
  'cloud-pasture': { ...heights, houses: { barn: 'stable' }, ledges: ['marble', 'pine'], edges: ['reed', 'fern'] },
  'evening-bell': { ...headland, houses: { 'light-room':'coldRoom' }, trees: ['fern-tree'], ledges: ['basalt'] },
  greyford: { ...snow, houses: { 'old-granary': 'stores', bakery7: 'bakery' }, extras: banks },
  'late-pear': { ...heights, trees: ['rain-tree', 'cypress', 'camphor'], edges: ['tea', 'lily'] },
  'north-store': { ...snow, houses: { 'north-granary': 'northBarn', 'scale-tower': 'scaleTower', 'pancake-house': 'bakery' } },
  'old-ferry': { ...heights, trees: ['camphor', 'cypress'], edges: ['reed', 'fern'] },
  'parchment-mill': { ...heights, houses: { 'store-barn': 'store' }, trees: ['camphor', 'fern-tree', 'cypress'], edges: ['fern', 'reed'], extras: banks },
  'pear-pass': { ...heights, trees: ['taiwania', 'rain-tree'], ledges: ['marble', 'pine'] },
  'road-tower': { ...heights, houses: { 'tower-door': 'roadTower', 'store-house': 'store' }, trees: ['camphor', 'rain-tree', 'cypress'] },
  'scale-tower': { ...heights, houses: { 'tower-door': 'scaleTower' }, trees: ['cypress', 'camphor'], edges: ['tea', 'reed'] },
  'seven-wells': { ...heights, houses: { 'mine-gate': 'mine', 'empty-lodge': 'lodge' }, trees: ['taiwania'], ledges: ['marble', 'pine'], edges: ['fern', 'reed'] },
  'star-tower': { ...snow, houses: { 'tower-door': 'starTower' }, trees: ['fir-snow', 'taiwania'], extras: banks },
  'tide-tower': { ...headland, houses: { 'lamp-stairs': 'tideTower', 'ship-shed':'shipyard' } },
  'east-bridge': {
    houses: {}, trees: ['cypress', 'camphor', 'rain-tree'], rock: 'crag', ledges: ['marble'],
    edges: ['fern', 'tea', 'reed'], extras: banks,
  },
  'chime-watch': {
    houses: {}, trees: ['taiwania', 'cypress'], rock: 'crag', ledges: ['marble'], edges: ['fern', 'reed'],
  },
  'east-post': {
    houses: {}, trees: ['taiwania', 'camphor', 'cypress'], rock: 'crag', ledges: ['marble'], edges: ['fern', 'tea'],
  },
  'turnback-reef': {
    houses: {}, trees: ['fern-tree', 'camphor', 'rain-tree'], rock: 'crag', ledges: ['basalt','marble'],
    edges: ['reed', 'fern'], extras: ['tideline'],
  },
  millstone: {
    houses: { mill: 'mill', granary: 'granary', school: 'school', 'house-a': 'vacant', 'house-b': 'rose' },
    trees: ['camphor', 'cypress', 'rain-tree', 'fern-tree'], rock: 'crag', ledges: ['marble'],
    edges: ['lily', 'fern', 'tea', 'reed'], extras: [...banks, 'bridge', 'leopard-cat', 'night-heron', 'grain', 'logs'],
  },
  everlight: {
    houses: {
      tower: 'beacon', palace: 'palace', 'round-ruin': 'round', roofless: 'roofless', 'twin-castle': 'twin',
      'ivy-castle': 'ivy', 'bone-wall': 'wall', pillars: 'columns', school: 'academy', 'shop-house': 'candles',
      'my-house': 'home', bakery: 'bakery', 'herb-house': 'herbs',
    },
    trees: ['cypress', 'camphor', 'rain-tree'], rock: 'crag', ledges: ['marble'], edges: ['tea', 'lily'], extras: ['pots', 'hall', 'paving'],
  },
  'everlight-tower': {
    houses: { 'palace-7': 'palace', 'ever-tower': 'beacon', 'court-school': 'academy', 'candle-shop7': 'candles', 'bread-shop7': 'bakery' },
    trees: ['cypress', 'camphor'], rock: 'crag', ledges: ['marble'], edges: ['tea', 'lily'], extras: ['paving'],
  },
  'tower-square': {
    houses: { 'palace-7': 'palace', 'last-tower': 'beacon', 'last-school': 'academy', 'last-candle-shop': 'candles', 'last-bread-shop': 'bakery' },
    trees: ['cypress', 'camphor'], rock: 'crag', ledges: ['marble'], edges: ['tea', 'lily'], extras: ['paving'],
  },
  'everlight-market': {
    houses: { 'great-gate': 'great-gate', 'market-hall': 'market-hall', banyan: 'banyan-square', 'south-inn': 'quayinn', 'cloth-shop': 'home', 'pot-shop': 'herbs', 'broom-shop': 'binder', 'noodle-house': 'bakery', 'honey-shop': 'candles' },
    trees: ['cypress', 'camphor', 'rain-tree'], edges: ['tea', 'lily'], extras: ['pots', 'paving'],
  },
  'everlight-eastgate': {
    houses: { 'dye-yard': 'ivyinn', smithy: 'smithy', cooperage: 'store', 'stacked-house': 'home', 'cake-house': 'bakery', 'cobbler-shop': 'binder', 'east-gatehouse': 'ivy', 'weaver-house': 'rose', 'comb-house': 'herbs', 'milk-house': 'vacant', 'button-house': 'candles' },
    trees: ['cypress', 'camphor', 'rain-tree'], edges: ['tea', 'lily'], extras: ['pots', 'paving'],
  },
  'everlight-oldwall': {
    houses: { 'wall-row-west': 'wall-houses', 'wall-row-east': 'wall-houses', 'keep-garden': 'roofless', 'quiet-house': 'vacant', 'odds-shop': 'binder', 'sweep-house': 'rose', 'empty-a': 'vacant', 'empty-b': 'vacant', 'goat-house': 'herbs', 'bean-house': 'home' },
    trees: ['cypress', 'camphor', 'fern-tree'], edges: ['fern', 'reed'], extras: ['pots', 'paving'],
  },
  'three-lamps-harbor': {
    houses: { 'net-house': 'fisher', 'boat-shed': 'shipyard', inn: 'quayinn' },
    trees: ['fern-tree', 'camphor', 'cypress'], rock: 'crag', ledges: ['basalt','marble'], edges: ['reed', 'fern'],
    extras: ['jetty', 'jetty-planks', 'tideline', 'otter', 'rope'],
  },
  // 三燈港的兩個城區，樹石跟老碼頭一樣；棧道用在魚市大街
  'lamp-harbor-quay': {
    houses: { 'trade-shop': 'quayinn', 'paint-shed': 'shipyard' }, trees: ['fern-tree', 'camphor', 'cypress'], rock: 'crag',
    ledges: ['basalt', 'marble'], edges: ['reed', 'fern'], extras: ['tideline'],
  },
  'lamp-harbor-hill': {
    houses: { 'pickle-house': 'fisher' }, trees: ['fern-tree', 'camphor', 'cypress'], rock: 'crag',
    ledges: ['basalt', 'marble'], edges: ['reed', 'fern'], extras: ['tideline'],
  },
  'silent-granary': {
    houses: Object.fromEntries([1,2,3,4,5,6].map(n => ['bin-' + n, 'stores' as const])),
    trees: ['fir-snow'], rock: 'snow-rock', ledges: ['shale','pine'], edges: ['reed'], extras: ['roots', 'logs'],
  },
  'thunder-cliff': {
    houses: { 'star-hut': 'dome', 'stone-house': 'cottage' },
    trees: ['taiwania', 'fir-snow'], rock: 'snow-rock', ledges: ['shale','pine'], edges: ['reed'], extras: ['logs'],
  },
  'sealed-library': {
    houses: { bindery: 'binder' }, trees: ['cypress', 'camphor', 'taiwania'],
    edges: ['fern', 'tea', 'lily'], extras: [...banks, 'pots'],
  },
  'crossroads-inn': {
    houses: { inn: 'ivyinn', smithy: 'smithy' }, trees: ['camphor', 'rain-tree', 'cypress'],
    edges: ['fern', 'tea', 'reed'], extras: [...banks, 'logs'],
  },
};

for(const [id,facades] of Object.entries(districtHouses)){
  // 部分地區共用 headland 的空表，分區替換時要另外建立。
  const town=towns[id]!;
  town.houses={...town.houses,...facades};
}

/** 路邊長什麼矮草。積了雪就只剩乾掉的芒草，沒有芒草的地方也不開花 */
export const edgesOf = (zone: Pick<Zone, 'id' | 'ground'>): Art[] => { const all = towns[zone.id]!.edges; return zone.ground !== 'snow' ? all : all.includes('reed') ? ['reed'] : all.filter((id) => id !== 'lily'); };

/** 這個地區原有的房子、樹石與陳設 */
function placeKeys(id: string): string[] {
  const t = towns[id];
  const keys = t ? [...new Set([...Object.values(t.houses), ...t.trees, ...t.edges, ...(t.ledges ?? []), ...(t.extras ?? []), ...(t.rock ? [t.rock] : [])])].map(k => 'town-' + k) : [];
  if (id==='late-pear') keys.push('town-qf-pears-open');
  if (id==='chime-watch') keys.push('town-qa-wind-wing');
  if (id==='tide-tower') keys.push('town-tide-awake','town-qc-great-dark','town-qc-great-lit');
  if (courts[id]) keys.push('stone-wall');
  if (pieces[id]) keys.push(atlas);
  keys.push(...(heaps[id] ?? []).map(h => 'trace-' + h.art));
  if (layout[id]) keys.push(sheet);
  const workshop = workshops[id];
  if (workshop) keys.push(workshop.key);
  if (vistas[id]) keys.push('town-sky-' + id);
  keys.push(...harborKeys(id));
  keys.push(...afterKeys(id));
  // 名字石在 viewOf 才加入。進城與分包先登記同一組主圖和備圖，交給 zoneSheets 選圖。
  const stone = stoneAt(id);
  if (stone) keys.push(stoneObject(stone).sprite);
  return id === 'sealed-library' ? [...keys, ...standKeys] : keys;
}
/** 進這個地區以前要先載好的圖，含背景房屋與路人 */
export const sceneryKeys = (id: string): string[] => [...new Set([...placeKeys(id), ...streetKeys(id)])];
/** 只有背景房屋借去用、烘好就可以拿掉的圖 */
export const lentKeys = (id: string): string[] => { const own = new Set(placeKeys(id)); return streetKeys(id).filter((k) => /^(town|detail|street)-/.test(k) && !own.has(k)); };
const points: Partial<Record<Art, Partial<Sheet>>> = {
  coldRoom: {scale:.355,foot:.97},
  northBarn: { foot:.968, windows:[[105,47]], words:{text:'六百袋',x:332,y:346,size:92} },
  // 五塔沿用大地圖的外觀，按入口拱高取尺，不擴張街上的佔地。
  bookTower: { scale:.50, foot:496/500 }, roadTower: { scale:.68/1.5, foot:507/520 },
  scaleTower: { scale:.54, foot:495/500 }, starTower: { scale:.61, foot:499/502 },
  tideTower: { scale:.44, foot:510/522, fire:[0,264,56] },
  mine: { scale:.268, foot:493/500 }, stable: { scale:.207 }, store: { scale:.225, foot:397/410 }, smithy: { foot:.966 },
  granary: { foot: .954, words: {text:'一百二十日', x:292, y:364, size:84}, windows:[[108,45]] },
  mill: { foot:.943, chimney:[16,156], windows:[[-56,40],[8,40],[-15,109]] },
  rose: { foot:.942, chimney:[-37,136], windows:[[-37,43],[38,43],[3,89]] },
  vacant: { foot:.94 }, lodge: fits['empty-lodge'], school: { foot:.938, windows:[[-39,37],[39,37]] },
  ...cityPoints,
  'great-gate': { scale:gateArt.scale, foot:gateArt.foot, windows:gateArt.windows }, 'market-hall': { scale:hallArt.scale, foot:hallArt.foot }, 'banyan-square': { scale:291.6/624, foot:.914 }, 'wall-houses': { scale:.68, foot:.985 },
  fisher: { scale:.45 },
  shipyard: { scale:.44 }, quayinn: { scale:.2, windows:[[-46,27],[48,27]], chimney:[-28,114] },
  cottage: { scale:.46, windows:[[-35,35]] }, dome: { scale:.45,windows:[[-44,30]] },
  stores: { scale:.39 }, binder: { scale:.255,windows:[[-38,41]] },
  ivyinn: { scale:.225,windows:[[-42,30],[40,30]],chimney:[46,127] },
};
export const scenerySheets: Record<string, Sheet> = Object.fromEntries(
  Object.entries(files).map(([id, url]) => ['town-' + id, { url, ...points[id as Art] }])
);
scenerySheets[atlas] = { url: vergeAtlas };
scenerySheets[sheet] = { url: trades };
for (const { key, url } of Object.values(workshops)) scenerySheets[key] = { url };
Object.assign(scenerySheets, cityClues, streetSheets);
for (const [id, [url]] of Object.entries(vistas)) scenerySheets['town-sky-' + id] = { url };

// 潮塔第一次抵達仍是暗的。七月四日點燈後才啟用火光位置。
Object.assign(scenerySheets,districtArt);
scenerySheets['town-tide-awake']=scenerySheets['town-tideTower']!;
scenerySheets['town-tideTower']=districtArt['town-qc-tide-dark']!;

/** 冬景和無雪景各有貼圖名。下一鎮預載時不會蓋掉眼前的同一棟屋。 */
export const townKey = (key: string, snow: boolean) =>
  (snow ? snowyTown : clearTown)[key] ? key + (snow ? '~snow' : '~bare') : key;
for (const [snow, entries] of [[false, clearTown], [true, snowyTown]] as const)
  for (const [key, url] of Object.entries(entries))
    scenerySheets[townKey(key, snow)] = { ...scenerySheets[key]!, url };
