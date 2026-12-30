import { woodlandArt } from '../../../assets/map/woodland/sheet.ts';
import { bridgeFiles } from '../../../assets/map/span080/bridge-art/sheet.ts';
import { forkFiles080 } from '../../../assets/map/span080/forks/sheet.ts';
import { drainFiles } from '../../../assets/map/span080/drain/sheet.ts';
import camphorWinter from '../../../assets/map/millstone/camphor-winter.webp';
import winterCrown from '../../../assets/map/millstone/rain-tree-winter.webp';
import banyan from '../../../assets/map/millstone/banyan.webp';
import cedar from '../../../assets/map/millstone/red-cypress.webp';
import juniper from '../../../assets/map/millstone/juniper.webp';
import bar from '../../../assets/map/relief080/point-bar.webp';
import cut from '../../../assets/map/relief080/cut-bank.webp';
import rangespring from '../../../assets/map/relief080/spring.webp';
import rangewall from '../../../assets/map/relief080/wall.webp';
import rangesilt from '../../../assets/map/relief080/silt.webp';
import rangegravel from '../../../assets/map/relief080/gravel.webp';
import rangecascade from '../../../assets/map/relief080/cascade.webp';
import rangesnow from '../../../assets/map/relief080/snow.webp';
import rangeslate from '../../../assets/map/relief080/slate.webp';
import rangeforest from '../../../assets/map/relief080/forest.webp';
import rangeochre from '../../../assets/map/relief080/ochre.webp';
import footbridge from '../../../assets/map/crossings070/timber.webp';
/** 長路要用的圖。人物走路圖用小地圖的立牌；路口地標放進 assets/ref/expedition/ 就會自動登記 */
import { sites, stops } from '../../../assets/maps/expedition/scale.ts';
import { LANDMARK, ROAD } from '../art-list.ts';
import { loadImage } from '../world/figures.ts';
import { roadImages } from '../../../assets/runtime/road.ts';
import { SHEETS, suitSheets } from '../world/props.ts';
import basalt from '../../../assets/maps/depth/basalt.webp';
import fir from '../../../assets/maps/depth/fir.webp';
import stoneBridge from '../../../assets/maps/depth/stone-bridge.webp';
import ropeBridge from '../../../assets/maps/depth/rope-bridge.webp';
import boatSide from '../../../assets/maps/life/boat-side.webp';
import whale from '../../../assets/maps/life/whale.webp';
import groundCobble from '../../../assets/map/ground-cobble.webp';
import groundGrass from '../../../assets/map/ground-grass.webp';
import groundSnow from '../../../assets/map/ground-snow.webp';
import groundDirt from '../../../assets/map/ground-dirt.webp';
import rockA from '../../../assets/map/rock-a.webp';
import rockB from '../../../assets/map/rock-b.webp';
import bldOldBeacon from '../../../assets/map/bld-old-beacon.webp';
import bldStable from '../../../assets/map/bld-stable.webp';
import propCart from '../../../assets/map/prop-cart.webp';
import propDornCart from '../../../assets/map/prop-dorn-cart.webp';
import propFishrack from '../../../assets/map/prop-fishrack.webp';
import propLampLit from '../../../assets/map/prop-lamp-lit.webp';
import propSignpost from '../../../assets/map/prop-signpost.webp';
import propHaystack from '../../../assets/map/prop-haystack.webp';
import propSheepGray from '../../../assets/map/prop-sheep-gray.webp';
import propStoneWall from '../../../assets/map/prop-stone-wall.webp';
import propDriftwood from '../../../assets/map/prop-driftwood.webp';
import propCrate from '../../../assets/map/prop-crate.webp';
import propAnchor from '../../../assets/map/prop-anchor.webp';
import propNet from '../../../assets/map/prop-net.webp';
import propBell from '../../../assets/map/prop-bell.webp';
import propBigScale from '../../../assets/map/prop-big-scale.webp';
import propDeadTree from '../../../assets/map/prop-dead-tree.webp';
import propWell from '../../../assets/map/prop-well.webp';
import propMilestone from '../../../assets/map/prop-milestone.webp';
import propBoatHull from '../../../assets/map/prop-boat-hull.webp';
import propLetterBag from '../../../assets/map/prop-letter-bag.webp';
import academy from '../../../assets/map/millstone/academy.webp';
import bankA from '../../../assets/map/millstone/bank-a.webp';
import bankB from '../../../assets/map/millstone/bank-b.webp';
import beacon from '../../../assets/map/millstone/beacon.webp';
import binder from '../../../assets/map/millstone/binder.webp';
import camphor from '../../../assets/map/millstone/camphor.webp';
import crag from '../../../assets/map/millstone/crag.webp';
import cypress from '../../../assets/map/millstone/cypress.webp';
import dome from '../../../assets/map/millstone/dome.webp';
import fern from '../../../assets/map/millstone/fern.webp';
import fernTree from '../../../assets/map/millstone/fern-tree.webp';
import firSnow from '../../../assets/map/millstone/fir-snow.webp';
import fisher from '../../../assets/map/millstone/fisher.webp';
import grain from '../../../assets/map/millstone/grain.webp';
import wheatTerrace from '../../../assets/maps/route-land/wheat-terrace.webp';
import ivyinn from '../../../assets/map/millstone/ivyinn.webp';
import leopardCat from '../../../assets/map/millstone/leopard-cat.webp';
import lily from '../../../assets/map/millstone/lily.webp';
import logs from '../../../assets/map/millstone/logs.webp';
import mill from '../../../assets/map/millstone/mill.webp';
import nightHeron from '../../../assets/map/millstone/night-heron.webp';
import otter from '../../../assets/map/millstone/otter.webp';
import pots from '../../../assets/map/millstone/pots.webp';
import quayinn from '../../../assets/map/millstone/quayinn.webp';
import rainTree from '../../../assets/map/millstone/rain-tree.webp';
import reed from '../../../assets/map/millstone/reed.webp';
import roots from '../../../assets/map/millstone/roots.webp';
import rope from '../../../assets/map/millstone/rope.webp';
import shipyard from '../../../assets/map/millstone/shipyard.webp';
import snowRock from '../../../assets/map/millstone/snow-rock.webp';
import stores from '../../../assets/map/millstone/stores.webp';
import taiwania from '../../../assets/map/millstone/taiwania.webp';
import tea from '../../../assets/map/millstone/tea.webp';
import tideline from '../../../assets/map/millstone/tideline.webp';

