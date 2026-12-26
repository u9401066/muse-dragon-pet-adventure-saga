/** 長明城的城堡與遺跡。正式圖由 Codex 交（docs/everlight-old-city.md），交件前用這裡畫的頂著 */
import { canvas, Ink, INK, type Pt } from './ink.ts';
import { dark, door, ivy, masonry, pane, roof } from './town.ts';

const SLATE = ['#6d7078', '#7b7f86', '#5f636c', '#747a80'], OLD = ['#8d8676', '#9b9484', '#7f7869', '#a69f8d'], BLACK = ['#4f4d4a', '#5b5854', '#45433f'], SAND = ['#b79f74', '#c4ac80', '#a89067'];
/** 城垛 */
const teeth = (ink: Ink, x: number, y: number, w: number, tone = '#b3a993') => { for (let a = x; a < x + w - 6; a += 17) ink.poly([[a, y], [a, y - 11], [a + 10, y - 11], [a + 10, y]], tone, 1.6, 1, 0.4); };
/** 圓塔：石牆、右側陰影、尖頂或城垛 */
function turret(ink: Ink, x: number, top: number, w: number, base: number, cap: 'cone' | 'flat', tones: readonly string[] = OLD): void {
  masonry(ink, x, top, w, base - top, tones, 10); dark(ink, [[x + w * 0.62, top], [x + w, top], [x + w, base], [x + w * 0.62, base]], 0.26);
  for (let y = top + 18; y < base - 40; y += 46) pane(ink, x + w / 2 - 5, y, 10, 18, false);
  if (cap === 'cone') roof(ink, [[x - 8, top + 6], [x + w / 2, top - w * 1.05], [x + w + 8, top + 6]], SLATE); else teeth(ink, x - 2, top, w + 8);
}
/** 斷牆：上緣高高低低 */
function broken(ink: Ink, x: number, base: number, tops: readonly number[], step: number, tones: readonly string[] = OLD): void {
  tops.forEach((h, i) => { masonry(ink, x + i * step, base - h, step + 1, h, tones, 10); });
  tops.forEach((h, i) => { if (i % 2) ink.blot(x + i * step + step / 2, base - h + 3, 9, '#6f7d3f', 0.5); });
}
/** 空的窗洞，看得見後面的天 */
const hole = (ink: Ink, x: number, y: number, w: number, h: number) => ink.poly([[x, y + h], [x, y + w / 2], [x + w / 2, y], [x + w, y + w / 2], [x + w, y + h]], '#3a3a38', 1.8, 1, 0.4);
const claws = (ink: Ink, x: number, y: number) => { for (let i = 0; i < 4; i++) ink.line([[x + i * 7, y], [x + i * 7 - 5, y + 30]], 2.4, '#2f2b26', 0.8, 0.5); };
const arch = (left: boolean) => () => canvas(64, 172, 2, (ink) => {
  const x = left ? 6 : 14; masonry(ink, x, 26, 44, 142, BLACK, 15);
  const lip: Pt[] = left ? [[30, 26], [30, 6], [64, 0], [64, 22], [50, 30], [50, 44]] : [[34, 26], [34, 6], [0, 0], [0, 22], [14, 30], [14, 44]];
  ink.poly(lip, '#55524d', 2.2); claws(ink, x + 14, 92); ivy(ink, left ? 8 : 52, 168, 70);
}, left ? 3 : 8);

