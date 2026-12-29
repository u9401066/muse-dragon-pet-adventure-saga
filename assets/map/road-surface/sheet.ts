/** 王國路面。皆以世界像素原寸重複，轉彎時只改筆畫方向。路寬是建議筆寬，不是通行判定。 */
import { HALF, SCALE } from '../../../src/engine/realm.ts';
import avenue from './avenue.webp';
import cart from './cart.webp';
import foot from './foot.webp';
import grass from './grass.webp';
import snow from './snow.webp';
import marsh from './marsh.webp';

export const surfaces = { avenue, cart, foot, grass, snow, marsh };
export const lanes = {
  大道: { key:'avenue', width:2*HALF.road*SCALE, shoulder:13, track:16 },
  車路: { key:'cart', width:(HALF.road+HALF.trail)*SCALE, shoulder:11, track:16 },
  小徑: { key:'foot', width:2*HALF.trail*SCALE, shoulder:9, track:0 },
} as const;
export const banks = { 草地:'grass', 雪地:'snow', 溼地:'marsh' } as const;
