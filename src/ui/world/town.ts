/** 戶外立牌：房屋、糧倉、磨坊、樹、山壁與小物件。全部用程式畫一次後重複使用；有正式圖時由 props.ts 換掉 */
import { mapInk } from '../../../assets/map/lettering.ts';
import { canvas, Ink, INK, PAPER, RED, WASH, type Pt } from './ink.ts';

const pick = <V,>(ink: Ink, list: readonly V[]): V => list[Math.min(list.length - 1, Math.floor(ink.rnd(0, list.length)))]!;
const clip = (ink: Ink, pts: readonly Pt[], draw: () => void) => { const g = ink.g; g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); draw(); g.restore(); };
export const dark = (ink: Ink, pts: readonly Pt[], a: number) => ink.poly(pts, '#2a1a10', 0, a, 0);
const GREY = ['#a59b86', '#b3a993', '#988e7a', '#bcb19a'] as const;

/** 石砌牆：大小不一的石塊與深色灰縫 */
export function masonry(ink: Ink, x: number, y: number, w: number, h: number, tones: readonly string[] = GREY, course = 10): void {
  clip(ink, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], () => {
    const g = ink.g; g.fillStyle = '#5f5646'; g.fillRect(x, y, w, h);
    for (let b = y, k = 0; b < y + h; b += course, k++) for (let a = x - (k % 2) * 9 - 3; a < x + w;) {
      const wide = ink.rnd(course * 1.3, course * 2.4);
      g.fillStyle = pick(ink, tones); g.beginPath(); g.roundRect(a + 0.7, b + 0.7, wide - 1.4, course - 1.4, 2.2); g.fill();
      g.strokeStyle = '#fff4d4'; g.globalAlpha = 0.35; g.lineWidth = 0.9; g.beginPath(); g.moveTo(a + 3, b + 1.6); g.lineTo(a + wide - 4, b + 1.6); g.stroke(); g.globalAlpha = 1;
      a += wide;
    }
  });
  ink.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], null, 2, 1, 0.5);
}
const plaster = (ink: Ink, pts: readonly Pt[], tone = '#e9dab2') => { ink.poly(pts, tone, 1.8, 1, 0.5); clip(ink, pts, () => { const [x, y] = pts[0]!; for (let i = 0; i < 16; i++) ink.blot(x + ink.rnd(0, 160), y + ink.rnd(-80, 80), ink.rnd(10, 26), i % 2 ? '#a88a55' : '#fff5d8', 0.16); }); };
/** 木樑：深色粗線加一道亮邊 */
const beam = (ink: Ink, a: Pt, b: Pt, w = 5.5) => { ink.line([a, b], w + 2.2, INK, 1, 0.2); ink.line([a, b], w, '#6d4626', 1, 0.2); ink.line([[a[0] - 1, a[1] - 1], [b[0] - 1, b[1] - 1]], 1.1, '#b98650', 0.7, 0.2); };

/** 屋瓦：逐片畫出弧形的木瓦，右側較暗，屋脊較亮 */
export function roof(ink: Ink, pts: readonly Pt[], tones: readonly string[], light = 0): void {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys), g = ink.g;
  clip(ink, pts, () => {
    g.fillStyle = tones[0]!; g.fillRect(l, t, r - l, b - t);
    for (let y = b - 9, k = 0; y > t - 12; y -= 8, k++) for (let x = l - (k % 2) * 6; x < r + 6; x += 12) {
      g.fillStyle = pick(ink, tones); g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y - 1); g.lineTo(x, y + 7); g.quadraticCurveTo(x + 6, y + 13, x + 12, y + 7); g.lineTo(x + 12, y - 1); g.fill(); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1;
    }
    for (let i = 0; i < 5; i++) ink.blot(ink.rnd(l, r), ink.rnd((t + b) / 2, b), ink.rnd(9, 20), '#6f7d3f', 0.4); // 青苔
    const s = g.createLinearGradient(l, t, r, t + (b - t) * 0.4); s.addColorStop(0, '#fff0c23a'); s.addColorStop(0.5, '#fff0c200'); s.addColorStop(1, `rgba(35,20,14,${0.42 - light})`); g.fillStyle = s; g.fillRect(l, t, r - l, b - t);
    const e = g.createLinearGradient(0, b - 16, 0, b); e.addColorStop(0, '#23140e00'); e.addColorStop(1, '#23140e66'); g.fillStyle = e; g.fillRect(l, b - 16, r - l, 16);
  });
  ink.poly(pts, null, 2.6, 1, 0.9);
}

