import ox from './stone-ox.webp';

// 只登記網址。大地圖在接近棲地時再讀圖，側面朝右、正面、背面各六格。
// w、h 是每格像素，腳底落在水平中央、下緣往上五像素，沿用鎮民的走路圖規格。
export const roamSheets = new Map([
  ['stone-ox', { url: ox, w: 320, h: 216 }],
]);
