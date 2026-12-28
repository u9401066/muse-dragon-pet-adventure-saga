import type { Sheet } from '../../../../src/ui/world/props.ts';
import bookStair from './qa-book-stair.webp';
import windStair from './qa-wind-stair.webp';
import windWing from './qa-wind-wing.webp';
import candles from './qa-candles.webp';
import outpost from './qa-outpost.webp';
import wallLadder from './qa-wall-ladder.webp';
import fieldTent from './qa-field-tent.webp';
import foldedTent from './qa-folded-tent.webp';
import eastGate from './qa-east-gate.webp';
import scribeStall from './qa-scribe-stall.webp';

// 樓梯與哨塔分開，敲鐘前後仍可替換塔身。燭火商鋪跨年級共用同一張立面。
export const houses: Record<string, Record<string, string>> = {
  'book-tower': { 'stair-tower': 'qa-book-stair' },
  'chime-watch': { 'tower-stair': 'qa-wind-stair' },
  everlight: { 'shop-house': 'qa-candles' },
  'everlight-tower': { 'candle-shop7': 'qa-candles' },
  'tower-square': { 'last-candle-shop': 'qa-candles' },
};

// 同一張石階由左至右切成 137 和 127 像素，兩段共用底線。外梯接在哨塔上，不另占門格。
const stair = { scale: .5, foot: 187 / 199 };
export const stairWing: Sheet = { url: windWing, ...stair };
export const stairDX = -(137 + 127) / 2 * stair.scale;

export const art: Record<string, Sheet> = {
  'qa-book-stair': { url: bookStair, scale: 98 / 192, foot: 459 / 466, windows: [[11, 103], [-11, 139], [12, 171]] },
  'qa-wind-stair': { url: windStair, ...stair },
  // 沿用 town-candles 的 48 像素門洞校正。屋檐降到通道南邊，保留原門檻。
  'qa-candles': { url: candles, scale: 1 / 3, foot: 601 / 606, windows: [[-38, 49], [-37, 34], [42, 39]] },
};

const gate: Sheet = { url: eastGate, scale: 96 / 264, foot: 266 / 271 };
const tent: Sheet = { url: fieldTent, scale: .42, foot: 172 / 179 };
export const props: Record<string, Sheet> = {
  'tent-a': tent,
  'tent-b': { url: foldedTent, scale: .42, foot: 149 / 158 },
  lookout: { url: outpost, scale: .4, foot: 282 / 287 },
  'east-lookout': { url: wallLadder, scale: .42, foot: 224 / 230 },
  'ask-line': { url: scribeStall, scale: .5, foot: 202 / 208 },
  'east-gate7': gate,
  'last-east-gate': gate,
  'sleep-tents': tent,
};
