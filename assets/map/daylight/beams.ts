import type Phaser from 'phaser';
import { sample } from '../../../src/engine/realm.ts';
import type { Light } from './sun.ts';

type Image = Phaser.GameObjects.Image;
type Tree = Pick<Image, 'active' | 'visible' | 'alpha' | 'x' | 'y' | 'displayWidth' | 'displayHeight' | 'originX' | 'originY'>;
const key = 'daylight-leaf-gaps';
const width = 160, height = 192, floor = 80;

// 城裡和野外共用一張圖，葉隙間的光柱和地上斑駁的亮點分兩格。
// 第一次遇到樹才上傳，之後只改位置與透明度，沒有逐格重畫或讀回像素。
function gaps(scene: Phaser.Scene) {
  const canvas = scene.game.canvas.ownerDocument.createElement('canvas');
  canvas.width = width;
  canvas.height = height + 2 + floor;
  const g = canvas.getContext('2d');
  if (!g) return false;
  // 一大兩小的透光帶，細絲沿著主軸散開，兩端淡出。
  const stripe = g.createLinearGradient(0, 0, width, 0);
  for (const [x, a] of [
    [0,0], [.12,.05], [.21,.26], [.23,.09], [.32,.17], [.38,.56], [.42,.26],
    [.5,.68], [.57,.35], [.62,.14], [.72,.09], [.77,.28], [.79,.11], [1,0],
  ] as const) stripe.addColorStop(x, 'rgba(255,235,184,' + a + ')');
  g.fillStyle = stripe;
  g.fillRect(0, 0, width, height);
  const veil = g.createLinearGradient(0, 0, 0, height);
  veil.addColorStop(0, '#0000');
  veil.addColorStop(.28, '#000a');
  veil.addColorStop(.68, '#000f');
  veil.addColorStop(1, '#0000');
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = veil;
  g.fillRect(0, 0, width, height);
  g.globalCompositeOperation = 'source-over';
  g.translate(width / 2, height + 2 + floor / 2);
  const spot = (x: number, y: number, rx: number, ry: number, angle: number, strength: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(rx, ry);
    const sun = g.createRadialGradient(0, 0, .06, 0, 0, 1);
    sun.addColorStop(0, '#fff3d8');
    sun.addColorStop(.55, '#ffe5aa80');
    sun.addColorStop(1, '#ffdeb000');
    g.globalAlpha = strength;
    g.fillStyle = sun;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  spot(0, 0, 74, 34, 0, .34);
  for (let i = 0; i < 13; i++) {
    const x = sample(i, 8, 3) * 108 - 54, y = sample(i, 7, 4) * 38 - 19;
    spot(x, y, 18, 8, -.3, .40);
    for (let j = 0; j < 5; j++) {
      spot(x + sample(i, j, 5) * 22 - 11, y + sample(i, j, 6) * 14 - 7,
        2 + sample(i, j, 7) * 7, 3, sample(i, j, 8) - .6, .94);
    }
  }
  const atlas = scene.textures.create(key, canvas);
  if (!atlas) return false;
  atlas.add('shaft', 0, 0, 0, width, height);
  atlas.add('flecks', 0, 0, height + 2, width, floor);
  return true;
}

const live = (tree: Tree) => tree.active && tree.visible && tree.alpha >= .1 && tree.displayHeight >= 60;

/** 只用共用模組已篩好的樹。兩格同材質、同深度，讓 WebGL 能合批，
 * 排在草地上方和立牌後方，樹幹、隊伍與招牌都能遮掉後面的光。 */
export class SunBeams {
  private pool: {shaft: Image; flecks: Image; tree: Tree | null; gain: number}[] = [];
  private seconds = 0;
  constructor(private scene: Phaser.Scene) {}

  update(trees: readonly Tree[], light: Light, strength: number, limit: number, dt: number) {
    const lit = strength * (1 - light.night);
    const step = Math.min(dt, 80);
    this.seconds += step / 1000;
    const slots = lit > .015 ? limit : 0;
    // 轉向時樹列會重新排序。原樹還在就留住它，離開鏡頭才淡出並把這一對圖交給新樹。
    // 入夜、省電、樹已卸載則當格收掉。停格時不改變原本的亮度。
    for (let i = 0; i < this.pool.length; i++) {
      const slot = this.pool[i]!, tree = slot.tree;
      if (!tree) continue;
      if (i < slots && live(tree)) {
        if (trees.includes(tree)) continue;
        slot.gain = step ? slot.gain - step / 180 : 0;
        if (slot.gain > 0) continue;
      }
      slot.tree = null;
      slot.shaft.setVisible(false); slot.flecks.setVisible(false);
    }
    let next = 0;
    for (let i = 0; i < slots; i++) {
      let slot = this.pool[i];
      if (!slot?.tree) {
        let fresh: Tree | undefined;
        while (next < trees.length) {
          const item = trees[next++]!;
          if (live(item) && !this.pool.some(s => s.tree === item)) { fresh = item; break; }
        }
        if (!fresh) continue;
        if (!slot) {
          if (!i && !this.scene.textures.exists(key) && !gaps(this.scene)) return;
          const sprite = (frame: string) => this.scene.add.image(0, 0, key, frame).setDepth(-3.6).setBlendMode('ADD');
          slot = {shaft: sprite('shaft').setOrigin(.5, 0), flecks: sprite('flecks'), tree: null, gain: 0};
          this.pool.push(slot);
        }
        slot.tree = fresh;
        slot.gain = step ? 0 : 1;
      }
      const {shaft, flecks, tree} = slot;
      if (slot.gain < 1 && trees.includes(tree)) slot.gain = Math.min(1, slot.gain + step / 240);
      // 依樹腳決定透光的枝梢，鏡頭移動、地磚換頁都不重新抽位置。
      const seed = sample(tree.x, tree.y, 511), sway = Math.sin(this.seconds * .81 + seed * 21);
      const w = tree.displayWidth, h = tree.displayHeight, span = Math.min(176, w * .31 + h * .46);
      const x = tree.x + w * (.5 - tree.originX + (seed > .5 ? .14 : -.14) + sway * .012);
      const y = tree.y - h * (tree.originY - .18);
      // 上午從東邊照來，越過中天後逐漸轉向西側，和樹影沿同一方向移動。
      const dy = tree.y - y + h * (.08 + seed * .1);
      const dx = Math.min(h, w) * (.05 + .34 * light.side) + span * .019 * sway;
      const alpha = lit * slot.gain * tree.alpha * (.92 + .08 * sway);
      shaft.setVisible(true).setPosition(x, y).setRotation(-Math.atan2(dx, dy))
        .setDisplaySize(span, Math.hypot(dx, dy)).setFlipX(seed > .5).setAlpha(.36 * alpha);
      flecks.setVisible(true).setPosition(x + dx, y + dy).setRotation((seed - .5) * .6)
        .setDisplaySize(span, span * .50).setFlipX(seed > .5).setAlpha(Math.min(.17, .055 + h * .00038) * alpha);
    }
  }
}
