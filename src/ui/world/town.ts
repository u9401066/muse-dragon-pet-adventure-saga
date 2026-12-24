/** 依地區格子畫出墨線淡彩小鎮。換成繪圖工具產生的底圖時，只要保持格線一致即可 */
import type { Zone } from '../../content/schema.ts';
import { TILE, tileAt } from '../../engine/map.ts';
import { canvas, Ink, INK, PAPER, RED, WASH } from './ink.ts';

const T = TILE;

function paper(ink: Ink, w: number, h: number): void {
  ink.g.fillStyle = PAPER; ink.g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) ink.blot(ink.rnd(0, w), ink.rnd(0, h), ink.rnd(60, 190), '#b98f4e', ink.rnd(0.04, 0.11));
}

/** 地面：紙、草地淡彩、道路、河 */
export function drawGround(zone: Zone, scale: number): HTMLCanvasElement {
  const cols = zone.rows[0]!.length, rows = zone.rows.length;
  return canvas(cols * T, rows * T, scale, (ink) => {
    paper(ink, cols * T, rows * T);
    const each = (chars: string, fn: (x: number, y: number, c: number, r: number) => void) => {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (chars.includes(tileAt(zone, c, r))) fn(c * T + T / 2, r * T + T / 2, c, r);
    };
    each('.TH', (x, y) => ink.blot(x + ink.rnd(-9, 9), y + ink.rnd(-9, 9), 46, WASH.grass, 0.3));
    each('#', (x, y) => ink.blot(x, y, 52, WASH.rock, 0.42));
    each('=B', (x, y) => ink.blot(x + ink.rnd(-3, 3), y, 38, WASH.path, 0.62));
    each('~B', (x, y) => { ink.g.fillStyle = WASH.water; ink.g.globalAlpha = 0.85; ink.g.fillRect(x - T / 2 - 1, y - T / 2 - 1, T + 2, T + 2); ink.g.globalAlpha = 1; });
    // 岸線與水紋
    each('~B', (x, y, c, r) => {
      const l = x - T / 2, t = y - T / 2;
      if (!'~B'.includes(tileAt(zone, c, r - 1))) { ink.line([[l, t], [l + T, t]], 2.4, INK, 1, 2.4); ink.hatch(l, t + 2, T, 9, 7, 0.45); }
      if (!'~B'.includes(tileAt(zone, c, r + 1))) ink.line([[l, t + T], [l + T, t + T]], 2.2, INK, 1, 2.4);
      if (tileAt(zone, c, r) === '~') for (let i = 0; i < 2; i++) { const a = l + ink.rnd(4, 18), b = t + ink.rnd(14, 42); ink.line([[a, b], [a + 8, b - 3], [a + 17, b], [a + 26, b - 2]], 1, INK, 0.5); }
    });
    // 橋板
    each('B', (x, y, c, r) => {
      const l = x - T / 2, t = y - T / 2;
      ink.g.fillStyle = WASH.wood; ink.g.fillRect(l, t - 2, T, T + 4);
      for (let i = 0; i < 5; i++) ink.line([[l, t + i * 10 + 2], [l + T, t + i * 10 + 2]], 1.2, INK, 0.8);
      if (tileAt(zone, c - 1, r) !== 'B') ink.line([[l + 2, t - 4], [l + 2, t + T + 4]], 4);
      if (tileAt(zone, c + 1, r) !== 'B') ink.line([[l + T - 2, t - 4], [l + T - 2, t + T + 4]], 4);
    });
    // 路緣、碎石、草
    each('=', (x, y, c, r) => {
      const l = x - T / 2, t = y - T / 2;
      for (const [dc, a, b] of [[-1, [l, t], [l, t + T]], [1, [l + T, t], [l + T, t + T]]] as const)
        if (tileAt(zone, c + dc, r) === '.') ink.line([[a[0], a[1] + 4], [b[0], b[1] - 8]], 1.1, INK, 0.5, 2.5);
      for (const [dr, yy] of [[-1, t], [1, t + T]] as const)
        if (tileAt(zone, c, r + dr) === '.') ink.line([[l + 4, yy], [l + T - 8, yy]], 1.1, INK, 0.5, 2.5);
      if (ink.rnd() < 0.5) { const a = x + ink.rnd(-15, 15), b = y + ink.rnd(-15, 15); ink.line([[a, b], [a + 5, b - 2], [a + 8, b + 1]], 1, INK, 0.45); }
    });
    each('.', (x, y) => {
      if (ink.rnd() < 0.55) { const a = x + ink.rnd(-17, 17), b = y + ink.rnd(-15, 17); ink.line([[a - 5, b - 7], [a - 2, b], [a, b - 10]], 1.1, INK, 0.65); ink.line([[a + 2, b], [a + 6, b - 7]], 1.1, INK, 0.65); }
      else if (ink.rnd() < 0.22) { const a = x + ink.rnd(-14, 14), b = y; for (let i = 0; i < 3; i++) { ink.g.fillStyle = RED; ink.g.globalAlpha = 0.7; ink.g.beginPath(); ink.g.arc(a + i * 6, b + (i % 2) * 4, 1.9, 0, 7); ink.g.fill(); ink.g.globalAlpha = 1; } }
    });
  }, 11);
}

