import { paintPause } from '../../runtime/paintPause.ts';

import type { Zone } from '../../../src/content/schema.ts';

// 野外底圖只用地格和房屋落影，居民、佈告與劇情痕跡等進場後才畫。
const stamp = (z: Zone) => JSON.stringify([z.id, z.rows, z.ground, z.water, z.term,
  z.objects.filter(o => o.kind === 'building').map(o => [o.at, o.size])]);

/** 等立牌時先鋪一張底圖。新目的地會撤掉舊工作，不讓慢網路回來的舊圖蓋掉新圖。 */
export class FloorDraft<S extends { width: number } = HTMLCanvasElement> {
  private id = 0;
  private ready?: { key: string; image: S };
  private discard() {
    this.id++;
    if (this.ready) {
      this.ready.image.width = 0;
      delete this.ready;
    }
  }
  take(zone: Zone) {
    if (this.ready && this.ready.key === stamp(zone)) {
      const { image } = this.ready;
      delete this.ready;
      this.id++;
      return image;
    }
    this.discard();
    return null;
  }
  async prepare(zone: Zone | undefined, tiles: Promise<void>, paint: (zone: Zone) => Generator<void, S>) {
    this.discard();
    if (!zone) return;
    const id = this.id, key = stamp(zone);
    await tiles;
    if (id !== this.id) return;
    const layers = paint(zone);
    let start = performance.now();
    while (id === this.id) {
      const next = layers.next();
      if (next.done) { this.ready = { key, image: next.value }; return; }
      // 只在各層之間讓出主執行緒，畫布、材質與亂數序列都沿用。
      if (performance.now() - start > 4) {
        await paintPause();
        start = performance.now();
      }
    }
  }
}