const FILES: Readonly<Record<string, string>> = {
  'wheat-terrace': wheatTerrace,
  ...woodlandArt, ...bridgeFiles, ...drainFiles, ...forkFiles080,
  'camphor-winter': camphorWinter, banyan, 'red-cypress':cedar, juniper,
  'range-bar':bar, 'range-cut':cut,
  'range-spring':rangespring, 'range-wall':rangewall, 'range-cascade':rangecascade, 'range-gravel':rangegravel, 'range-silt':rangesilt,
  'range-snow':rangesnow, 'range-slate':rangeslate, 'range-forest':rangeforest, 'range-ochre':rangeochre,
  footbridge, basalt, fir, 'stone-bridge': stoneBridge, 'rope-bridge': ropeBridge, 'boat-side': boatSide, whale, 'ground-cobble': groundCobble, 'ground-grass': groundGrass, 'ground-snow': groundSnow, 'ground-dirt': groundDirt, 'rock-a': rockA, 'rock-b': rockB, 'bld-old-beacon': bldOldBeacon, 'bld-stable': bldStable, 'prop-cart': propCart, 'prop-dorn-cart': propDornCart, 'prop-fishrack': propFishrack, 'prop-lamp-lit': propLampLit, 'prop-signpost': propSignpost, 'prop-haystack': propHaystack, 'prop-sheep-gray': propSheepGray, 'prop-stone-wall': propStoneWall, 'prop-driftwood': propDriftwood, 'prop-crate': propCrate, 'prop-anchor': propAnchor, 'prop-net': propNet, 'prop-bell': propBell, 'prop-big-scale': propBigScale, 'prop-dead-tree': propDeadTree, 'prop-well': propWell, 'prop-milestone': propMilestone, 'prop-boat-hull': propBoatHull, 'prop-letter-bag': propLetterBag, academy, 'bank-a': bankA, 'bank-b': bankB, beacon, binder, camphor, crag, cypress, dome, fern, 'fern-tree': fernTree, 'fir-snow': firSnow, fisher, grain, ivyinn, 'leopard-cat': leopardCat, lily, logs, mill, 'night-heron': nightHeron, otter, pots, quayinn, 'rain-tree': rainTree, 'rain-tree-winter': winterCrown, reed, roots, rope, shipyard, 'snow-rock': snowRock, stores, taiwania, tea, tideline,
  ...ROAD, ...LANDMARK,
};
/** 每一區的樹石、花草、橋與水邊的生物，和 terrain.ts 的地貌一致 */
const LAND: readonly string[] = [
  'ground-grass ground-snow fir-snow snow-rock fir camphor cypress rain-tree crag rock-a rock-b reed fern tea lily rope-bridge',
  'ground-grass camphor fern-tree cypress taiwania rain-tree crag tea fern lily rock-a rock-b stone-bridge night-heron leopard-cat',
  'ground-grass cypress basalt crag fir reed lily rock-a rock-b rope-bridge',
  'ground-grass rain-tree camphor cypress crag tea reed lily rock-a rock-b fern stone-bridge bank-a bank-b night-heron leopard-cat boat-side otter',
  'basalt cypress fern-tree crag reed fern lily rock-a rock-b rope-bridge tideline boat-side otter whale',
];
/** 路口地標的代號，例如銀脊山脈第三個路口是 r1-03 */
export const landmark = (region: number, fork: number): string => `r${region + 1}-${String(fork + 1).padStart(2, '0')}`;
export const landmarkOf = (region: number, fork: number): string => (FILES[landmark(region, fork)] ? landmark(region, fork) : sites[region]![fork]!);
export const roadKeys = (region: number): string[] => [...new Set(['ground-dirt', 'ground-cobble', 'prop-signpost', ...(region === 4 ? ['prop-lamp-lit'] : []), ...LAND[region]!.split(' '), ...stops[region]!.flat(), ...sites[region]!.map((_, i) => landmarkOf(region, i))])];
export const roadFile = (key: string): string => FILES[key]!;

export type Art = Record<string, HTMLImageElement>;
const PARTY = ['player', 'sylvie', 'dragon', 'juvenile'].flatMap((k) => ['', '-side', '-back'].map((v) => k + v));
/** 希爾薇換上的行裝；讀不到時沿用平常的盔甲 */
export async function roadSuit(suit: string, art: Art): Promise<void> {
  await Promise.all(suitSheets(suit).filter((k) => !art[k]).map(async (k) => { const img = await loadImage(SHEETS[k]!.url).catch(() => null); if (img) art[k] = img; }));
}
/** 地面、驛站本體、路標、十個故事地標與隊伍要齊，花草等配景可以稍後再試。 */
export async function roadArt(region: number): Promise<Art> {
  const required = new Set(['ground-dirt', 'ground-cobble', 'prop-signpost', ...PARTY,
    ...stops[region]!.map(([station]) => station), ...sites[region]!.map((_, i) => landmarkOf(region, i))]);
  return roadImages.enter(region, [
    ...roadKeys(region).map(k => [k, roadFile(k)] as const),
    ...PARTY.map(k => [k, SHEETS[k]!.url] as const),
  ], required, loadImage);
}