/** 山壁：畫在格子上方，形成遮擋與高度 */
export const drawRock = (seed: number) => canvas(72, 96, 2, (ink) => {
  const top = ink.rnd(6, 24), px = ink.rnd(28, 44);
  ink.poly([[4, 94], [ink.rnd(12, 18), 52], [px, top], [ink.rnd(54, 58), 46], [68, 94]], PAPER, 0, 1, 2);
  ink.poly([[4, 94], [15, 52], [px, top], [56, 46], [68, 94]], WASH.rock, 0, 0.35, 2);
  ink.poly([[px, top], [px + 4, 50], [px - 3, 94], [68, 94], [56, 46]], INK, 0, 0.22, 2);
  for (let i = 0; i < 6; i++) ink.line([[px + 2 + i * 3, top + 16 + i * 9], [px + 14 + i * 3.4, top + 30 + i * 9]], 1.1, INK, 0.65);
  ink.line([[4, 94], [15, 52], [px, top]], 2, INK, 1, 1.6); ink.line([[px, top], [56, 46], [68, 94]], 2.8, INK, 1, 1.6);
}, seed);

export const drawTree = (seed: number) => canvas(72, 92, 2, (ink) => {
  ink.g.fillStyle = INK; ink.g.globalAlpha = 0.16; ink.g.beginPath(); ink.g.ellipse(38, 86, 24, 6, 0, 0, 7); ink.g.fill(); ink.g.globalAlpha = 1;
  ink.poly([[31, 86], [33, 58], [40, 58], [42, 86]], WASH.wood, 1.8);
  const blobs = [[20, 48, 15], [52, 48, 15], [36, 28, 19], [24, 34, 13], [48, 33, 13], [36, 50, 15]] as const, g = ink.g;
  g.fillStyle = INK; for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x, y, r + 1.8, 0, 7); g.fill(); }
  g.fillStyle = '#d9d09a'; for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.save(); g.beginPath(); for (const [x, y, r] of blobs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.clip();
  g.fillStyle = WASH.leaf; g.globalAlpha = 0.55; g.fillRect(0, 0, 72, 70); g.fillStyle = INK; g.globalAlpha = 0.2; g.beginPath(); g.ellipse(56, 52, 24, 34, 0.5, 0, 7); g.fill(); g.restore();
  for (let i = 0; i < 9; i++) { const a = ink.rnd(16, 50), b = ink.rnd(20, 54); ink.line([[a, b], [a + 4, b + 3], [a + 8, b]], 1.1, INK, 0.6); }
}, seed);

const roofTiles = (ink: Ink, l: number, r: number, t: number, b: number, inset: number) => {
  for (let y = t + 9; y < b; y += 9) { const k = (y - t) / (b - t), a = l + inset * (1 - k), c = r - inset * (1 - k); ink.line([[a, y], [c, y]], 1, INK, 0.5); for (let x = a + ink.rnd(4, 12); x < c - 4; x += 13) ink.line([[x, y], [x, y + 7]], 0.9, INK, 0.4, 0.2); }
};

export const drawHouse = (seed: number) => canvas(160, 150, 2, (ink) => {
  ink.poly([[14, 146], [14, 84], [146, 84], [146, 146]], '#e6d2a2', 2.2);
  ink.g.fillStyle = INK; ink.g.globalAlpha = 0.14; ink.g.fillRect(104, 84, 42, 62); ink.g.globalAlpha = 1;
  for (const x of [14, 56, 104, 146]) ink.line([[x, 84], [x, 146]], 3.4, '#6b4a2a');
  ink.line([[14, 114], [56, 84]], 2.4, '#6b4a2a'); ink.line([[104, 84], [146, 114]], 2.4, '#6b4a2a');
  ink.poly([[66, 146], [66, 106], [80, 99], [94, 106], [94, 146]], '#8a5f35', 2); ink.line([[80, 100], [80, 146]], 1.1, INK, 0.7);
  ink.poly([[24, 126], [24, 104], [46, 104], [46, 126]], '#e7b75c', 1.8); ink.line([[35, 104], [35, 126]], 1.4); ink.line([[24, 115], [46, 115]], 1.4);
  ink.poly([[114, 134], [114, 116], [136, 116], [136, 134]], '#e7b75c', 1.8); ink.line([[125, 116], [125, 134]], 1.4);
  ink.poly([[2, 90], [30, 34], [130, 34], [158, 90]], '#b8674a', 2.4); roofTiles(ink, 2, 158, 34, 90, 28);
  ink.poly([[108, 46], [108, 16], [124, 16], [124, 50]], WASH.stone, 2); ink.line([[104, 16], [128, 16]], 3);
}, seed);

