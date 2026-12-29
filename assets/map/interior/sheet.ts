import hook from './hook.webp';
import shelfEmpty from './empty-shelf.webp';
import rolled from './rolled.webp';
import bunk from './bunk.webp';
import iron from './iron.webp';
import mugs from './mugs.webp';
import signs from './signs.webp';
import boats from './boats.webp';
import type { Sheet } from '../../../src/ui/world/props.ts';
import heavy from './heavy-chime.webp';
import small from '../traces/small-bell-board.webp';
import bell from '../prop-bell.webp';
import ribbon from './bound-chime.webp';
import flag from './pennant.webp';
import table from './tea-table.webp';
import cold from './hearth-cold.webp';
import desk from './reading-desk.webp';
import stove from './galley-stove.webp';
import tub from './laundry-tub.webp';
import robes from './robes.webp';
import cargo from './cargo.webp';
import barrels from './tubs.webp';
import shelf from '../in-bookshelf.webp';
import blanket from './bedroll.webp';

// 旗面飄向右側，旗桿落在互動圈中央。帽架由地面提到窗臺高度。
export const indoorOffsets: Record<string,[number,number]> = { 'top-flag':[19,0], 'quiet-window':[0,-86] };
export const borrowFire = 'q4-borrowed-embers';
export const boundBell = 'chime-11';
const smallBell = { url:small, scale:.21 };
const tiled = { url:bell, scale:.18 };
const heavyBell = { url:heavy, scale:.208 };
/** 沿用地圖的占格，圖檔預設是遊戲顯示大小的四倍。 */
export const indoorProps: Record<string, Sheet> = {
  'detail-cabin-hook': { url:hook },
  'detail-cabin-shelf': { url:mugs },
  'detail-cabin-bunk': { url:bunk },
  'detail-galley-bunk': { url:bunk },
  'detail-laundry-fire': { url:iron, fire:[0,20,96] },
  'detail-store-signs': { url:signs },
  'detail-store-lamps': { url:boats },
  'detail-quiet-bed': { url:rolled },
  'detail-quiet-shelf': { url:shelfEmpty },
  'detail-quiet-hearth': { url:cold },
  'detail-guest-hearth': { url:cold },
  'detail-great-desk': { url:desk },
  'detail-galley-stove': { url:stove, fire:[0,20,114] },
  'detail-log-shelf': { url:shelf },
  'detail-three-tubs': { url:barrels },
  'detail-store-rope': { url:cargo, scale:.17 },
  'detail-laundry-tub': { url:tub, scale:.28 },
  'detail-robe-pile': { url:robes },
  'detail-sleep-straw': { url:blanket },
  'detail-top-table': { url:table },
  'detail-top-flag': { url:flag },
  // 第二、五、八個遇到小風便響，第七個最重。第十一個的木架獨立，解開布條後仍在。
  'detail-chime-1': heavyBell,
  'detail-chime-2': smallBell,
  'detail-chime-3': tiled,
  'detail-chime-4': heavyBell,
  'detail-chime-5': smallBell,
  'detail-chime-6': tiled,
  'detail-chime-7': { url:heavy },
  'detail-chime-8': smallBell,
  'detail-chime-9': tiled,
  'detail-chime-10': { url:small, scale:.24 },
  ['detail-'+boundBell]: { url:ribbon },
  'detail-chime-12': heavyBell,
};
