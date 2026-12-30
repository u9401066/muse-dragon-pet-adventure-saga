import { forms, seasonalForms } from '../../../assets/maps/grounding/community.ts';
import { bridgeFiles } from '../../../assets/map/span080/bridge-art/sheet.ts';
import { forkFiles080 } from '../../../assets/map/span080/forks/sheet.ts';
import { drainFiles } from '../../../assets/map/span080/drain/sheet.ts';
import { yardArt } from './hinterland.ts';
import { riverArt } from './gorge.ts';
import { ledges } from './range.ts';
/** 五區與王畿的色調、樹石和要載的圖；不碰畫面，分包程式也讀 */
export interface Look { tint: readonly [number, number, number, number]; shade: string; light: string; road: string; dust: string; edge: string; water: string; trees: string[]; low: string[]; dense: number; lush: number }
/** 順序與 realm.ts 的 BIOMES 相同：雪嶺、古林、高原、舊河原、海岸、王畿田野 */
export const LOOK: readonly Look[] = [
  { tint: [142, 168, 191, 0.26], shade: '#455b77', light: '#fffdf1', road: '#d8d6c2', dust: '#f6faf4', edge: '#596879', water: '#5593a4', trees: ['fir-snow', 'snow-rock', 'fir-snow', 'fir', 'fir-snow'], low: ['rock-b', 'rock-a', 'reed'], dense: 0.62, lush: 0.35 },
  { tint: [22, 68, 46, 0.5], shade: '#122d22', light: '#c6cc63', road: '#83643c', dust: '#ecdb8b', edge: '#483a21', water: '#427f73', trees: ['camphor', 'fern-tree', 'cypress', 'taiwania', 'fern-tree', 'rain-tree'], low: ['tea', 'fern', 'fern', 'lily'], dense: 0.98, lush: 1 },
  { tint: [183, 119, 50, 0.5], shade: '#65462c', light: '#ffdd80', road: '#e3bc70', dust: '#ffe5ae', edge: '#6a4228', water: '#598a8e', trees: ['cypress', 'basalt', 'crag', 'fir'], low: ['reed', 'reed', 'reed', 'lily', 'rock-a'], dense: 0.26, lush: 0.9 },
  { tint: [127, 114, 62, 0.34], shade: '#354322', light: '#f1d774', road: '#bd7833', dust: '#f6d696', edge: '#694731', water: '#4c8381', trees: ['rain-tree', 'camphor', 'rain-tree', 'cypress'], low: ['tea', 'reed', 'lily', 'rock-a', 'fern'], dense: 0.46, lush: 0.8 },
  { tint: [255, 240, 188, 0.34], shade: '#886532', light: '#fff4ca', road: '#b47538', dust: '#fff0bd', edge: '#835838', water: '#22748a', trees: ['basalt', 'cypress', 'fern-tree', 'cypress', 'crag'], low: ['reed', 'fern', 'lily', 'rock-b'], dense: 0.3, lush: 0.45 },
  { tint: [132, 153, 55, 0.22], shade: '#48501a', light: '#edd371', road: '#c79a5e', dust: '#fff0c0', edge: '#5c4426', water: '#4c8a90', trees: ['camphor', 'cypress', 'rain-tree', 'fir', 'camphor'], low: ['fern', 'tea', 'reed', 'lily', 'rock-b'], dense: 0.4, lush: 0.85 },
];
export const winterCrowns = ['rain-tree-winter', 'camphor-winter',...seasonalForms];
export const LAND_ART = [...new Set([...Object.keys(bridgeFiles),...Object.keys(forkFiles080),...Object.keys(drainFiles),...ledges,...riverArt,...yardArt,'ground-litter','ground-humus',...forms,...winterCrowns,'banyan','red-cypress','juniper','ground-grass', 'ground-snow', 'ground-dirt', 'ground-cobble', 'footbridge', 'stone-bridge', 'otter', 'prop-sheep-gray', ...LOOK.flatMap((l) => [...l.trees, ...l.low])])];

