// 地圖立牌。座標從 512 × 768 圖片左上量起，朝左時連同全部裝備水平翻轉。
export const partyArt = {
  foot: [256, 722],
  pixelsPerMeter: 128,
  scale: 0.25,
  actors: {
    player: { name: '補頁人', meters: 1.35, note: '試排' },
    sylvie: { name: '希爾薇', meters: 1.60, note: '18 歲' },
    dragon: { name: '幼龍', meters: 0.70 },
    juvenile: { name: '少年龍', meters: 1.50 },
  },
  // [掛點 x、y、圖寬、順時針角度、是否在角色後面]。背向時藏起胸針與鈴。
  mounts: {
    sylvie:        { weapon: [232, 626, 101, 174], shield: [291, 611, 59, 8], charm: [265, 563, 20] },
    'sylvie-side': { weapon: [256, 628, 106, 79], shield: [287, 612, 57, -12, true], charm: [276, 568, 16] },
    'sylvie-back': { weapon: [287, 626, 101, 99], shield: [222, 612, 59, -8] },
    dragon:        { cape: [256, 675, 39, -30], scarf: [257, 675, 31, -24], bell: [257, 678, 18] },
    'dragon-side': { cape: [278, 676, 42, 13], scarf: [276, 675, 30, 9], bell: [280, 678, 18] },
    'dragon-back': { cape: [262, 669, 39, -20], scarf: [257, 669, 30] },
    juvenile:        { cape: [269, 622, 71, -23], scarf: [261, 618, 57, -19], bell: [269, 626, 32] },
    'juvenile-side': { cape: [327, 621, 78, 6], scarf: [318, 616, 61, 10], bell: [329, 625, 32] },
    'juvenile-back': { cape: [265, 593, 76, -23], scarf: [260, 592, 61] },
  },
  // 相對於個別商品圖的握柄、扣環或圖心。圍巾使用獨立座標，仍佔披風欄。
  origins: {
    'mill-blade': [.206, .802], 'ridge-sword': [.192, .802], 'breakwater-blade': [.204, .80],
    'wool-cape': [.746, .173], 'sail-cape': [.804, .145], 'guard-scarf': [.64, .32],
    'sheep-bell': [.5, .12], 'ship-bell': [.5, .12], 'conch-bell': [.48, .13],
  },
} as const;
