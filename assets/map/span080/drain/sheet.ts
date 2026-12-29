import slate from './slate.webp';
import limestone from './limestone.webp';
import cypress from './cypress.webp';
import cobble from './cobble.webp';
import basalt from './basalt.webp';
import cedar from './cedar.webp';
import sandstone from './sandstone.webp';
import granite from './granite.webp';
import banks from './banks.webp';

// 同一幅圖上方 256×64 是近側涵口，下方 256×40 是遠側壓頂。水面沿用當地溪色。
export const drainFiles: Readonly<Record<string, string>> = {
  'drain-slate': slate, 'drain-limestone': limestone, 'drain-cypress': cypress,
  'drain-cobble': cobble, 'drain-basalt': basalt, 'drain-cedar': cedar,
  'drain-sandstone': sandstone, 'drain-granite': granite, 'drain-banks': banks,
};

// 正面圖上實量，雙孔從左孔外緣算到右孔外緣，包含中墩。
export const apertures = {
  slate: .25, limestone: .24, cypress: .32, cobble: .25, basalt: .24, cedar: .24,
  sandstone: .49, granite: .5,
};
export const bankCell = {
  shale: 0, pebble: 1, lava: 2, honeycomb: 3,
  fern: 4, plume: 5, nest: 6, rush: 7,
  drift: 8, leaves: 9, violet: 10, daisy: 11,
};
type Bank = keyof typeof bankCell;
type Drain = readonly [wall: keyof typeof apertures, near: Bank, far: Bank, side: -1 | 1, edge?: 'grass' | 'quay' | 'ruin'];

