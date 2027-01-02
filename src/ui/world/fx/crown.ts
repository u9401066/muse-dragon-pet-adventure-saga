import type Phaser from 'phaser';
import { townSpecies } from '../../../../assets/map/horizon/grove.ts';
import { lively } from './level.ts';

type Image = Phaser.GameObjects.Image;
type Camera = Phaser.Cameras.Scene2D.Camera & { readonly rotation?: number };
export const CROWN = 'KingdomCrown';

/** 讀檔落在樹根同一條水平線時，後串流進場的樹不能蓋過先進場的角色。
 * 只調整同排的繪製順序，幹的位置、通行和人物在樹後時的淡出判斷都保留。 */
export const crownDepth = (foot: number) => foot - .01;

/** 城內的 T 格有時已換成矮叢或岩石。只借用確定是樹的原立牌，換季和個體化後仍是同一棵。 */
export function bindCrown(img: Image, site: 'town' | 'field') {
  if (!img.customRenderNodes || 'Transformer' in img.customRenderNodes || img.displayHeight < 56 || !lively()) return;
  if (site === 'town') {
    const name = img.texture.key.replace(/^town-/, '').replace(/~.*|-tree-\d+-\d+$/, '');
    if (!townSpecies(name)) return;
  }
  img.setRenderNodeRole('Transformer', CROWN);
}

/** 沿樹幹高度做線性位移。先由 Phaser 處理翻面、風吹與取整，僅改這一筆要送出的頂點。
 * TransformMatrix.setQuad 的實際順序是左上、左下、右下、右上，翻面時上緣仍是 0、6。 */
export function projectCrown(quad: Float32Array, img: Image, camera: Camera) {
  const p = img.originY, view = camera.worldView;
  if (!lively() || camera.rotation || !view.width || img.flipY || img.isCropped || img.frame.trimmed ||
      p < .85 || p > 1 || img.displayHeight < 56) return;
  const side = Math.max(-1, Math.min(1, (img.x - view.centerX) * 2 / view.width));
  // 高樹離眼睛較近。南北走時只讓高處枝梢略微伸縮，邊界與折返都依當前鏡頭計算。
  const h = img.displayHeight;
  const vertical = view.height ? Math.max(-1, Math.min(1, (img.y - view.centerY) * 2 / view.height)) : 0;
  const top = side * Math.min(8, (h - 56) * .07, 3.5 + (h - 106) * .02) * camera.zoom;
  const rise = vertical * Math.min(4, Math.max(0, h - 100) * .017) * camera.zoom;
  // 原點通常在圖高 96% 處，沿原點插值後位移恰為零，根下的透明留白也一起算。
  const base = top * (1 - 1/p);
  quad[0] = quad[0]! + top;
  quad[6] = quad[6]! + top;
  quad[2] = quad[2]! + base;
  quad[4] = quad[4]! + base;
  const foot = rise * (1 - 1/p);
  quad[1] = quad[1]! + rise;
  quad[7] = quad[7]! + rise;
  quad[3] = quad[3]! + foot;
  quad[5] = quad[5]! + foot;
}

/** 共用原批次、色彩與紋理。非主鏡頭、容器及 Canvas 保持原投影。 */
export function crownNodes(phaser: typeof Phaser) {
  const Base = phaser.Renderer.WebGL.RenderNodes.TransformerImage;
  if (!Base) return {};
  return {
    [CROWN]: class extends Base {
      constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
        super(manager, { name: CROWN });
      }
      override run(context: Phaser.Renderer.WebGL.DrawingContext, obj: Phaser.GameObjects.GameObject,
        texture: Phaser.Renderer.WebGL.RenderNodes.RenderNode, parent?: Phaser.GameObjects.Components.TransformMatrix, element?: object) {
        super.run(context, obj, texture, parent, element);
        if (!parent && context.camera && context.camera === obj.scene.cameras.main)
          projectCrown(this.quad, obj as Image, context.camera);
      }
    },
  };
}
