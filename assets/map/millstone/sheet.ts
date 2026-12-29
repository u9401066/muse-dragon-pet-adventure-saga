/** 換季只換原畫，兩版共用尺寸、腳點與窗光。未列的沿用登記圖。 */
import camphor from './camphor-winter.webp';
import fir from './fir-snow-bare.webp';
import rock from './snow-rock-bare.webp';
import shale from '../horizon/shale-bare.webp';
import pine from '../horizon/pine-bare.webp';
import stores from './stores-bare.webp';
import count from '../quarters090/c/count-bare.webp';
import prints from '../quarters090/c/prints-bare.webp';
import cellar from '../quarters090/c/cellar-bare.webp';
import bunk from '../quarters090/c/bunk-bare.webp';
import cottage from '../streets/snow/cottage-bare.webp';
import hut from '../streets/snow/hut-bare.webp';
import lodge from '../streets/snow/lodge-bare.webp';

export const clearTown: Readonly<Record<string, string>> = {
  'town-fir-snow': fir, 'town-snow-rock': rock, 'town-shale': shale, 'town-pine': pine,
  'town-stores': stores, 'town-qc-count': count, 'town-qc-prints': prints,
  'town-qc-cellar': cellar, 'town-qc-bunk': bunk,
  'street-snow-cottage': cottage, 'street-snow-hut': hut, 'street-snow-lodge': lodge,
};
export const snowyTown: Readonly<Record<string, string>> = { 'town-camphor': camphor };
