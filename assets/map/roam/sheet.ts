/** 每格寬高固定，腳線距格底五像素。tall 是整組最高一格的可見高度，cycle 是走完六格的地圖距離。 */
import decoyDuck from './decoy-duck.webp';
import weathercock from './weathercock.webp';
import curlFern from './curl-fern.webp';
import boundaryStone from './boundary-stone.webp';
import sledDeer from './sled-deer.webp';
import snowGauge from './snow-gauge.webp';
import lostPunt from './lost-punt.webp';
import bellWether from './bell-wether.webp';
import strayChart from './stray-chart.webp';
import lonePlough from './lone-plough.webp';
import capeWatcher from './cape-watcher.webp';
import blankSignpost from './blank-signpost.webp';
import stillWell from './still-well.webp';
import loosePaver from './loose-paver.webp';
import lostCourierHorse from './lost-courier-horse.webp';
import oldTreant from './old-treant.webp';
import strawGuard from './straw-guard.webp';
import stoneOx from './stone-ox.webp';
import cairnHound from './cairn-hound.webp';
import tornBanner from './torn-banner.webp';
import tankardImp from './tankard-imp.webp';
import bookworm from './bookworm.webp';
import netCrab from './net-crab.webp';
import windlessGriffin from './windless-griffin.webp';
import hollowArmor from './hollow-armor.webp';
import gateGargoyle from './gate-gargoyle.webp';
import barnacleKnight from './barnacle-knight.webp';

export const roamSheets = new Map<string, { url: string; w: number; h: number; tall: number; cycle: number }>([
  ['decoy-duck', { url: decoyDuck, w: 220, h: 168, tall: 153, cycle: 0.32 }],
  ['weathercock', { url: weathercock, w: 206, h: 180, tall: 166, cycle: 0.56 }],
  ['curl-fern', { url: curlFern, w: 148, h: 168, tall: 135, cycle: 0.56 }],
  ['boundary-stone', { url: boundaryStone, w: 142, h: 168, tall: 156, cycle: 0.56 }],
  ['sled-deer', { url: sledDeer, w: 340, h: 216, tall: 204, cycle: 0.59 }],
  ['snow-gauge', { url: snowGauge, w: 110, h: 264, tall: 230, cycle: 0.56 }],
  ['lost-punt', { url: lostPunt, w: 300, h: 180, tall: 169, cycle: 1.25 }],
  ['bell-wether', { url: bellWether, w: 210, h: 168, tall: 152, cycle: 0.54 }],
  ['stray-chart', { url: strayChart, w: 224, h: 204, tall: 192, cycle: 1.1 }],
  ['lone-plough', { url: lonePlough, w: 270, h: 180, tall: 168, cycle: 0.56 }],
  ['cape-watcher', { url: capeWatcher, w: 235, h: 276, tall: 245, cycle: 0.56 }],
  ['blank-signpost', { url: blankSignpost, w: 230, h: 300, tall: 252, cycle: 0.56 }],
  ['still-well', { url: stillWell, w: 205, h: 216, tall: 204, cycle: 0.56 }],
  ['loose-paver', { url: loosePaver, w: 200, h: 168, tall: 112, cycle: 0.56 }],
  ['lost-courier-horse', { url: lostCourierHorse, w: 320, h: 240, tall: 228, cycle: 0.71 }],
  ['old-treant', { url: oldTreant, w: 268, h: 288, tall: 276, cycle: 0.56 }],
  ['straw-guard', { url: strawGuard, w: 186, h: 240, tall: 228, cycle: 0.43 }],
  ['stone-ox', { url: stoneOx, w: 320, h: 216, tall: 204, cycle: 0.51 }],
  ['cairn-hound', { url: cairnHound, w: 248, h: 180, tall: 168, cycle: 0.64 }],
  ['torn-banner', { url: tornBanner, w: 220, h: 252, tall: 241, cycle: 0.56 }],
  ['tankard-imp', { url: tankardImp, w: 145, h: 168, tall: 156, cycle: 0.3 }],
  ['bookworm', { url: bookworm, w: 285, h: 216, tall: 183, cycle: 0.49 }],
  ['net-crab', { url: netCrab, w: 238, h: 168, tall: 150, cycle: 0.36 }],
  ['windless-griffin', { url: windlessGriffin, w: 290, h: 228, tall: 216, cycle: 0.61 }],
  ['hollow-armor', { url: hollowArmor, w: 210, h: 252, tall: 181, cycle: 0.56 }],
  ['gate-gargoyle', { url: gateGargoyle, w: 265, h: 252, tall: 220, cycle: 0.62 }],
  ['barnacle-knight', { url: barnacleKnight, w: 252, h: 252, tall: 207, cycle: 0.56 }],
]);
