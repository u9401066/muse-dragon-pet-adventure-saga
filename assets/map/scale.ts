import { stationScale } from './station-heights.ts';

/** 鎮上每格 48 像素，等於 1.5 公尺。人、龍、屋門與失名者都使用這把尺。 */
export const PER_METER = 32;
export const SHEET_SCALE = PER_METER / 128;
export const PERSON_FOOT = 0.94;

/** 部分鎮民的舊立牌仍採舊身高。依 map-figures.md、npc-list.md 和實測去透明邊高度校準。 */
const legacy: Readonly<Record<string, number>> = {
  ...stationScale,
  'npc-william': 1.74 * 128 / 225, 'npc-william-light': 1.74 * 128 / 225,
  'npc-bart': 1.72 * 128 / 213, 'npc-bram': 1.24 * 128 / 161, 'npc-finn': 1.78 * 128 / 222,
  'npc-glenn': 1.80 * 128 / 227, 'npc-mira': 1.36 * 128 / 173, 'npc-rose': 1.66 * 128 / 205,
  'npc-thomas': 1.68 * 128 / 209, 'npc-clerk': 1.58 * 128 / 217,
};
export const figureScale = (who: string): number => SHEET_SCALE * (legacy[who] ?? 1);
