import type { Sheet } from '../../../../src/ui/world/props.ts';

import cooper from './cooper.webp';
import firewood from './firewood.webp';
import market from './market.webp';
import count from './count.webp';
import prints from './prints.webp';
import cellar from './cellar.webp';
import bunk from './bunk.webp';
import tower from './tower.webp';
import boat from './boat.webp';
import dark from './great-dark.webp';
import lit from './great-lit.webp';

// 只有能走進去的四格開門。沒門格的空倉和星塔兩戶人家都關著門。
export const houses: Record<string, Record<string, string>> = {
  'silent-granary': {
    'bin-2': 'qc-count', 'bin-3': 'qc-prints', 'bin-5': 'qc-cellar', 'bin-6': 'qc-bunk',
  },
  'star-tower': {
    'barrel-shop': 'qc-cooper', 'fire-hut': 'qc-firewood', 'market-house': 'qc-market',
  },
};

export const art: Record<string, Sheet> = {
  'qc-cooper': { url: cooper, scale: .321, foot: .982, chimney: [-29, 140], windows: [[-34, 37], [37, 37]] },
  'qc-firewood': { url: firewood, scale: .35, foot: .99, chimney: [-40, 154], windows: [[0, 85]] },
  'qc-market': { url: market, scale: .342, foot: .986, chimney: [38, 147], windows: [[-38, 39], [40, 39]] },
  'qc-count': { url: count, scale: .39, foot: .978 },
  'qc-prints': { url: prints, scale: .39, foot: .978 },
  'qc-cellar': { url: cellar, scale: .39, foot: .974 },
  'qc-bunk': { url: bunk, scale: .39, foot: .978 },
  'qc-tide-dark': { url: tower, scale: .55, foot: .989 },
  // 燈盞與燈芯共用同一基線，僅點燈後才有暖光。
  'qc-great-dark': { url: dark, scale: .24, foot: .993 },
  'qc-great-lit': { url: lit, scale: .24, foot: .993, fire: [0, 52, 28] },
};

export const props: Record<string, Sheet> = {
  'small-boat': { url: boat, scale: .34, foot: .944 },
};
