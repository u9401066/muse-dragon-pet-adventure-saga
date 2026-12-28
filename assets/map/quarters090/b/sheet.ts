import type { Sheet } from '../../../../src/ui/world/props.ts';

import belfry from './belfry.webp';
import beacon from './beacon.webp';
import blue from './blue.webp';
import balance from './balance.webp';
import carter from './carter.webp';
import paperMill from './paper-mill.webp';
import winterMill from './winter-mill.webp';
import cellar from './cellar.webp';
import windowWell from './window.webp';
import hide from './hide.webp';
import paper from './paper.webp';

export const houses: Record<string, Record<string, string>> = {
  greyford: {
    'bell-tower7': 'qb-belfry', 'lamp-tower': 'qb-beacon',
    'blue-house': 'qb-blue', 'first-mill': 'qb-winter-mill',
  },
  'north-store': { 'scale-tower': 'qb-balance', 'carter-house': 'qb-carter' },
  'scale-tower': { 'tower-door': 'qb-balance' },
  'parchment-mill': { cellar: 'qb-cellar', 'paper-mill': 'qb-paper-mill' },
};

// 光源以門檻中央為原點，單位是世界像素。灰渡的鈴樓只剩繩結，火在另一座燈臺。
export const art: Record<string, Sheet> = {
  'qb-belfry': { url: belfry, scale: .47, foot: 405/420 },
  'qb-beacon': { url: beacon, scale: .46, foot: 404/420, fire: [0, 102, 56] },
  'qb-blue': {
    url: blue, scale: .46, foot: 388/400, chimney: [44, 147],
    windows: [[-41, 43], [41, 43], [1, 92]],
  },
  'qb-balance': { url: balance, scale: .55, foot: 397/414 },
  'qb-carter': { url: carter, scale: .49, foot: 370/394, chimney: [-55, 126], windows: [[-48, 42]] },
  // 紙坊的門在左起第三格。含右側透明留白，門軸距圖心 +51 × .414 ≈ 21 像素，與門格中心相差約 3 像素。
  'qb-paper-mill': { url: paperMill, scale: .414, foot: 540/554, windows: [[-20, 32], [57, 32]] },
  'qb-winter-mill': {
    url: winterMill, scale: .414, foot: 590/598, chimney: [-65, 98],
    windows: [[-76, 32], [11, 33], [-31, 68]],
  },
  'qb-cellar': { url: cellar, scale: .39, foot: .97 },
};

export const props: Record<string, Sheet> = {
  'drying-shed': { url: hide, scale: .37, foot: .97 },
  'drying-frame': { url: paper, scale: .41, foot: .963 },
  'cellar-window': { url: windowWell, scale: .38, foot: .94, windows: [[2, 13]] },
};
