import type Phaser from 'phaser';
import { bindCrown } from './crown.ts';
import type { Zone } from '../../../content/schema.ts';
import type { Weather } from '../../../engine/weather.ts';
import { FieldGrade } from '../../../../assets/map/daylight/grade.ts';
import { SunBeams } from '../../../../assets/map/daylight/beams.ts';
import { Reflection } from '../../../../assets/map/daylight/reflection.ts';
import type { Light } from '../../../../assets/map/daylight/sun.ts';
import { able, rich, lively } from './level.ts';

type Image = Phaser.GameObjects.Image;
export type Visit = (image: Image, tree: boolean) => void;
export type Scenery = (visit: Visit) => void;
type Sky = Pick<Weather, 'cloud'|'fog'|'rain'|'snow'|'still'>;

// 借用原有立牌的四角顏色，不多畫一張樹。根部偏冷，背光一側深一些。
function shade(base: number, k: number) {
  const r = Math.round((base >> 16 & 255) * (1 - .29 * k));
  const g = Math.round((base >> 8 & 255) * (1 - .21 * k));
  const b = Math.round((base & 255) * (1 - .09 * k));
  return r << 16 | g << 8 | b;
}

export class TreeLight {
  private tinted = new Map<Image, number>();

  clear() {
    for (const [img, pair] of this.tinted) {
      // 鎮上劇情恢復色彩時會自行重設四角。只收回我們上次畫的顏色。
      if (!img.active || img.tintBottomLeft * 0x1000000 + img.tintBottomRight !== pair) continue;
      img.tintBottomLeft = img.tintTopLeft;
      img.tintBottomRight = img.tintTopRight;
    }
    this.tinted.clear();
  }
  update(trees: readonly Image[], light: Light, strength: number) {
    this.clear();
    const k = strength * (1 - light.night);
    if (k < .025) return;
    for (const img of trees) {
      if (img.flipY || img.tintBottomLeft !== img.tintTopLeft || img.tintBottomRight !== img.tintTopRight) continue;
      const side = (img.flipX ? -1 : 1) * light.side;
      img.tintBottomLeft = shade(img.tintTopLeft, k * (.70 - .3 * side));
      img.tintBottomRight = shade(img.tintTopRight, k * (.70 + .3 * side));
      this.tinted.set(img, img.tintBottomLeft * 0x1000000 + img.tintBottomRight);
    }
  }
}

/** 只從載入的地塊或城內的遮擋物取樣。角色、地磚、陰影和光源不會被算進去。 */
export class NearField {
  readonly trees: Image[] = [];
  readonly banks: Image[] = [];
  private x = -Infinity;
  private y = -Infinity;
  private wait = 0;
  constructor(private view: Phaser.Geom.Rectangle, private site?: 'town' | 'field') {}
  private take: Visit = (img, tree) => {
    if (!img.active || !img.visible || img.displayHeight < 32) return;
    const { x, y, right, bottom } = this.view;
    const margin = tree ? Math.max(190, img.displayWidth * .65) : 190;
    if (img.x < x - margin || img.x > right + margin || img.y < y - 190 ||
        img.y > bottom + (tree ? Math.max(190, img.displayHeight) : 190)) return;
    // 只在近景緩衝帶掛節點。進城不用掃整座城的樹種，掛上後交給繪圖節點逐格投影。
    if (tree && this.site) bindCrown(img, this.site);
    this.banks.push(img);
    if (!tree || img.displayHeight < 60) return;
    const pad = img.displayWidth * .65;
    if (img.x > x - pad && img.x < right + pad && img.y > y - 54 && img.y < bottom + img.displayHeight)
      this.trees.push(img);
  };
  // 轉彎和折返保留同一批近景，視窗突然移位時當格重查。
  update(visit: Scenery, delta: number) {
    const {centerX, centerY} = this.view;
    this.wait -= delta;
    if (this.wait > 0 && Math.abs(this.x-centerX) < 54 && Math.abs(this.y-centerY) < 54) return false;
    this.wait = 160;
    this.x = centerX; this.y = centerY;
    this.trees.length = this.banks.length = 0;
    visit(this.take);
    // 先挑視窗裡真正看得到的樹，沿用相同左右順序，避免地磚交接時閃爍。
    this.trees.sort((a,b) => a.y - b.y || a.x - b.x);
    return true;
  }
  clear() {
    this.wait = this.banks.length = this.trees.length = 0;
  }
}

/** 大地圖和戶外街景共用同一份日照、天氣與效能設定。接地色隨底圖烘焙，不佔逐格預算。 */
export class Landscape {
  private readonly grade: FieldGrade;
  private readonly near: NearField;
  private readonly shade = new TreeLight();
  private readonly beams: SunBeams;
  private water?: Reflection | null;
  private enabled = false;
  lit = false;

  constructor(private scene: Phaser.Scene, private still: boolean, private town?: Zone) {
    const camera = scene.cameras.main;
    this.grade = new FieldGrade(camera, town?.ground === 'snow' ? .45 : town ? .75 : 1);
    this.near = new NearField(camera.worldView, still || !able(scene) ? undefined : town ? 'town' : 'field');
    this.beams = new SunBeams(scene);
  }

  update(visit: Scenery, sky: Sky, light: Light, veil: number, eyeY: number, delta: number, held: boolean) {
    const camera = this.scene.cameras.main, view = camera.worldView;
    const on = lively() && camera.width > 0 && camera.height > 0;
    if (!on && !this.enabled) return;
    this.enabled = on;
    const high = rich() === 'full';
    const paused = held || sky.still || this.still;
    const strength = on ? veil * (1 - sky.cloud) * (1 - sky.fog) * Math.max(0, 1 - 4 * (sky.rain + sky.snow)) : 0;
    this.grade.update(light, veil, view.height ? 1 - (eyeY - view.y) / view.height : .5);
    if (on) {
      if (this.near.update(visit, delta)) this.shade.update(this.near.trees, light, strength);
    } else {
      this.near.clear();
      this.shade.clear();
    }
    this.lit = strength * (1 - light.night) > .015 && this.near.trees.length > 0;
    this.beams.update(this.near.trees, light, strength, on ? high ? 5 : 3 : 0, paused ? 0 : delta);
    if (on && !this.still && this.water === undefined) this.water = Reflection.make(this.scene, this.town);
    this.water?.update(delta, paused, light, on ? high ? 1 : .6 : 0, this.near.banks);
  }
}