export const drawGranary = (words: string) => canvas(300, 250, 2, (ink) => {
  ink.poly([[16, 246], [16, 112], [284, 112], [284, 246]], '#e2d3ac', 2.6);
  for (let y = 126; y < 246; y += 15) { ink.line([[16, y], [284, y]], 0.9, INK, 0.28); for (let x = 20 + ((y / 15) % 2) * 14; x < 284; x += 30) ink.line([[x, y], [x, y + 14]], 0.8, INK, 0.22, 0.3); }
  ink.g.fillStyle = INK; ink.g.globalAlpha = 0.12; ink.g.fillRect(238, 112, 46, 134); ink.g.globalAlpha = 1;
  ink.poly([[116, 246], [116, 208], [150, 194], [184, 208], [184, 246]], '#7c5833', 2.4); ink.line([[150, 196], [150, 246]], 1.6); for (const x of [132, 168]) ink.line([[x, 204], [x, 246]], 0.9, INK, 0.5);
  // 牆上的字：湯瑪描了十六年
  ink.poly([[34, 188], [34, 130], [266, 130], [266, 188]], '#f3e8c8', 1.6, 0.9);
  ink.g.font = "700 42px 'WenKai Game','LXGW WenKai TC','BiauKai','DFKai-SB',serif"; ink.g.textAlign = 'center'; ink.g.textBaseline = 'middle'; ink.g.fillStyle = '#1f140a';
  ink.g.fillText(words, 150, 161); ink.g.globalAlpha = 0.35; ink.g.fillText(words, 151.5, 162.5); ink.g.globalAlpha = 1;
  ink.poly([[2, 118], [46, 40], [254, 40], [298, 118]], '#a5583e', 2.8); roofTiles(ink, 2, 298, 40, 118, 44);
  ink.poly([[118, 44], [118, 18], [182, 18], [182, 44]], '#e2d3ac', 2); ink.poly([[108, 20], [150, 2], [192, 20]], '#a5583e', 2.2);
}, 5);

export const drawMill = () => canvas(216, 200, 2, (ink) => {
  ink.poly([[16, 196], [16, 108], [158, 108], [158, 196]], '#ddcda5', 2.4);
  for (let y = 122; y < 196; y += 13) ink.line([[16, y], [158, y]], 0.9, INK, 0.28);
  ink.poly([[58, 196], [58, 146], [116, 146], [116, 196]], '#4a3420', 2.2); for (let i = 0; i < 6; i++) ink.line([[24, 156 + i * 6], [44, 156 + i * 6]], 1.6);
  ink.poly([[2, 114], [34, 48], [140, 48], [172, 114]], '#8d8265', 2.6); roofTiles(ink, 2, 172, 48, 114, 32);
  const g = ink.g; g.strokeStyle = INK; g.fillStyle = WASH.wood; g.lineWidth = 7; g.beginPath(); g.arc(176, 158, 32, 0, 7); g.stroke(); g.strokeStyle = '#9a7443'; g.lineWidth = 3.4; g.stroke();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; ink.line([[176, 158], [176 + Math.cos(a) * 37, 158 + Math.sin(a) * 37]], 3); }
}, 9);

/** 空倉格：木板隔間，裡面只剩陰影 */
export const drawBin = () => canvas(156, 118, 2, (ink) => {
  ink.poly([[6, 114], [6, 36], [150, 36], [150, 114]], '#a8854f', 2.4);
  ink.poly([[16, 104], [16, 46], [140, 46], [140, 104]], '#4a3824', 1.6); ink.poly([[16, 104], [34, 88], [124, 88], [140, 104]], '#7a6240', 1.2);
  for (const x of [47, 78, 109]) ink.line([[x, 46], [x, 88]], 1, '#8a6d44', 0.6);
  ink.poly([[2, 40], [14, 22], [142, 22], [154, 40]], '#c09a5e', 2.2); for (let x = 24; x < 140; x += 22) ink.line([[x, 24], [x - 3, 39]], 1, INK, 0.5);
  ink.poly([[58, 70], [58, 54], [98, 54], [98, 70]], '#f3e8c8', 1.4); ink.line([[64, 60], [92, 60]], 1.2, INK, 0.7); ink.line([[64, 65], [84, 65]], 1.2, INK, 0.7);
}, 13);

