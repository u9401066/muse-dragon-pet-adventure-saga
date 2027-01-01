/** 由 assets/ref/field-motion/publish.cjs 產生，依側、正、背各八格。 */
import s0 from './walk-straw-guard.webp';
import s1 from './walk-lost-courier-horse.webp';
import s2 from './walk-windless-griffin.webp';

export const motionSheets = new Map<string, { url: string; w: number; h: number; tall: number; right: boolean }>([
  ['straw-guard', { url: s0, w: 170, h: 168, tall: 153, right: false }],
  ['lost-courier-horse', { url: s1, w: 176, h: 166, tall: 153, right: false }],
  ['windless-griffin', { url: s2, w: 254, h: 132, tall: 118, right: false }],
]);
