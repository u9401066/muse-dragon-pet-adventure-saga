import type Phaser from 'phaser';
import { lively, rich } from '../../../src/ui/world/fx/level.ts';
import { PERSPECTIVE, type Lens } from '../../../src/ui/world/fx/perspective.ts';
import type { Light } from './sun.ts';

// 色階以林間溪橋為準。暗部減少紅黃偏色，讓蕨叢與泥路分開。
// 亮部仍保有陽光的暖色。每列最後一格是以 255 為單位的偏移，透明度維持原值。
const woods = [
   1.300, -.107, -.007, 0, -30,
   -.017, 1.212, -.015, 0, -24,
   -.035,  .010, 1.129, 0,  -6,
       0,     0,     0, 1,   0,
];

/** 只在有 WebGL 的大地圖和戶外城鎮掛一個調色器，每個像素只取樣一次。
 * 不銳化、不讀回畫面。相機隨場景銷毀時，Phaser 會一併回收濾鏡。 */
export class FieldGrade {
  private lens?: Lens;
  // 城裡的紅瓦和膚色本來就較飽和，雪地也要保留亮部的紋理。
  constructor(private camera: Phaser.Cameras.Scene2D.Camera, private weight = 1) {}

  update(light: Light, veil: number, eye?: number) {
    // 以實際繪圖像素估算中間畫布。省電或自動降級要移除，透明濾鏡仍會佔用整張畫布。
    const {width, height, filters} = this.camera;
    const limit = rich() === 'full' ? 3_000_000 : 1_500_000;
    const amount = (1 - light.night) * (1 - .5 * (light.dawn + light.dusk)) * veil * this.weight;
    if (!lively() || !width || !height || width * height > limit || amount < .01) {
      if (this.lens) {
        filters.internal.remove(this.lens);
        delete this.lens;
      }
      return;
    }
    if (!this.lens) {
      this.lens = filters.internal.addColorMatrix();
      this.lens.colorMatrix.set(woods);
      if (eye !== undefined) {
        this.lens.renderNode = PERSPECTIVE;
        this.lens.air = [0, .5, 0, 0];
      }
    }
    this.lens.colorMatrix.alpha = amount;
    const air = this.lens.air;
    if (air) {
      air[0] = amount;
      air[1] = Math.min(.65, Math.max(.35, eye ?? .5));
      air[2] = light.dawn + light.dusk;
      air[3] = light.side;
    }
  }
}