// 依 bridges.json 的 culverts 原序。末欄標出草原、渡頭和廢路，兩岸植被各自選取。
// side 是近側草石在涵口哪一頭，遠側在另一頭。相連路段的石材可沿用，堆積物隨地勢變化。
export const drains: readonly Drain[] = [
  ['sandstone', 'nest', 'leaves', 1],  // 01 第五號路，南溪林下
  ['granite', 'shale', 'plume', -1],   // 02 銀脊大道，石磨溪支谷
  ['sandstone', 'violet', 'rush', 1],  // 03 晚梨村下游
  ['granite', 'pebble', 'shale', 1],   // 04 北倉出海谷
  ['sandstone', 'honeycomb', 'plume', -1], // 05 舊河原大道大彎
  ['sandstone', 'drift', 'pebble', 1], // 06 北岸車轍
  ['basalt', 'plume', 'lava', 1],      // 07 大彎近海
  ['granite', 'fern', 'nest', -1],     // 08 低語林大道，南溪
  ['sandstone', 'leaves', 'nest', -1], // 09 山腳運糧道
  ['sandstone', 'rush', 'plume', 1, 'grass'], // 10 東丘溪
  ['slate', 'pebble', 'daisy', 1],     // 11 北倉出海谷，連涵西側
  ['slate', 'daisy', 'shale', -1],     // 12 連涵東側
  ['cedar', 'nest', 'leaves', 1],      // 13 墨水河，紙坊往書庫
  ['granite', 'shale', 'fern', 1],     // 14 王城河上游西坡
  ['slate', 'shale', 'leaves', 1],     // 15 銀脊大道高坡
  ['cypress', 'violet', 'drift', -1],  // 16 第五號路往海岸
  ['sandstone', 'pebble', 'fern', 1],  // 17 石磨溪，牧場路
  ['cypress', 'plume', 'daisy', -1, 'grass'], // 18 灰河南岸草地
  ['cobble', 'daisy', 'plume', 1],     // 19 校場南門
  ['limestone', 'shale', 'daisy', -1], // 20 王城河上游東坡
  ['cedar', 'fern', 'pebble', 1],      // 21 墨水河林中低坡
  ['slate', 'leaves', 'shale', -1],    // 22 往衡塔北段
  ['cobble', 'fern', 'honeycomb', -1], // 23 第二村溪
  ['cypress', 'nest', 'violet', 1],    // 24 旅店南路
  ['slate', 'plume', 'lava', -1],      // 25 哨塔上坡
  ['cobble', 'plume', 'rush', 1, 'grass'], // 26 灰河草原低窪地
  ['basalt', 'drift', 'plume', 1],     // 27 三燈灣西岸
  ['cypress', 'honeycomb', 'drift', -1], // 28 東岸碼頭小徑
  ['limestone', 'violet', 'pebble', 1], // 29 石磨溪往高原
  ['cedar', 'leaves', 'fern', -1],     // 30 書庫東側林地
  ['basalt', 'lava', 'drift', -1],     // 31 東岸近海
  ['limestone', 'rush', 'honeycomb', 1], // 32 三燈港北
  ['slate', 'fern', 'daisy', 1],       // 33 往衡塔東坡
  ['slate', 'lava', 'shale', 1],       // 34 王城河西坡石溝
  ['limestone', 'pebble', 'rush', -1], // 35 石磨溪中游
  ['limestone', 'daisy', 'pebble', 1], // 36 舊河原大道灰河西
  ['cypress', 'rush', 'leaves', -1],   // 37 第五號路，王城河支谷
  ['slate', 'nest', 'fern', -1],       // 38 書塔林下
  ['slate', 'plume', 'daisy', 1, 'grass'], // 39 草原南下路高處
  ['slate', 'shale', 'daisy', -1],     // 40 墨水河源頭
  ['cypress', 'fern', 'nest', 1],      // 41 紙坊南段
  ['slate', 'lava', 'plume', -1],      // 42 風切河高地
  ['cobble', 'rush', 'daisy', -1, 'grass'], // 43 灰河北岸草地
  ['cedar', 'shale', 'fern', 1],       // 44 北倉出海谷山徑
  ['cypress', 'pebble', 'leaves', -1], // 45 紙坊近處
  ['basalt', 'plume', 'drift', -1],    // 46 東岸海崖
  ['cobble', 'rush', 'drift', -1, 'quay'], // 47 灰渡，水路只留岸邊一口
  ['slate', 'fern', 'shale', 1],       // 48 墨水河上游亂石坡
  ['basalt', 'honeycomb', 'plume', 1], // 49 東海南岸
  ['cedar', 'drift', 'rush', -1],      // 50 北岸車轍河口
  ['limestone', 'shale', 'fern', 1],   // 51 礦場路高坡
  ['slate', 'daisy', 'plume', 1],      // 52 牧場往高原
  ['limestone', 'pebble', 'violet', 1], // 53 舊河原大道東驛旁
  ['cypress', 'rush', 'pebble', -1],   // 54 學徒庭南田
  ['cypress', 'violet', 'rush', 1],    // 55 南田與第五號路交會
  ['cobble', 'violet', 'daisy', -1],   // 56 學徒庭路
  ['basalt', 'drift', 'lava', 1],      // 57 東海岸石灘
  ['cobble', 'honeycomb', 'rush', 1],  // 58 舊河原大道近磨坊
  ['slate', 'pebble', 'fern', 1],      // 59 七井礦場支谷
  ['limestone', 'honeycomb', 'drift', -1], // 60 三燈港邊
  ['basalt', 'rush', 'plume', -1],     // 61 東海岸內灣
  ['limestone', 'fern', 'shale', -1],  // 62 銀脊大道礦區低坡
  ['cobble', 'pebble', 'violet', 1],   // 63 舊河原大道灰河東
  ['cobble', 'plume', 'honeycomb', -1], // 64 東橋旁新路
  ['cedar', 'leaves', 'drift', 1, 'ruin'], // 65 東橋舊直路，封住
  ['limestone', 'daisy', 'rush', -1],  // 66 石磨溪田埂
  ['cobble', 'nest', 'fern', -1],      // 67 旅店西側林下
  ['slate', 'leaves', 'daisy', 1],     // 68 王城河西坡支谷
  ['cedar', 'fern', 'leaves', 1],      // 69 往衡塔東南林徑
  ['cedar', 'shale', 'leaves', -1],    // 70 往衡塔低坡
  ['cobble', 'plume', 'pebble', -1],   // 71 乾河路
  ['slate', 'shale', 'plume', 1],      // 72 歪樹路西
  ['cedar', 'daisy', 'shale', -1],     // 73 歪樹路山坳
  ['slate', 'plume', 'shale', -1],     // 74 歪樹路高地西溝
  ['slate', 'daisy', 'lava', 1],       // 75 歪樹路高地東溝
];
