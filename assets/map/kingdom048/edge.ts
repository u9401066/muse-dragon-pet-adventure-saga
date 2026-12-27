/** 地磚、橋面與裱好的觀察牌不再改筆畫。只登記原畫布和整張圖框，
 * 避免可編輯貼圖在建立時同步讀回所有像素，另存一份 ImageData。 */
interface FixedTextures {
  create(key: string, canvas: HTMLCanvasElement): {
    add(name: string, source: number, x: number, y: number, w: number, h: number): unknown;
  } | null;
}
export function fixedCanvas(textures: FixedTextures, key: string, canvas: HTMLCanvasElement) {
  textures.create(key, canvas)?.add('__BASE', 0, 0, 0, canvas.width, canvas.height);
}

/** 只安排視野外的工作。轉彎、縮放或讀檔時直接換掉待辦，不另設計時器。 */
export class EdgeWork {
  private trees: string[] = [];
  private soil: string[] = [];
  private pause = false;
  plan(trees: string[], soil: string[]) {
    this.trees = trees;
    this.soil = soil;
  }
  step(plant: (key: string) => void, lay: (key: string) => void) {
    if (this.pause) { this.pause = false; return; }
    const tree = this.trees.shift();
    if (tree !== undefined) plant(tree);
    else {
      const tile = this.soil.shift();
      if (tile === undefined) return;
      lay(tile);
    }
    this.pause = true;
  }
}
