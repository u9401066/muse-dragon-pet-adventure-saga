import { sample } from '../../../src/engine/realm.ts';
import type { Growth } from '../../../src/ui/world/land.ts';

/** 跨圖塊共用相同的候選點。相鄰區塊各看一圈，只留下自己這一側的樹根。 */
export const halo = 116;
export function crowds(a: Growth, b: Growth) {
  const small = Math.min(a.h,b.h) < 45;
  // 樹冠可前後錯落，避免相同輪廓疊在一起。低矮的花與動物留空間。
  const width = Math.min(halo,(a.w+b.w) * (small ? .4 : a.key === b.key ? .38 : .3));
  const height = Math.min(halo,(a.h+b.h) * (small ? .38 : .25));
  return ((a.x-b.x)/width)**2 + ((a.y-b.y)/height)**2 < 1;
}

export function spaced(all: Growth[], x: number, y: number, size: number) {
  const rank = all.map(a => (a.key === 'lily' ? 0 : a.h < 45 ? 2 : 1) +
    sample(Math.round(16*a.x), Math.round(16*a.y), 703));
  return all.filter((a,i) => {
    if (a.x < x || a.x >= x + size || a.y < y || a.y >= y + size) return false;
    return !all.some((b,j) => {
      if (i === j || Math.abs(a.x-b.x) >= halo || Math.abs(a.y-b.y) >= halo) return false;
      const priority = rank[j]! - rank[i]! || a.x - b.x || a.y - b.y || j - i;
      return priority > 0 && crowds(a,b);
    });
  });
}
