import { expect, test } from 'bun:test';
import { FogUpload } from './fogUpload.ts';
import { Mist } from './Mist.ts';

test('讀檔後沿地圖邊緣行走，霧紋局部上傳，繪圖中斷時仍保留足跡', () => {
  const width = 600, height = 840;
  const paper = { width, height, data: new Uint8ClampedArray(width * height * 4) } as ImageData;
  const mist = new Mist(paper), upload = new FogUpload();
  let full = 0, lost = false, writes = 0;
  const sent: number[][] = [];
  const patch = { canvas: { width: 0, height: 0 }, putImageData() {} };
  const canvas = { ownerDocument: { createElement: () => ({ getContext: () => patch }) } };
  const gl = {
    RGBA: 6408, LINEAR: 9729, isContextLost: () => lost,
    texSubImage2D(_t: number, _m: number, x: number, y: number) {
      sent.push([x, y, patch.canvas.width, patch.canvas.height]);
    }
  };
  const source = { flipY: true, glTexture: {
    width, height, mipLevel: 0, format: gl.RGBA, webGLTexture: {}, pixels: canvas, flipY: true,
    minFilter: gl.LINEAR, renderer: { gl, glTextureUnits: { bind() {} }, glWrapper: { updateTexturing() {} } }
  }};
  const tex = { source: [source], context: { canvas, putImageData() { writes++; } }, refresh() { full++; } };
  const walk = (x: number, y: number, first = false) => {
    if (mist.clear(x, y, 5.5)) upload.paint(tex as unknown as Parameters<FogUpload['paint']>[0], paper, x, y, 5.5, first);
  };
  walk(300, 420, true);
  walk(0, 0);
  walk(599.5, 839.5);
  source.flipY = source.glTexture.flipY = false;
  walk(599, 0);
  expect(sent).toEqual([[0, 824, 16, 16], [584, 0, 16, 16], [584, 0, 16, 16]]);
  lost = true;
  walk(0, 839);
  lost = false;
  expect(writes).toBe(5);
  expect(full).toBe(1);
  expect(sent.length).toBe(3);
  // 不支援局部更新的濾鏡走原引擎路徑，純 Canvas 只需更新畫布。
  source.glTexture.minFilter = 9987;
  walk(45, 45);
  tex.source.length = 0;
  walk(92, 45);
  expect(full).toBe(2);
  expect(writes).toBe(7);
  expect(sent.length).toBe(3);
});