/** 鉛條菱格窗，附木窗框與窗臺；lit 為點著燭火 */
export function pane(ink: Ink, x: number, y: number, w: number, h: number, lit: boolean): void {
  const g = ink.g; ink.poly([[x - 3, y - 3], [x + w + 3, y - 3], [x + w + 3, y + h + 3], [x - 3, y + h + 3]], '#6d4626', 1.6, 1, 0.3);
  const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, lit ? '#f6b84a' : '#56656b'); s.addColorStop(1, lit ? '#ffe39a' : '#7e8c8a'); g.fillStyle = s; g.fillRect(x, y, w, h);
  clip(ink, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], () => { for (let i = -h; i < w + h; i += 6.5) { ink.line([[x + i, y], [x + i + h, y + h]], 0.9, INK, 0.75, 0); ink.line([[x + i, y + h], [x + i + h, y]], 0.9, INK, 0.75, 0); } });
  ink.line([[x + w / 2, y], [x + w / 2, y + h]], 2, '#4a2f1a', 1, 0); ink.line([[x - 5, y + h + 4], [x + w + 5, y + h + 4]], 3.4, '#4a2f1a', 1, 0.2);
}
/** 拱形木門：石框、鐵鉸鍊與門環 */
export function door(ink: Ink, cx: number, base: number, w: number, h: number, leaves = 1): void {
  const g = ink.g, arch = (e: number) => { g.beginPath(); g.moveTo(cx - w / 2 - e, base); g.lineTo(cx - w / 2 - e, base - h * 0.68); g.quadraticCurveTo(cx - w / 2 - e, base - h - e, cx, base - h - e); g.quadraticCurveTo(cx + w / 2 + e, base - h - e, cx + w / 2 + e, base - h * 0.68); g.lineTo(cx + w / 2 + e, base); g.closePath(); };
  g.strokeStyle = INK; arch(6); g.fillStyle = '#b9ae97'; g.fill(); g.lineWidth = 1.8; g.stroke();
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + i / 8), x = cx + Math.cos(a) * (w / 2 + 3), y = base - h * 0.62 + Math.sin(a) * h * 0.42; ink.line([[x - Math.cos(a) * 3, y - Math.sin(a) * 3], [x + Math.cos(a) * 4, y + Math.sin(a) * 4]], 1, INK, 0.6, 0); }
  arch(0); g.fillStyle = '#7a4d28'; g.fill(); g.save(); arch(0); g.clip();
  for (let x = cx - w / 2; x < cx + w / 2; x += 7) { g.fillStyle = '#c08a4e'; g.globalAlpha = 0.22; g.fillRect(x + 1, base - h, 1.4, h); g.globalAlpha = 1; ink.line([[x, base], [x, base - h]], 1, INK, 0.7, 0.2); }
  for (const y of [base - h * 0.2, base - h * 0.62]) { ink.line([[cx - w / 2, y], [cx + w / 2, y]], 3, '#2c2620', 1, 0.2); for (let x = cx - w / 2 + 4; x < cx + w / 2; x += 8) { g.fillStyle = '#8a8276'; g.beginPath(); g.arc(x, y, 1, 0, 7); g.fill(); } }
  if (leaves === 2) ink.line([[cx, base], [cx, base - h]], 2.4, INK, 1, 0);
  g.restore(); arch(0); g.lineWidth = 2; g.stroke();
  for (const x of leaves === 2 ? [cx - 6, cx + 6] : [cx + w / 2 - 7]) { g.strokeStyle = '#e2b84f'; g.lineWidth = 1.8; g.beginPath(); g.arc(x, base - h * 0.42, 3, 0, 7); g.stroke(); }
  ink.poly([[cx - w / 2 - 9, base + 3], [cx - w / 2 - 6, base - 3], [cx + w / 2 + 6, base - 3], [cx + w / 2 + 9, base + 3]], '#c9bea6', 1.5, 1, 0.4);
}
function chimney(ink: Ink, x: number, top: number, bottom: number, w = 20): void {
  masonry(ink, x, top, w, bottom - top, ['#a08d78', '#8f7c68', '#ad9b85'], 8); dark(ink, [[x + w * 0.6, top], [x + w, top], [x + w, bottom], [x + w * 0.6, bottom]], 0.28);
  ink.poly([[x - 4, top + 5], [x - 4, top - 2], [x + w + 4, top - 2], [x + w + 4, top + 5]], '#8f7c68', 1.8, 1, 0.3);
}
export function cask(ink: Ink, x: number, base: number, w: number, h: number): void {
  const g = ink.g; g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x - w * 0.14, base - h / 2, x, base - h); g.lineTo(x + w, base - h); g.quadraticCurveTo(x + w * 1.14, base - h / 2, x + w, base); g.closePath(); g.fillStyle = '#a87843'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke();
  for (const k of [0.25, 0.5, 0.75]) ink.line([[x + w * k, base - 1], [x + w * k, base - h + 1]], 0.9, INK, 0.55, 0.2);
  for (const k of [0.2, 0.8]) ink.line([[x - w * 0.07, base - h * k], [x + w * 1.07, base - h * k]], 3, '#4c4a46', 1, 0.2);
  dark(ink, [[x + w * 0.66, base], [x + w * 0.66, base - h], [x + w, base - h], [x + w * 1.06, base - h / 2], [x + w, base]], 0.24);
  g.fillStyle = '#c69a62'; g.beginPath(); g.ellipse(x + w / 2, base - h, w / 2, w * 0.17, 0, 0, 7); g.fill(); g.stroke();
}
export const ivy = (ink: Ink, x: number, base: number, h: number) => { const g = ink.g; for (let i = 0; i < h * 0.9; i++) { const y = base - ink.rnd(0, h), s = 1 - (base - y) / h; g.fillStyle = pick(ink, ['#5f7034', '#76863f', '#4e5d2b']); g.beginPath(); g.ellipse(x + ink.rnd(-9, 9) * (0.4 + s), y, 3, 2.3, ink.rnd(0, 3), 0, 7); g.fill(); } };
const box = (ink: Ink, x: number, y: number, w: number) => { ink.poly([[x, y], [x + w, y], [x + w - 2, y + 6], [x + 2, y + 6]], '#7a4d28', 1.3, 1, 0.3); for (let i = 3; i < w; i += 5) { const g = ink.g; g.fillStyle = '#6f8038'; g.beginPath(); g.arc(x + i, y - 1, 3, 0, 7); g.fill(); g.fillStyle = i % 2 ? '#c0432e' : '#f1e6c6'; g.beginPath(); g.arc(x + i, y - 3, 1.8, 0, 7); g.fill(); } };