export type Prop = 'sign' | 'stone' | 'lamp' | 'lamp-lit' | 'chest' | 'chest-open' | 'desk' | 'ledger' | 'straw';
export const PROPS: readonly string[] = ['sign', 'stone', 'chest', 'desk', 'ledger', 'straw'];
export const drawProp = (kind: Prop) => canvas(56, 84, 2, (ink) => {
  if (kind === 'sign') {
    ink.poly([[25, 82], [25, 24], [31, 24], [31, 82]], WASH.wood, 2);
    ink.poly([[8, 42], [2, 33], [8, 24], [50, 24], [50, 42]], '#d9bb83', 2); ink.line([[14, 31], [42, 31]], 1.2, INK, 0.7); ink.line([[14, 36], [34, 36]], 1.2, INK, 0.7);
  } else if (kind === 'stone') {
    ink.poly([[8, 80], [10, 62], [26, 54], [44, 60], [50, 80]], WASH.stone, 2.2); ink.poly([[30, 56], [44, 60], [50, 80], [34, 80]], INK, 0, 0.18); ink.line([[14, 70], [28, 66], [40, 72]], 1.1, INK, 0.6);
  } else if (kind === 'chest' || kind === 'chest-open') {
    ink.poly([[6, 80], [6, 56], [50, 56], [50, 80]], WASH.wood, 2.2);
    if (kind === 'chest') { ink.poly([[4, 58], [8, 44], [48, 44], [52, 58]], '#a5763f', 2.2); ink.poly([[24, 54], [24, 64], [33, 64], [33, 54]], '#e2b84f', 1.6); }
    else { ink.poly([[6, 56], [8, 34], [48, 34], [50, 56]], '#6b4a2a', 2.2); ink.poly([[8, 60], [12, 54], [44, 54], [48, 60]], '#2e2015', 1.4); }
    for (const x of [14, 42]) ink.line([[x, 58], [x, 80]], 1.6, INK, 0.7);
  } else if (kind === 'desk') {
    ink.poly([[2, 60], [8, 48], [48, 48], [54, 60]], '#a5763f', 2.2); ink.line([[7, 60], [7, 82]], 3.4); ink.line([[49, 60], [49, 82]], 3.4); ink.poly([[4, 60], [52, 60], [52, 66], [4, 66]], '#8a5f35', 1.6);
    ink.poly([[16, 54], [18, 43], [40, 43], [42, 54]], '#f3e8c8', 1.8); ink.line([[29, 43], [29, 54]], 1.4); ink.line([[21, 47], [27, 47]], 1, INK, 0.7); ink.line([[31, 47], [38, 47]], 1, INK, 0.7);
  } else if (kind === 'ledger') {
    ink.poly([[25, 82], [25, 30], [31, 30], [31, 82]], WASH.wood, 2); ink.line([[28, 34], [28, 42]], 1.6);
    ink.poly([[12, 66], [12, 42], [44, 42], [44, 66]], '#8f6a48', 2.2); ink.poly([[16, 63], [16, 45], [41, 45], [41, 63]], '#efe2bd', 1.4); for (const y of [50, 55, 60]) ink.line([[20, y], [37, y]], 1, INK, 0.7);
  } else if (kind === 'straw') {
    ink.line([[48, 6], [48, 82]], 2.8, '#6b4a2a'); ink.poly([[44, 14], [48, 2], [52, 14]], '#dfe3ea', 1.6);
    ink.poly([[20, 82], [22, 62], [36, 62], [38, 82]], '#dcc27a', 1.8); ink.poly([[14, 66], [18, 38], [40, 38], [44, 66]], '#8d95a5', 2.2); ink.line([[29, 40], [29, 66]], 1.2);
    ink.poly([[19, 36], [19, 22], [39, 22], [39, 36]], '#e6cf8a', 2); ink.poly([[12, 23], [18, 12], [40, 12], [46, 23]], '#5a4a38', 2); ink.line([[24, 29], [27, 29]], 1.8); ink.line([[32, 29], [35, 29]], 1.8);
  } else {
    if (kind === 'lamp-lit') ink.blot(28, 24, 28, '#f0b040', 0.6);
    ink.poly([[24, 82], [26, 38], [30, 38], [32, 82]], '#6b5a44', 2);
    ink.poly([[18, 38], [16, 18], [40, 18], [38, 38]], kind === 'lamp-lit' ? '#ffd873' : '#cfc3a2', 2.2); ink.poly([[12, 18], [28, 5], [44, 18]], RED, 2); ink.line([[28, 18], [28, 38]], 1.2);
  }
}, 3);
