import riceSacks from './rice-sacks.webp';
import grainBin from './grain-bin.webp';
import pallet from './pallet.webp';
import winnow from './winnow.webp';
import grainSpill from './grain-spill.webp';
import basket from './basket.webp';
import fern from './fern.webp';
import orchid from './orchid.webp';
import herbBundle from './herb-bundle.webp';
import persimmons from './persimmons.webp';
import quills from './quills.webp';
import tools from './tools.webp';

// foot 從圖頂往下量到物件落地處（乾香草取下緣），aspect 為圖寬除以圖高。
export const roomArt = {
  'rice-sacks': { url: riceSacks, foot: 0.94, aspect: 400 / 166 },
  'grain-bin': { url: grainBin, foot: 0.93, aspect: 360 / 372 },
  'pallet': { url: pallet, foot: 0.94, aspect: 400 / 180 },
  'winnow': { url: winnow, foot: 0.92, aspect: 400 / 261 },
  'grain-spill': { url: grainSpill, foot: 0.79, aspect: 400 / 81 },
  'basket': { url: basket, foot: 0.94, aspect: 400 / 374 },
  'fern': { url: fern, foot: 0.96, aspect: 400 / 387 },
  'orchid': { url: orchid, foot: 0.96, aspect: 369 / 400 },
  'herb-bundle': { url: herbBundle, foot: 0.98, aspect: 241 / 400 },
  'persimmons': { url: persimmons, foot: 0.84, aspect: 400 / 378 },
  'quills': { url: quills, foot: 0.92, aspect: 376 / 400 },
  'tools': { url: tools, foot: 0.95, aspect: 400 / 313 },
} as const;