const RED_ROOF = ['#a4523a', '#b3614a', '#97472f', '#ad5a3c'] as const, SLATE = ['#6d7078', '#7b7f86', '#5f636c', '#747a80'] as const;

/** 民房：石砌底、木桁架、陡屋頂。1 為橫脊加老虎窗，2 為正面山牆 */
export const drawHouse = (style: number, lit: boolean) => canvas(188, 212, 2, (ink) => {
  const L = 24, R = 164, B = 206, M = B - 24, top = 122;
  if (style === 1) chimney(ink, 44, 14, 80); else chimney(ink, 136, 24, 118);
  plaster(ink, [[L, M], [L, top], [R, top], [R, M]]);
  masonry(ink, L - 3, M, R - L + 6, B - M);
  dark(ink, [[R - 34, top], [R, top], [R + 3, B], [R - 34, B]], 0.16);
  if (style === 1) {
    for (const x of [L + 2, 62, 126, R - 2]) beam(ink, [x, top], [x, M]);
    beam(ink, [L, M], [R, M], 6.5); beam(ink, [L + 2, M - 3], [60, top + 10], 4); beam(ink, [R - 2, M - 3], [128, top + 10], 4);
    door(ink, 94, B, 34, 58); pane(ink, 34, 146, 20, 22, lit); pane(ink, 134, 146, 20, 22, lit); box(ink, 30, 173, 28);
    roof(ink, [[8, 136], [40, 36], [148, 36], [180, 136]], RED_ROOF); ink.line([[38, 36], [150, 36]], 6, '#7f3c28', 1, 0.6); ink.line([[38, 34], [150, 34]], 1.4, '#e0a17c', 0.7, 0.4);
    plaster(ink, [[78, 112], [78, 80], [94, 60], [110, 80], [110, 112]]); pane(ink, 86, 86, 16, 18, lit);
    roof(ink, [[68, 86], [94, 50], [94, 62], [76, 92]], RED_ROOF, 0.2); roof(ink, [[120, 86], [94, 50], [94, 62], [112, 92]], RED_ROOF);
    cask(ink, 140, B + 2, 19, 25);
  } else {
    plaster(ink, [[L - 2, top + 4], [94, 26], [R + 2, top + 4]]);
    for (const x of [L + 2, 60, 128, R - 2]) beam(ink, [x, top], [x, M]);
    beam(ink, [L - 6, top + 2], [R + 6, top + 2], 8); beam(ink, [L, M], [R, M], 6.5); beam(ink, [62, 82], [126, 82], 5); beam(ink, [94, 30], [94, 78], 5); beam(ink, [62, 82], [44, top], 4); beam(ink, [126, 82], [144, top], 4);
    for (const [a, b] of [[62, 82], [106, 126]] as const) { beam(ink, [a, 84], [b, top], 3.6); beam(ink, [b, 84], [a, top], 3.6); }
    pane(ink, 84, 88, 20, 22, lit); door(ink, 94, B, 34, 58); pane(ink, 32, 144, 20, 24, lit); pane(ink, 136, 144, 20, 24, lit); box(ink, 28, 173, 28); box(ink, 132, 173, 28);
    roof(ink, [[4, 134], [94, 8], [94, 30], [20, 138]], SLATE, 0.3); roof(ink, [[184, 134], [94, 8], [94, 30], [168, 138]], SLATE);
    ivy(ink, 164, B, 74); cask(ink, 6, B + 2, 17, 23);
  }
}, style * 7 + 4);

