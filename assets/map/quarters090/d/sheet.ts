import type { Sheet } from '../../../../src/ui/world/props.ts';
import cottages from './cottages.webp';
import repair from './repair.webp';
import stacked from './stacked.webp';
import library from './library.webp';
import scribe from './scribe.webp';
import pass from './pass.webp';
import shaft from './shaft.webp';
import miners from './miners.webp';
import family from './family.webp';
import ladder from './ladder.webp';

export const houses: Record<string, Record<string, string>> = {
  'everlight-eastgate': { 'stacked-house': 'qd-stacked' },
  'everlight-oldwall': { 'wall-row-west': 'qd-cottages', 'wall-row-east': 'qd-repair' },
  'sealed-library': { library: 'qd-library', 'scribe-house': 'qd-scribe' },
  'pear-pass': { 'gate-tower': 'qd-pass' },
  'seven-wells': { 'mine-gate': 'qd-shaft', 'dirk-house': 'qd-family', 'row-house-a': 'qd-miners' },
};

export const art: Record<string, Sheet> = {
  'qd-stacked': {
    url: stacked, scale: .51, foot: 607/617,
    windows: [[-25, 43], [-25, 110], [-25, 167], [-24, 230], [33, 229]],
  },
  'qd-cottages': {
    url: cottages, scale: .53, foot: 373/380, chimney: [-68, 155],
    windows: [[-136, 50], [-63, 50], [-30, 50], [43, 50], [76, 50], [145, 50]],
  },
  'qd-repair': { url: repair, scale: .54, foot: 360/370 },
  // 主門位置比 8 格寬的書庫中心偏左半格。右側原有告示庫側門仍是獨立物件。
  'qd-library': {
    url: library, scale: .5, foot: 404/411,
    windows: [[-139, 35], [-92, 35], [19, 35], [-116, 76], [55, 76], [101, 76], [-94, 120], [-7, 120], [102, 120]],
  },
  'qd-scribe': { url: scribe, scale: .413, foot: 314/323, windows: [[-41, 51], [41, 51]] },
  'qd-pass': { url: pass, scale: .48, foot: 211/216 },
  'qd-shaft': { url: shaft, scale: .412, foot: 492/504, fire: [38, 69, 28] },
  'qd-miners': { url: miners, scale: .42, foot: 343/350, chimney: [-45, 136] },
  'qd-family': { url: family, scale: .42, foot: 383/393, chimney: [38, 157], windows: [[-39, 54], [37, 54]] },
};

export const props: Record<string, Sheet> = {
  'wall-ladder': { url: ladder, scale: .386, foot: 231/236 },
  'gargoyle-note': { url: ladder, scale: .47, foot: 231/236 },
};
