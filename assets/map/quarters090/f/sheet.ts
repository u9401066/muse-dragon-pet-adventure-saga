import type { Sheet } from '../../../../src/ui/world/props.ts';
import pears from './pears.webp';
import openPears from './pears-open.webp';
import socks from './socks.webp';
import barrels from './barrels.webp';
import chairs from './chairs.webp';
import bowls from './bowls.webp';
import cheese from './cheese.webp';
import crook from './crook.webp';
import boots from './boots.webp';
import yarn from './yarn.webp';
import counter from './counter.webp';
import weigh from './weigh.webp';
import soup from './soup.webp';
import wool from './wool.webp';
import trough from './trough.webp';
import rope from './rope.webp';
import side from './mill-side.webp';
import cobbler from './cobbler.webp';
import cords from './cords.webp';
import steps from './steps.webp';

export const houses: Record<string, Record<string, string>> = {
  'late-pear': {
    'opal-house': 'qf-pears', 'conrad-house': 'qf-socks', 'cooper-house': 'qf-barrels',
    'weaver-house': 'qf-chairs', 'potter-house': 'qf-bowls',
  },
  'cloud-pasture': {
    'house-cheese': 'qf-cheese', 'barken-house': 'qf-crook',
    'house-kids': 'qf-boots', 'house-weaver': 'qf-yarn',
  },
  'scale-tower': { 'side-stair': 'qf-counter', 'weigh-shed': 'qf-weigh', 'soup-shed': 'qf-soup' },
  'road-tower': { 'boot-shop': 'qf-cobbler', 'store-house': 'qf-cords' },
  millstone: { 'mill-door': 'qf-mill-side' },
};

// 每戶的基準取門檻或棚柱底。門前擺的籃子、木桶和椅子均留在三格屋寬內。
export const art: Record<string, Sheet> = {
  'qf-pears': { url: pears, scale: .44, foot: 354/366 },
  'qf-pears-open': { url: openPears, scale: .44, foot: 354/366 },
  'qf-socks': { url: socks, scale: .447, foot: 394/408, windows: [[-40, 44], [40, 44], [0, 99]] },
  'qf-barrels': { url: barrels, scale: .44, foot: 354/366 },
  'qf-chairs': { url: chairs, scale: .44, foot: 328/338 },
  'qf-bowls': { url: bowls, scale: .44, foot: 332/341 },
  'qf-cheese': { url: cheese, scale: .44, foot: 331/341 },
  'qf-crook': { url: crook, scale: .44, foot: 370/382, windows: [[-39, 48], [42, 48]], chimney: [-42, 128] },
  'qf-boots': { url: boots, scale: .44, foot: 367/379 },
  'qf-yarn': { url: yarn, scale: .44, foot: 359/372 },
  'qf-counter': { url: counter, scale: .436, foot: 415/425, windows: [[-25, 91], [33, 91]], chimney: [-43, 160] },
  'qf-weigh': { url: weigh, scale: .44, foot: 329/338 },
  'qf-soup': { url: soup, scale: .44, foot: 314/330, fire: [0, 14, 40] },
  'qf-cobbler': { url: cobbler, scale: .413, foot: 421/434 },
  'qf-cords': { url: cords, scale: .44, foot: 339/350 },
  // 只在磨坊修好之後出現。門檻連到水車後方，階梯落在原門格南緣。
  'qf-mill-side': { url: side, scale: .418, foot: 423/437 },
};

export const props: Record<string, Sheet> = {
  'wool-stall': { url: wool, scale: .407, foot: 330/342 },
  'sheep-trough': { url: trough, scale: .33, foot: 188/204 },
  'road-block': { url: rope, scale: .34, foot: 297/315 },
  // 村口的門仍在原互動格。石階上緣貼住宅門檻，保留前方站位。
  'opal-door': { url: steps, scale: .33, foot: .965 },
};
