import { PER_METER } from '../../map/scale.ts';
import { size, geo } from '../../../src/content/maps/kingdom.json';

// 離開城門時最多回到城鎮的 1:1 尺標，寬螢幕多看一段路。小螢幕仍能拉遠。
export const lens = (width:number,height:number) =>
  Math.max(.66,Math.min(1,width/340,(height-150)/545));

// 只提高地面筆畫的取樣數。保留兩個世界像素的出血，1.5 倍時正好是三個實體像素。
// 不跟著鏡頭縮放重做。低記憶體裝置沿用原圖量，其餘最多 774²，避免整批改畫 1032²。
export const groundDensity = (dpr: number, memoryGB?: number) =>
  dpr >= 1.5 && (memoryGB === undefined || memoryGB > 2) ? 1.5 : 1;
export const span = (meters:number) => meters * PER_METER;
export const atlasFraction = (km:number) => km / (size[0]! * geo.kmPerUnit);

// 量到門拱內緣的原圖高度。一般門約二公尺，倉門、船廠及坑口留給推車出入。
const portals:Record<string, [number,number]> = {
  mill:[214,1.9], stores:[131,2.65], ivyinn:[186,1.96], binder:[190,1.98], academy:[72,2.1],
  beacon:[87,2], 'bld-stable':[261,2.65], dome:[104,1.98], 'bld-old-beacon':[230,1.96],
  quayinn:[188,2], fisher:[100,2], shipyard:[194,3.85], mine:[205,3.65],
  'tower-scale':[116,2.16], 'tower-book':[100,2.02], 'tower-star':[101,2.04],
  'tower-road':[132,1.94], 'tower-tide':[139.5,1.96],
};
// 其餘按外框高度標定，原圖長寬比保持不變。
const heights:Record<string,number> = {
  'prop-signpost':1.65, 'prop-cart':1.43, 'prop-dorn-cart':1.4, 'prop-fishrack':1.53,
  'prop-lamp-lit':2.42,'prop-haystack':1.65, 'prop-sheep-gray':1.02,'prop-stone-wall':1.26,
  'prop-driftwood':1.13,'prop-crate':.82,'prop-anchor':1.48, 'prop-net':1.54,
  'prop-bell':1.25,'prop-big-scale':1.48,'prop-dead-tree':4.5,
  'prop-well':2.38, 'prop-milestone':1.1,  'prop-boat-hull':3.1,
  'prop-letter-bag':.66,
  roots:1.58,'night-heron':.78,pots:.86,camphor:6.9,'fern-tree':4.3,tea:1.25,cypress:6.7,
  basalt:3.4,crag:4.5,reed:1,rope:1.05,logs:1.19,grain:1.32,'snow-rock':3.25,
  'fir-snow':6.35,'rain-tree':6.1,fern:.86,lily:.86,taiwania:7.9,
};
export function objectScale(id:string,height:number) {
  const door=portals[id];
  return door?span(door[1])/door[0]:span(heights[id]!)/height;
}

type Stop = [main:string,left:string,right:string,back:string];
export const stops:Stop[][]=[
  [['mill','grain','prop-cart','camphor'],['mine','logs','prop-dorn-cart','snow-rock'],['stores','prop-crate','grain','fir-snow'],['tower-scale','prop-big-scale','snow-rock','fir-snow']],
  [['ivyinn','pots','prop-cart','rain-tree'],['binder','logs','pots','camphor'],['academy','prop-lamp-lit','fern','taiwania'],['tower-book','fern','prop-lamp-lit','cypress']],
  [['beacon','prop-bell','prop-stone-wall','crag'],['bld-stable','prop-haystack','prop-sheep-gray','cypress'],['dome','logs','snow-rock','fir-snow'],['tower-star','prop-stone-wall','prop-lamp-lit','crag']],
  [['bld-old-beacon','prop-signpost','prop-cart','prop-dead-tree'],['quayinn','rope','prop-anchor','rain-tree'],['prop-stone-wall','prop-driftwood','prop-milestone','prop-dead-tree'],['tower-road','prop-cart','prop-milestone','cypress']],
  [['fisher','prop-net','prop-fishrack','fern-tree'],['shipyard','prop-anchor','rope','crag'],['basalt','prop-driftwood','prop-anchor','crag'],['tower-tide','prop-net','rope','basalt']],
];
export const sites=[
  'mill logs prop-crate prop-dorn-cart prop-milestone prop-sheep-gray grain snow-rock prop-bell tower-scale',
  'roots ivyinn night-heron pots camphor fern-tree tea rain-tree binder prop-letter-bag',
  'beacon basalt fern-tree pots reed rope crag taiwania crag prop-bell',
  'bld-old-beacon prop-signpost prop-boat-hull prop-anchor prop-cart prop-driftwood prop-well prop-stone-wall prop-milestone tower-road',
  'prop-crate shipyard pots prop-boat-hull prop-bell prop-signpost basalt prop-net prop-anchor tower-tide',
].map(s=>s.split(' '));