/** 鎮上的大糧倉。words 是牆上的字：湯瑪描了十幾年；門開在中央偏右的那一格 */
export const drawGranary = (words: string) => canvas(328, 290, 2, (ink) => {
  const L = 22, R = 306, B = 284, top = 150;
  masonry(ink, L, top, R - L, B - top, ['#c0b497', '#cabfa3', '#b3a78a', '#d3c8ab'], 12);
  dark(ink, [[R - 52, top], [R, top], [R, B], [R - 52, B]], 0.16);
  for (const x of [L - 8, R - 14]) { masonry(ink, x, top + 22, 22, B - top - 22, GREY, 11); ink.poly([[x - 1, top + 24], [x + 4, top + 12], [x + 23, top + 12], [x + 23, top + 24]], '#8f8571', 1.6, 1, 0.4); }
  for (const x of [66, 118, 254]) { pane(ink, x - 6, 232, 12, 28, true); }
  door(ink, 188, B, 56, 64, 2);
  // 白灰底上的墨字
  ink.poly([[46, 212], [44, 164], [284, 164], [282, 212]], '#f5ebcd', 2.2, 1, 1.4); for (let i = 0; i < 10; i++) ink.blot(ink.rnd(56, 272), ink.rnd(170, 208), ink.rnd(8, 18), '#b79a62', 0.16);
  const g = ink.g; mapInk(g, 42, words); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1f140a';
  g.fillText(words, 164, 189); g.globalAlpha = 0.35; g.fillText(words, 165.5, 190.5); g.globalAlpha = 1; for (const x of [84, 171, 239]) ink.line([[x, 206], [x + 1, 211]], 1.4, '#1f140a', 0.5, 0.4);
  roof(ink, [[2, 162], [52, 42], [276, 42], [326, 162]], RED_ROOF); ink.line([[50, 42], [278, 42]], 7, '#7f3c28', 1, 0.6); ink.line([[50, 39], [278, 39]], 1.6, '#e0a17c', 0.7, 0.4);
  // 閣樓吊口：吊臂、繩子與麥袋
  plaster(ink, [[132, 128], [132, 78], [164, 44], [196, 78], [196, 128]], '#dcc99d'); beam(ink, [134, 78], [134, 126], 4.5); beam(ink, [194, 78], [194, 126], 4.5); beam(ink, [132, 126], [196, 126], 6);
  ink.poly([[148, 124], [148, 88], [180, 88], [180, 124]], '#3c2716', 2, 1, 0.4); beam(ink, [164, 74], [164, 86], 5); ink.line([[164, 86], [164, 100]], 1.6, '#c9ad77', 1, 0.2); ink.poly([[156, 118], [155, 106], [161, 100], [167, 100], [173, 106], [172, 118]], '#d9bf87', 1.6, 1, 0.6);
  roof(ink, [[118, 88], [164, 28], [164, 44], [128, 96]], RED_ROOF, 0.2); roof(ink, [[210, 88], [164, 28], [164, 44], [200, 96]], RED_ROOF);
  // 風向標、牆邊的麥束
  ink.line([[164, 30], [164, 6]], 2, INK, 1, 0.2); ink.poly([[164, 9], [178, 13], [164, 17]], RED, 1.3, 1, 0.3); ink.line([[156, 20], [172, 20]], 1.6, INK, 1, 0.2);
  for (const x of [34, 50, 292]) { for (let i = -4; i < 5; i++) ink.line([[x + i * 0.8, B], [x + i * 2, B - 28 - Math.abs(4 - i)]], 1.7, i % 2 ? '#d9b35e' : '#b98d3f', 1, 0.4); ink.line([[x - 5, B - 15], [x + 5, B - 15]], 2.4, '#8a5f30', 1, 0.3); }
}, 5);

/** 水車磨坊：門被石牛撞開過，門柱上刻著一行行的麥袋 */
export const drawMill = () => canvas(236, 240, 2, (ink) => {
  const L = 14, R = 164, B = 234, M = B - 60, top = 126, g = ink.g;
  chimney(ink, 34, 36, 90, 18); plaster(ink, [[L, M], [L, top], [R, top], [R, M]], '#dccaa0'); masonry(ink, L - 3, M, R - L + 6, B - M, GREY, 12); dark(ink, [[R - 30, top], [R, top], [R + 3, B], [R - 30, B]], 0.18);
  for (const x of [L + 2, 52, 126, R - 2]) beam(ink, [x, top], [x, M]); beam(ink, [L, M], [R, M], 7); beam(ink, [L + 2, M - 4], [50, top + 10], 4); beam(ink, [R - 2, M - 4], [128, top + 10], 4);
  pane(ink, 80, 142, 18, 20, false);
  ink.poly([[66, B], [66, B - 48], [112, B - 48], [112, B]], '#22160d', 2, 1, 0.6); ink.poly([[66, B], [66, B - 46], [78, B - 40], [78, B + 3]], '#7a4d28', 1.6, 1, 0.8); ink.line([[84, B], [100, B - 14], [96, B - 28]], 3, '#5a3a1f', 1, 1);
  for (const x of [56, 114]) { masonry(ink, x - 3, B - 54, 13, 54, ['#cabfa6', '#d6cbb1'], 18); for (let i = 0; i < 9; i++) ink.line([[x, B - 48 + i * 5], [x + (i < 4 ? 4 : 7), B - 48 + i * 5]], 1, INK, 0.85 - i * 0.06, 0.2); }
  roof(ink, [[0, 138], [30, 42], [148, 42], [178, 138]], SLATE); ink.line([[28, 42], [150, 42]], 6, '#4f535b', 1, 0.6); ink.line([[28, 40], [150, 40]], 1.4, '#c6cbd0', 0.6, 0.4);
  // 水車與水渠
  const cx = 192, cy = 190, r = 40; beam(ink, [160, cy], [cx, cy], 7);
  for (const [w, c] of [[9, INK], [5.5, '#7d5630'], [1.4, '#c99a5f']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.lineWidth = w * 0.7; g.beginPath(); g.arc(cx, cy, r * 0.62, 0, 7); g.stroke(); }
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, c = Math.cos(a), s = Math.sin(a); if (i < 12) beam(ink, [cx + c * 6, cy + s * 6], [cx + c * (r - 3), cy + s * (r - 3)], 2.4); ink.poly([[cx + c * (r - 2) - s * 6, cy + s * (r - 2) + c * 6], [cx + c * (r + 5) - s * 6, cy + s * (r + 5) + c * 6], [cx + c * (r + 5) + s * 6, cy + s * (r + 5) - c * 6], [cx + c * (r - 2) + s * 6, cy + s * (r - 2) - c * 6]], '#8a6034', 1.3, 1, 0.3); }
  g.fillStyle = '#4a2f1a'; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fill(); ivy(ink, 16, B, 60);
}, 9);

