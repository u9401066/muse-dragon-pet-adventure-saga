/** 石磨鎮小地圖。圖檔代號與地圖物件 ID 分開，對照目前的 sprite 名稱。 */
import type { Sheet } from '../../src/ui/world/props.ts';
import player from './player.webp';
import playerSide from './player-side.webp';
import playerBack from './player-back.webp';
import dragon from './dragon.webp';
import dragonSide from './dragon-side.webp';
import dragonBack from './dragon-back.webp';
import juvenile from './juvenile.webp';
import juvenileSide from './juvenile-side.webp';
import juvenileBack from './juvenile-back.webp';
import thomas from './npc-thomas.webp';
import rose from './npc-rose.webp';
import boy from './npc-bram.webp';
import bart from './npc-bart.webp';
import glenn from './npc-glenn.webp';
import mira from './npc-mira.webp';
import finn from './npc-finn.webp';
import dirt from './ground-dirt.webp';
import flag from './ground-stone.webp';
import plank from './ground-plank.webp';
import cobble from './ground-cobble.webp';
import house1 from './house-b.webp';
import house2 from './house-c.webp';
import mill from './mill.webp';
import granary from './granary.webp';
import tree1 from './tree-oak-1.webp';
import tree2 from './tree-oak-2.webp';
import tree3 from './tree-oak-3.webp';
import pine from './tree-pine.webp';
import birch from './tree-birch.webp';
import rockA from './rock-a.webp';
import rockB from './rock-b.webp';
import sign from './prop-signpost.webp';
import lamp from './prop-lamp.webp';
import lit from './prop-lamp-lit.webp';
import chest from './prop-chest.webp';
import opened from './prop-chest-open.webp';
import barrel from './prop-barrel.webp';
import desk from './in-desk.webp';
import sacks from './in-sacks.webp';
import ladder from './in-ladder.webp';
import table from './in-table.webp';
import hearth from './in-hearth.webp';
import bed from './in-bed.webp';

// 以可見角色高度定比例，512 × 768 畫布頂端的透明空白不能算進身高。
const actors: Record<string,string> = {
  player, 'player-side': playerSide, 'player-back': playerBack,
  dragon, 'dragon-side': dragonSide, 'dragon-back': dragonBack,
  juvenile, 'juvenile-side': juvenileSide, 'juvenile-back': juvenileBack,
  thomas, rose, boy, bart, glenn, mira, finn,
};
export const FOOT = 722 / 768;
export const actorScale = (size = 64) => 0.25 * size / 64;
export const companion = (big: number) => big > 1 ? 'juvenile' : 'dragon';
export const townSheets: Record<string, Sheet> = {
  ...Object.fromEntries(Object.entries(actors).map(([key,url]) => [key,{ url, foot: FOOT, scale: actorScale() }])),
  'ground-dirt': { url: dirt }, 'ground-cobble': { url: cobble }, 'ground-flag': { url: flag }, 'ground-plank': { url: plank },
  'house-1': { url: house1 }, 'house-2': { url: house2 }, mill: { url: mill }, granary: { url: granary },
  'tree-oak-1': { url: tree1 }, 'tree-oak-2': { url: tree2 }, 'tree-oak-3': { url: tree3 },
  'tree-birch-1': { url: birch }, 'tree-birch-2': { url: birch }, 'tree-birch-3': { url: birch },
  'tree-pine-1': { url: pine }, 'tree-pine-2': { url: pine }, 'tree-pine-3': { url: pine },
  'rock-1': { url: rockA }, 'rock-2': { url: rockB }, 'rock-3': { url: rockA },
  sign: { url: sign }, lamp: { url: lamp }, 'lamp-lit': { url: lit, fire: [0,56,110] },
  chest: { url: chest }, 'chest-open': { url: opened }, barrel: { url: barrel },
  desk: { url: desk }, sacks: { url: sacks }, ladder: { url: ladder }, table: { url: table },
  bed: { url: bed }, hearth: { url: hearth, fire: [0,15,190] },
};
