import coop from '../os-coop.webp';
import bare from '../os-coop-bare.webp';
import cage from '../qb-cage.webp';
import singing from '../qb-cage-singing.webp';
import vent from '../qb-vent.webp';
import clear from '../qb-vent-clear.webp';
import gauge from '../cl-gauge.webp';
import board from '../ss-board.webp';
import mud from './burping-mud.webp';
import bowls from './row-of-bowls.webp';

// 物件的 id 決定圖案，換掉借圖也不會改到別人的木箱和麥堆。
// 礦村的兩組前後圖共用底座，讓孩子自己發現羽毛與竹簾。
export const props055 = {
  'detail-os-coop': { url: coop },
  'detail-os-coop-bare': { url: bare },
  'detail-qb-cage': { url: cage },
  'detail-qb-cage-singing': { url: singing },
  'detail-qb-vent': { url: vent },
  'detail-qb-vent-clear': { url: clear },
  'detail-cl-gauge': { url: gauge },
  'detail-ss-board': { url: board },
  'detail-tr-r-row-of-bowls': { url: bowls },
  'detail-tr-r-twenty-steps': { url: mud },
};
