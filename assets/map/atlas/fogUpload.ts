import type Phaser from 'phaser';

/** 保留完整霧圖供 Canvas、復訪與 WebGL 還原使用。一般步行只送出腳邊的一小塊。 */
export class FogUpload {
  private patch?: CanvasRenderingContext2D | null;

  paint(tex: Phaser.Textures.CanvasTexture, paper: ImageData, cx: number, cy: number, radius: number, full: boolean) {
    const g = tex.context;
    if (full) {
      g.putImageData(paper, 0, 0);
      tex.refresh();
      return;
    }
    const left = Math.floor(cx - radius), top = Math.floor(cy - radius);
    const width = Math.ceil(cx + radius) - left, height = Math.ceil(cy + radius) - top;
    g.putImageData(paper, 0, 0, left, top, width, height);

    const source = tex.source[0], target = source?.glTexture;
    if (!target) return; // Canvas 直接顯示上面的畫布。
    const { renderer } = target, gl = renderer.gl;
    // Phaser 還原時會從 target.pixels 的完整畫布重新建立紋理。
    if (gl.isContextLost()) return;
    // 尺寸取 16 的倍數，位置靠邊時向內挪。避免每一步因小數進位重配畫布。
    const side = Math.ceil(Math.max(width, height) / 16) * 16;
    if (side > 96 || side > Math.min(paper.width, paper.height) ||
        !target.webGLTexture || target.pixels !== g.canvas || target.mipLevel !== 0 ||
        target.width !== paper.width || target.height !== paper.height ||
        target.format !== gl.RGBA || target.flipY !== source.flipY ||
        (target.minFilter !== gl.LINEAR && target.minFilter !== gl.NEAREST) ||
        !renderer.glTextureUnits?.bind || !renderer.glWrapper?.updateTexturing || !gl.texSubImage2D) {
      tex.refresh();
      return;
    }
    if (this.patch === undefined) this.patch = g.canvas.ownerDocument.createElement('canvas').getContext('2d');
    const patch = this.patch;
    if (!patch || patch.isContextLost?.()) { tex.refresh(); return; }
    const x = Math.max(0, Math.min(left, paper.width - side));
    const y = Math.max(0, Math.min(top, paper.height - side));
    if (patch.canvas.width !== side) patch.canvas.width = patch.canvas.height = side;
    // 兩張畫布同樣從 ImageData 寫入，保留 Canvas 預乘透明度的取整方式，不讀回像素。
    patch.putImageData(paper, -x, -y, x, y, side, side);
    // 沿用 Phaser 4 WebGLTextureWrapper 的綁定與解包狀態，讓引擎記錄和 GPU 一致。
    renderer.glTextureUnits.bind(target, 0);
    renderer.glWrapper.updateTexturing({ texturing: { flipY: target.flipY, premultiplyAlpha: target.pma } });
    try {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, target.flipY ? paper.height - y - side : y,
        gl.RGBA, gl.UNSIGNED_BYTE, patch.canvas);
    } catch {
      // 若瀏覽器拒用小畫布上傳，這次進場後續都交給 Phaser 整張更新。
      this.patch = null;
      tex.refresh();
    }
  }
}