/** 山壁：畫在格子上方，前後相疊成一道山脊 */
export const drawRock = (seed: number) => canvas(108, 128, 2, (ink) => {
  const px = ink.rnd(42, 64), t = ink.rnd(8, 30), a = ink.rnd(20, 28), b = ink.rnd(80, 90), ya = ink.rnd(46, 62), yb = ink.rnd(42, 58), B = 124;
  const body: Pt[] = [[3, B], [10, 92], [a, ya], [px - 10, t + 10], [px, t], [px + 12, t + 12], [b, yb], [98, 88], [105, B]];
  ink.poly(body, '#a2947c', 0, 1, 1); clip(ink, body, () => {
    for (let i = 0; i < 14; i++) ink.blot(ink.rnd(6, 100), ink.rnd(t, B), ink.rnd(10, 26), pick(ink, ['#c5b899', '#857862', '#b2a588']), 0.35);
    dark(ink, [[px, t], [px + 6, 54], [px - 6, 84], [px + 4, B], [110, B], [110, 30]], 0.3); dark(ink, [[b, yb], [b - 8, 84], [b + 2, B], [110, B], [110, yb]], 0.22);
    ink.poly([[a, ya], [px - 10, t + 10], [px - 14, 58], [a + 6, 86]], '#efe3c2', 0, 0.35, 0);
    for (let i = 0; i < 7; i++) { const x = ink.rnd(px + 2, b), y = ink.rnd(yb, B - 14); ink.line([[x, y], [x + 8, y + 9], [x + 6, y + 17]], 1.1, INK, 0.5); }
    ink.line([[px, t], [px + 6, 54], [px - 6, 84], [px + 4, B]], 1.5, INK, 0.75); ink.line([[a, ya], [a + 7, 86], [a, B]], 1.2, INK, 0.5); ink.line([[b, yb], [b - 8, 84], [b + 2, B]], 1.3, INK, 0.6);
    for (let i = 0; i < 16; i++) { ink.g.fillStyle = pick(ink, ['#76863f', '#5f7034']); ink.g.globalAlpha = 0.8; ink.g.beginPath(); ink.g.ellipse(ink.rnd(4, 104), B - ink.rnd(0, 9), 6, 4, 0, 0, 7); ink.g.fill(); ink.g.globalAlpha = 1; }
  });
  ink.poly(body, null, 2.4, 1, 1);
}, seed);

/** 樹冠：一團團葉子，左上受光、右下偏暗 */
function crown(ink: Ink, blobs: readonly (readonly [number, number, number])[], tones: readonly [string, string, string]): void {
  const g = ink.g, all = (grow: number) => { g.beginPath(); for (const [x, y, r] of blobs) for (let i = 0; i < 9; i++) { const a = i * 0.698; g.moveTo(x + Math.cos(a) * r * 0.62 + r * 0.45 + grow, y + Math.sin(a) * r * 0.62); g.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.45 + grow, 0, 7); } for (const [x, y, r] of blobs) { g.moveTo(x + r * 0.8, y); g.arc(x, y, r * 0.8, 0, 7); } };
  g.fillStyle = INK; all(2); g.fill(); g.fillStyle = tones[1]; all(0); g.fill(); g.save(); all(0); g.clip();
  for (const [x, y, r] of [...blobs].sort((a, b) => a[1] - b[1])) { ink.blot(x + r * 0.35, y + r * 0.55, r, tones[2], 0.85); ink.blot(x - r * 0.35, y - r * 0.4, r * 0.8, tones[0], 0.85); }
  for (const [x, y, r] of blobs) for (let i = 0; i < r * 1.5; i++) { const a = ink.rnd(0, 6.28), d = ink.rnd(0, r), p = x + Math.cos(a) * d, q = y + Math.sin(a) * d, up = p + q < x + y; g.strokeStyle = up ? '#f0e6a8' : INK; g.globalAlpha = up ? 0.5 : 0.4; g.lineWidth = 1.1; g.beginPath(); g.arc(p, q, 2.6, 0.4, 2.8); g.stroke(); g.globalAlpha = 1; }
  g.restore();
}
/** 橡樹、雲杉、白樺；seed 決定枝葉 */
export type Tree = 'oak' | 'pine' | 'birch';
export const drawTree = (kind: Tree, seed: number) => canvas(116, 148, 2, (ink) => {
  const B = 142, g = ink.g;
  if (kind === 'pine') {
    ink.poly([[53, B], [55, 110], [62, 110], [65, B]], '#6b4527', 1.8);
    for (let i = 0; i < 6; i++) { const y = 122 - i * 19, w = 40 - i * 5.6, t = y - 32, pts: Pt[] = [[58, t]]; for (let k = 0; k <= 8; k++) { const f = k / 8; pts.push([58 + w - f * w * 2, y + (k % 2 ? -5 : 2) + ink.rnd(-1, 1) - Math.abs(f - 0.5) * -5]); }
      ink.poly(pts, pick(ink, ['#566b3d', '#5f7443', '#4e6338']), 2, 1, 0.6); clip(ink, pts, () => { dark(ink, [[60, t], [100, y + 8], [62, y + 8]], 0.3); for (let k = 0; k < 9; k++) { const x = 58 + ink.rnd(-w, w * 0.4), q = ink.rnd(t + 12, y); ink.line([[x, q], [x - 2, q + 6]], 1, '#b9c07d', 0.55, 0.2); } }); }
  } else if (kind === 'birch') {
    for (const [x, tilt] of [[52, -5], [64, 6]] as const) { ink.poly([[x - 4, B], [x - 3 + tilt, 70], [x + 3 + tilt, 70], [x + 4, B]], '#efe8d6', 1.6); for (let i = 0; i < 7; i++) { const y = ink.rnd(86, B - 6), o = tilt * (B - y) / 72; ink.line([[x - 3 + o, y], [x + ink.rnd(-1, 2) + o, y + 1]], 1.8, INK, 0.8, 0.1); } }
    crown(ink, [[36, 70, 18], [80, 66, 18], [58, 44, 23], [44, 28, 14], [72, 34, 15], [58, 78, 17]], ['#d6cf7a', '#a9b05a', '#7a8742']);
  } else {
    ink.poly([[42, B], [50, 118], [48, 86], [70, 86], [67, 118], [78, B], [66, B - 5], [58, B], [52, B - 5]], '#76502c', 2); clip(ink, [[42, B], [50, 118], [48, 86], [70, 86], [67, 118], [78, B]], () => { dark(ink, [[61, 86], [72, 86], [80, B], [60, B]], 0.35); for (let i = 0; i < 5; i++) { const x = 50 + i * 4; ink.line([[x, 90], [x + ink.rnd(-3, 3), B - 6]], 1, INK, 0.5); } });
    crown(ink, [[28, 78, 22], [88, 76, 22], [58, 86, 21], [36, 50, 23], [82, 48, 23], [59, 32, 25], [58, 60, 24]], seed % 2 ? ['#b9bf6b', '#8a9a4b', '#5f7034'] : ['#c4bd66', '#96a04c', '#697836']);
  }
}, seed);

