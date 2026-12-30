import type { Term } from '../weather.ts';
import { habitatElevation } from './ecology.ts';

/**
 * 地上哪裡有雪，全遊戲只有這一份規則：大地圖的顏色和樹、城鎮的地面、天氣說的「雪地」都問這裡（docs/sky.md「積雪」）。
 * from 是開始有雪的高度，再往上 over 公尺就全白。洛恩在北緯 42 度，比臺灣冷，數字是設計值。
 */
const LINE: Record<Term, { from: number; over: number }> = {
  first: { from: 3750, over: 850 }, winter: { from: 650, over: 700 }, second: { from: 3150, over: 850 }, summer: { from: 4500, over: 850 },
};
/** 最背陽的坡，雪線可以低多少 */
const SHADE = 200;
/** 比這裡低，冬天也看不出雪：地磚不必重畫，雪的圖也不必抓 */
export const lowestSnow = 600;

/** 這一點積了幾成雪，0 到 1。lying 是故事說的，只會更多，不會更少 */
export function snowCover(x: number, y: number, z: number, term: Term = 'first', lying = 0): number {
  const story = Math.max(0, Math.min(1, lying)), { from, over } = LINE[term];
  if (story === 1 || z < Math.max(lowestSnow, from - SHADE)) return story;
  const north = habitatElevation(x, y + 3) - habitatElevation(x, y - 3);
  const t = Math.max(0, Math.min(1, (z - from + Math.max(-SHADE, Math.min(SHADE, north * .6))) / over));
  // 背陽的山腳也從薄霜起步，剛跨過最低雪線時不能一次鋪上整段坡向加成。
  const foot = Math.min(1, (z - lowestSnow) / 125);
  return Math.max(story, t * t * (3 - 2 * t) * foot * foot * (3 - 2 * foot));
}
