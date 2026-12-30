import { competes, woody } from './stand.ts';
import { lowPlant } from './roadside.ts';
import { sample } from '../../../src/engine/realm.ts';
import type { Growth } from '../../../src/ui/world/land.ts';

/** 跨圖塊共用相同的候選點。相鄰區塊各看一圈，只留下自己這一側的樹根。 */
export const halo = 116;
export function crowds(a: Growth, b: Growth) {
  const small = Math.min(a.h,b.h) < 45;
  if (!small && woody(a) && woody(b)) return competes(a,b,halo);
  // 樹冠可前後錯落，避免相同輪廓疊在一起。低矮的花與動物留空間。
  const width = Math.min(halo,(a.w+b.w) * (small ? .4 : a.key === b.key ? .38 : .3));
  const height = Math.min(halo,(a.h+b.h) * (small ? .38 : .25));
  return ((a.x-b.x)/width)**2 + ((a.y-b.y)/height)**2 < 1;
}

export function crowdedBy(a: Growth, b: Growth) {
  if (crowds(a,b)) return true;
  // 低草與高物件在不同深度，為地形投影的相對落差多留一小圈。
  if (lowPlant(a.key) && !lowPlant(b.key))
    return Math.abs(a.x-b.x)<(a.w+b.w)*.44 && Math.abs(a.y-b.y)<Math.min(halo,(a.h+b.h)*.41 + 12);
  return false;
}

export function spaced(all: Growth[], x: number, y: number, size: number) {
  const rank = all.map(a => (lowPlant(a.key) ? -1 : a.key === 'lily' ? 0 : a.h < 45 ? 2 : 1) +
    sample(Math.round(16*a.x), Math.round(16*a.y), 703));
  return all.filter((a,i) => {
    if (a.x < x || a.x >= x + size || a.y < y || a.y >= y + size) return false;
    return !all.some((b,j) => {
      if (i === j || Math.abs(a.x-b.x) >= halo || Math.abs(a.y-b.y) >= halo) return false;
      const priority = rank[j]! - rank[i]! || a.x - b.x || a.y - b.y || j - i;
      if (priority <= 0) return false;
      return crowdedBy(a,b);
    });
  });
}

/** 同一張大地圖走回頭路時只重建畫面。保留最近的配置資料，絕不留場景物件或貼圖。 */
export class PlantLayout {
  private tiles = new Map<string, Growth[]>();
  get(key: string, plan: () => Growth[], missing?:ReadonlySet<string>) {
    const layout = this.tiles.get(key) ?? plan();
    this.tiles.delete(key);
    // 缺圖時的空林地只能暫時顯示，不留給回頭路。
    if (missing?.size) return layout;
    this.tiles.set(key, layout);
    if (this.tiles.size > 64) this.tiles.delete(this.tiles.keys().next().value!);
    return layout;
  }
  clear() { this.tiles.clear(); }
}