/** 空倉格：木板隔間，裡面只剩陰影 */
export const drawBin = () => canvas(156, 118, 2, (ink) => {
  ink.poly([[6, 114], [6, 36], [150, 36], [150, 114]], '#a8854f', 2.4);
  ink.poly([[16, 104], [16, 46], [140, 46], [140, 104]], '#4a3824', 1.6); ink.poly([[16, 104], [34, 88], [124, 88], [140, 104]], '#7a6240', 1.2);
  for (const x of [47, 78, 109]) ink.line([[x, 46], [x, 88]], 1, '#8a6d44', 0.6);
  ink.poly([[2, 40], [14, 22], [142, 22], [154, 40]], '#c09a5e', 2.2); for (let x = 24; x < 140; x += 22) ink.line([[x, 24], [x - 3, 39]], 1, INK, 0.5);
  ink.poly([[58, 70], [58, 54], [98, 54], [98, 70]], '#f3e8c8', 1.4); ink.line([[64, 60], [92, 60]], 1.2, INK, 0.7); ink.line([[64, 65], [84, 65]], 1.2, INK, 0.7);
}, 13);

/** 港口與高地的立牌。人物走在前面，寬的物件用 size 佔格 */
export const OUTDOORS: Record<string, () => HTMLCanvasElement> = {
  'boat-hull': () => canvas(168, 96, 2, (ink) => {
    ink.poly([[4, 40], [22, 82], [138, 82], [164, 34], [130, 46], [40, 48]], '#a5763f', 2.4, 1, 0.8);
    for (const y of [56, 65, 74]) ink.line([[14 + (y - 48) * 0.5, y], [152 - (y - 48) * 0.7, y - 1]], 1.2, INK, 0.6, 0.6);
    ink.poly([[40, 48], [130, 46], [120, 54], [48, 55]], '#4a3018', 1.5); for (const x of [58, 82, 106]) ink.line([[x, 47], [x + 2, 80]], 1, INK, 0.35, 0.4);
    ink.line([[84, 50], [84, 4]], 5, INK, 1, 0.3); ink.line([[84, 50], [84, 5]], 3, '#8a5f35', 1, 0.3); ink.line([[84, 10], [30, 46]], 1.1, INK, 0.8, 0.3); ink.line([[84, 10], [150, 40]], 1.1, INK, 0.8, 0.3);
    for (const x of [34, 128]) ink.poly([[x, 92], [x + 5, 80], [x + 14, 80], [x + 19, 92]], '#7a4f2a', 1.8);
  }, 5),
  net: () => canvas(104, 84, 2, (ink) => {
    for (const x of [8, 96]) { ink.line([[x, 80], [x, 10]], 5, INK, 1, 0.3); ink.line([[x, 80], [x, 11]], 3, '#9a6d3c', 1, 0.3); } ink.line([[6, 14], [98, 14]], 4, '#7a4f2a', 1, 0.6);
    for (let i = 0; i < 9; i++) { ink.line([[10 + i * 10, 16], [4 + i * 11, 66 - (i % 3) * 6]], 1, '#5b5a48', 0.9, 1.6); ink.line([[98 - i * 10, 16], [104 - i * 11, 66 - (i % 2) * 8]], 1, '#5b5a48', 0.9, 1.6); }
    for (const x of [18, 46, 74]) ink.poly([[x, 66], [x + 4, 60], [x + 11, 61], [x + 13, 68], [x + 6, 72]], '#a5763f', 1.4);
  }, 9),
  /** 長明塔：塔頂的燈終年不熄 */
  tower: () => canvas(240, 330, 2, (ink) => {
    masonry(ink, 14, 226, 212, 100, GREY, 12); masonry(ink, 62, 84, 116, 150, GREY, 11); masonry(ink, 50, 70, 140, 20, GREY, 10);
    for (const x of [50, 78, 106, 134, 162]) ink.poly([[x, 70], [x, 56], [x + 18, 56], [x + 18, 70]], '#b3a993', 1.8);
    ink.poly([[88, 56], [90, 26], [150, 26], [152, 56]], '#f3c65b', 2); for (const x of [106, 120, 134]) ink.line([[x, 27], [x, 56]], 2, INK, 1, 0.3);
    ink.poly([[78, 28], [120, 2], [162, 28]], RED, 2.2);
    ink.poly([[98, 326], [98, 276], [108, 260], [120, 255], [132, 260], [142, 276], [142, 326]], '#5a3a22', 2.4); ink.line([[120, 257], [120, 325]], 1.4, INK, 0.8); ink.poly([[136, 326], [136, 268], [142, 276], [142, 326]], '#1d140d', 0);
    for (const [x, y] of [[113, 112], [113, 166], [40, 262], [190, 262]] as const) ink.poly([[x, y + 26], [x, y + 8], [x + 7, y], [x + 14, y + 8], [x + 14, y + 26]], '#f3c65b', 1.8);
  }, 5),
  bell: () => canvas(64, 92, 2, (ink) => {
    for (const x of [10, 54]) { ink.line([[x, 88], [x, 14]], 6, INK, 1, 0.3); ink.line([[x, 88], [x, 15]], 3.6, '#9a6d3c', 1, 0.3); }
    ink.poly([[2, 16], [32, 3], [62, 16]], RED, 2); ink.poly([[18, 56], [22, 34], [28, 24], [36, 24], [42, 34], [46, 56]], '#c79a3e', 2.2); ink.line([[32, 56], [32, 64]], 4, INK, 1, 0.2); ink.line([[32, 64], [34, 82]], 1.6, '#7a4f2a', 1, 0.8);
  }, 4),
  crate: () => canvas(56, 60, 2, (ink) => { ink.poly([[6, 56], [6, 18], [50, 18], [50, 56]], WASH.wood, 2.2); ink.poly([[6, 18], [13, 9], [44, 9], [50, 18]], '#d3a868', 1.8); for (const y of [30, 43]) ink.line([[6, y], [50, y]], 1.2, INK, 0.7); ink.line([[9, 54], [47, 20]], 4, '#8a5f35', 1, 0.3); }, 3),
  anchor: () => canvas(60, 76, 2, (ink) => { ink.line([[30, 12], [30, 68]], 7, INK, 1, 0.3); ink.line([[30, 12], [30, 68]], 4, '#6d7078', 1, 0.3); ink.line([[16, 24], [44, 24]], 5, '#6d7078', 1, 0.3); ink.line([[6, 48], [12, 64], [30, 71], [48, 64], [54, 48]], 6, INK, 1, 0.3); ink.line([[7, 49], [12, 63], [30, 69], [48, 63], [53, 49]], 3.4, '#6d7078', 1, 0.3); ink.g.strokeStyle = INK; ink.g.lineWidth = 3; ink.g.beginPath(); ink.g.arc(30, 8, 5, 0, 7); ink.g.stroke(); }, 4),
  fishrack: () => canvas(104, 78, 2, (ink) => { for (const x of [10, 94]) ink.line([[x, 76], [x, 14]], 4, '#7a4f2a', 1, 0.4); ink.line([[4, 18], [100, 18]], 4, '#8a5f35', 1, 0.6); for (let i = 0; i < 6; i++) { const x = 20 + i * 13; ink.line([[x, 18], [x, 26]], 1.1); ink.poly([[x, 26], [x - 5, 38], [x, 52], [x - 5, 60], [x + 5, 60], [x, 52], [x + 5, 38]], i % 2 ? '#a9b0ac' : '#bfb79c', 1.4); } }, 8),
  well: () => canvas(84, 100, 2, (ink) => { ink.poly([[10, 96], [8, 66], [76, 66], [74, 96]], '#b3a993', 2.2); for (const y of [76, 86]) ink.line([[9, y], [75, y]], 1.1, INK, 0.6); for (const [x, y] of [[26, 66], [48, 66], [36, 76], [60, 76], [24, 86], [48, 86]] as const) ink.line([[x, y], [x, y + 10]], 1, INK, 0.6); ink.poly([[6, 66], [16, 58], [68, 58], [78, 66]], '#2e2a24', 1.8); for (const x of [16, 68]) ink.line([[x, 62], [x, 24]], 4.4, '#7a4f2a', 1, 0.3); roof(ink, [[4, 34], [42, 6], [80, 34]], RED_ROOF, 0.2); ink.line([[42, 30], [42, 58]], 1.4); }, 6),
  cairn: () => canvas(60, 84, 2, (ink) => { for (const [y, w, x, c] of [[80, 24, 30, '#a59b86'], [64, 20, 29, '#b3a993'], [50, 16, 31, '#988e7a'], [38, 12, 29, '#bcb19a'], [28, 8, 31, '#a59b86']] as const) ink.poly([[x - w, y], [x - w + 3, y - 13], [x + w - 5, y - 15], [x + w, y - 1]], c, 2, 1, 1.4); }, 7),
  fence: () => canvas(104, 56, 2, (ink) => { for (const y of [22, 38]) ink.line([[2, y], [102, y + 2]], 4, '#9a6d3c', 1, 0.8); for (const x of [10, 38, 66, 94]) { ink.line([[x, 54], [x, 10]], 6, INK, 1, 0.3); ink.line([[x, 54], [x, 11]], 3.8, '#8a5f35', 1, 0.3); } }, 5),
  'stone-wall': () => canvas(108, 58, 2, (ink) => masonry(ink, 4, 18, 100, 38, GREY, 10), 8),
  sheep: () => canvas(64, 54, 2, (ink) => { for (const x of [18, 24, 40, 46]) ink.line([[x, 36], [x, 50]], 3.4, INK, 1, 0.2); crown(ink, [[22, 26, 13], [34, 22, 14], [44, 28, 12], [32, 32, 13]], ['#cfc6b2', '#e8e0cc', '#f7f1de']); ink.poly([[46, 18], [58, 18], [60, 28], [52, 34], [46, 28]], '#4a3f34', 1.8); ink.line([[55, 23], [56, 23]], 2, '#f7f1de'); }, 9),
  /** 坐得直直的老牧羊犬；正式圖由 Codex 交（npc-list「國王」） */
  sheepdog: () => canvas(28, 31, 2, (ink) => {
    ink.g.scale(0.5, 0.5);
    ink.line([[14, 52], [5, 54], [3, 48]], 6, INK, 1, 0.6); ink.line([[14, 52], [6, 53]], 3, '#f7f1de', 1, 0.6);
    ink.poly([[12, 57], [10, 44], [16, 32], [26, 24], [38, 26], [41, 40], [39, 57]], '#3b3630', 2.2, 1, 1.2);
    ink.poly([[30, 26], [40, 28], [42, 42], [36, 48], [30, 38]], '#f7f1de', 1.2, 1, 1);
    for (const x of [33, 40]) { ink.line([[x, 40], [x, 58]], 5.4, INK, 1, 0.2); ink.line([[x, 41], [x, 57]], 3, '#f7f1de', 1, 0.2); }
    ink.poly([[24, 22], [25, 9], [33, 5], [42, 8], [44, 14], [53, 18], [52, 24], [42, 27], [31, 28]], '#3b3630', 2, 1, 0.6);
    ink.poly([[40, 16], [45, 15], [53, 18], [52, 24], [42, 26]], '#f7f1de', 1.2, 1, 0.5);
    ink.poly([[25, 10], [20, 14], [21, 24], [28, 18]], '#28241f', 1.6); ink.line([[50, 18], [53, 19]], 3.4, INK, 1, 0.1); ink.line([[40, 14], [41, 14]], 2.4, '#f7f1de', 1, 0.1); ink.line([[38, 10], [43, 11]], 1.8, '#f7f1de', 1, 0.2);
  }, 9),
  'dead-tree': () => canvas(92, 140, 2, (ink) => { ink.poly([[36, 136], [40, 84], [34, 50], [44, 52], [48, 20], [52, 54], [60, 60], [54, 90], [60, 136]], '#6b5a48', 2.2, 1, 1.6); for (const p of [[[42, 58], [22, 38], [14, 18]], [[54, 64], [74, 44], [82, 22]], [[24, 40], [10, 40]], [[72, 46], [86, 48]]] as Pt[][]) ink.line(p, 4, INK, 1, 1.4); ink.poly([[44, 60], [50, 60], [48, 96], [44, 92]], '#1f1610', 0); }, 6),
};

export type Prop = 'sign' | 'stone' | 'lamp' | 'lamp-lit' | 'chest' | 'chest-open' | 'desk' | 'ledger' | 'straw' | 'anvil';
export const PROPS: readonly Prop[] = ['sign', 'stone', 'lamp', 'lamp-lit', 'chest', 'chest-open', 'desk', 'ledger', 'straw', 'anvil'];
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
  } else if (kind === 'anvil') {
    ink.poly([[14, 82], [16, 62], [40, 62], [42, 82]], WASH.wood, 2.2); ink.line([[15, 70], [41, 70]], 1.6, INK, 0.7);
    ink.poly([[2, 47], [14, 44], [50, 44], [50, 52], [38, 54], [36, 62], [20, 62], [18, 54]], '#77736c', 2.2); ink.line([[14, 47], [48, 47]], 1.2, '#d8d4c8', 0.8);
    ink.line([[30, 42], [46, 32]], 3); ink.poly([[41, 26], [51, 32], [47, 39], [37, 33]], '#59554f', 1.8);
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
