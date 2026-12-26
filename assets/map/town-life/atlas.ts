/** 一格 160 像素，實際輪廓最多 148，透明邊避免貼圖取樣滲色。 */
export const keys = ['tea','pear','dye','wool','grain','fish','paper','clay',
  'smith','timber','salt','lamp','barrel','herb','stone','bread'] as const;
export type Trade = typeof keys[number];
export const sheet = 'town-village-crafts';
export const frame = 160;
export const foot = .945;
export type Setting = readonly [kind: Trade, x: number, y: number, width: number];
