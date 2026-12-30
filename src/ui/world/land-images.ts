/** 封面預抓、換場和實際行走共用一份原圖。預抓不用先載入王國的繪製程式。 */
import { CAST } from '../../../assets/map/route-depth/thin.ts';
import { lowPlant } from '../../../assets/maps/turns/roadside.ts';
import { roadFile } from '../road/art.ts';
import { LandImages } from './district.ts';
import { loadImage } from './figures.ts';
import { loadSheet } from './sheet.ts';

// 地磚用一般載法。會做成立牌的樹石先在背景解碼，搬進顯示卡時少等一次。
export const landArt = new LandImages(k =>
  lowPlant(k) || /^(ground|range|span|drain|fork080)-|^(otter|footbridge|stone-bridge)$/.test(k)
    ? loadImage(roadFile(k)) : loadSheet(roadFile(k), CAST));