export const OLD_CITY: Record<string, () => HTMLCanvasElement> = {
  'castle-hall': () => canvas(300, 300, 2, (ink) => {
    turret(ink, 6, 96, 50, 294, 'cone'); turret(ink, 244, 96, 50, 294, 'cone');
    masonry(ink, 50, 130, 200, 164, OLD, 13); teeth(ink, 52, 130, 200);
    masonry(ink, 104, 66, 92, 228, OLD, 13); roof(ink, [[94, 76], [150, 8], [206, 76]], SLATE);
    for (const x of [66, 216]) hole(ink, x, 168, 18, 46); hole(ink, 132, 104, 36, 52);
    door(ink, 150, 294, 50, 84, 2); ivy(ink, 56, 294, 90); ink.poly([[106, 300], [112, 293], [188, 293], [194, 300]], '#c9bea6', 1.6);
  }, 4),
  // 塔前廣場的大門：門板上有三個看不清的刻痕（docs/ending-program.md 第三節）
  'tower-door': () => canvas(76, 92, 2, (ink) => {
    masonry(ink, 2, 14, 72, 76, OLD, 11); door(ink, 38, 90, 52, 70, 2);
    for (const y of [40, 50, 60]) ink.line([[50, y], [58, y + 2]], 1.4, '#e3cfa2', 0.7, 0.5);
    ink.poly([[4, 92], [8, 86], [68, 86], [72, 92]], '#c9bea6', 1.4);
  }, 5),
  'ruin-tower': () => canvas(136, 190, 2, (ink) => {
    broken(ink, 10, 186, [168, 152, 118, 84, 52, 34], 19); hole(ink, 28, 70, 14, 30); hole(ink, 52, 118, 14, 30);
    for (let i = 0; i < 6; i++) ink.poly([[46 + i * 13, 180 - i * 9], [60 + i * 13, 180 - i * 9], [60 + i * 13, 186 - i * 9], [46 + i * 13, 186 - i * 9]], '#c9bea6', 1.2);
    ivy(ink, 14, 186, 120);
  }, 6),
  'ruin-keep': () => canvas(168, 200, 2, (ink) => {
    broken(ink, 6, 196, [176, 150, 162, 128, 140, 118, 158, 172], 19.5); for (const y of [44, 92, 140]) hole(ink, 36, y, 22, 26);
    for (const y of [70, 118]) hole(ink, 108, y, 16, 32); door(ink, 82, 196, 30, 52); ivy(ink, 150, 196, 110);
  }, 11),
  'castle-twin': () => canvas(172, 236, 2, (ink) => {
    turret(ink, 8, 76, 48, 230, 'cone', SAND); turret(ink, 116, 76, 48, 230, 'cone', SAND); masonry(ink, 54, 140, 64, 90, SAND, 11); teeth(ink, 55, 140, 64, '#c4ac80');
    ink.line([[56, 118], [86, 128], [116, 118]], 1.4, INK); ['#a4523a', '#f3e6c0', '#4f6b7a', '#c79a3e'].forEach((c, i) => ink.poly([[62 + i * 13, 122], [72 + i * 13, 123], [71 + i * 13, 138], [63 + i * 13, 137]], c, 1.2));
    door(ink, 86, 230, 28, 48);
  }, 9),
  'castle-ivy': () => canvas(172, 210, 2, (ink) => {
    turret(ink, 112, 54, 50, 206, 'flat'); masonry(ink, 10, 100, 106, 106, OLD, 12); teeth(ink, 12, 100, 104); door(ink, 58, 206, 28, 48);
    for (const x of [14, 30, 46, 74, 92, 110, 128, 148]) ivy(ink, x, 206, 130);
  }, 13),
  'ruin-wall': () => canvas(168, 96, 2, (ink) => { broken(ink, 6, 92, [78, 62, 70, 40, 24, 46, 30, 18], 19.5); hole(ink, 32, 40, 16, 30); for (const x of [96, 128, 152]) ink.poly([[x, 94], [x + 2, 84], [x + 13, 83], [x + 15, 94]], '#9b9484', 1.6); }, 15),
  columns: () => canvas(164, 128, 2, (ink) => { [12, 44, 76, 108, 140].forEach((x, i) => { const t = 18 + (i % 3) * 7; masonry(ink, x, t, 14, 104 - t + 14, SAND, 14); ink.poly([[x - 4, t], [x - 2, t - 7], [x + 16, t - 7], [x + 18, t]], '#c4ac80', 1.6); ink.poly([[x + 4, t - 7], [x + 6, t - 13], [x + 11, t - 12], [x + 12, t - 7]], '#5b5854', 1.2); ink.poly([[x - 5, 124], [x - 4, 117], [x + 18, 117], [x + 19, 124]], '#a89067', 1.6); }); }, 17),
  'arch-left': arch(true), 'arch-right': arch(false),
  'ship-base': () => canvas(160, 62, 2, (ink) => { for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, x = 80 + Math.cos(a) * 70, y = 34 + Math.sign(Math.sin(a)) * Math.sin(a) ** 2 * 20; ink.poly([[x - 6, y + 5], [x - 5, y - 4], [x + 5, y - 5], [x + 7, y + 5]], i % 3 ? '#6b675f' : '#7f7869', 1.5, 1, 0.8); } }, 19),
  'layer-wall': () => canvas(100, 112, 2, (ink) => { masonry(ink, 4, 80, 92, 28, BLACK, 14); masonry(ink, 8, 54, 86, 27, OLD, 11); masonry(ink, 6, 30, 84, 25, SAND, 9); masonry(ink, 14, 8, 70, 23, ['#a4523a', '#b3614a', '#97472f'], 6); }, 21),
  throne: () => canvas(76, 166, 2, (ink) => {
    ink.g.scale(1.58, 1.58);
    ink.poly([[6, 100], [6, 58], [42, 58], [42, 100]], '#6d4626', 2.2); ink.poly([[9, 60], [9, 14], [24, 3], [39, 14], [39, 60]], '#7a4d28', 2.4); ink.poly([[13, 56], [13, 20], [24, 11], [35, 20], [35, 56]], '#8a5f35', 1.4);
    ink.poly([[3, 64], [4, 54], [44, 54], [45, 64]], '#9a6d3c', 1.8); for (const x of [4, 38]) ink.poly([[x, 58], [x, 42], [x + 6, 42], [x + 6, 58]], '#6d4626', 1.6); dark(ink, [[30, 14], [39, 14], [39, 100], [30, 100]], 0.25);
  }, 23),
};
