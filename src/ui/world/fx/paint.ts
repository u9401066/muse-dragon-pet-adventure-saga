/** 著色器的共用零件：建立一片會自己畫的長方形，以及可以接續拼貼的雜訊圖 */
import type Phaser from 'phaser';

export type Set = (name: string, value: unknown) => void;
/** samplers 依序對到 textures；沒有加進場景，要顯示的自己 add.existing */
export function paint(scene: Phaser.Scene, name: string, fragmentSource: string, samplers: readonly string[], textures: string[], setupUniforms: (set: Set) => void, w: number, h: number): Phaser.GameObjects.Shader {
  const config = { name, fragmentSource, setupUniforms, initialUniforms: Object.fromEntries(samplers.map((s, i) => [s, i])) };
  return scene.make.shader({ config, x: 0, y: 0, width: w, height: h, textures } as unknown as Phaser.Types.GameObjects.Shader.ShaderConfig, false);
}

/** Phaser 4.3 的 renderImmediate 會把自己附加到繪製清單，貼圖相機又不參加場景每格的 preRender。
 * 貼圖用的是沒有 preRender 的 BaseCamera，只收回上一筆自己的紀錄，保留主相機與輸入判定。 */
export function paintNow(shader: Phaser.GameObjects.Shader): void {
  const camera = shader.drawingContext?.camera;
  if (shader.renderToTexture && camera?.isSceneCamera === false && camera !== shader.scene.cameras.main) {
    const list = camera.renderList;
    if (list[list.length - 1] === shader) list.pop();
  }
  shader.renderImmediate();
}

/** 128 × 128，四邊接得起來。紅綠是斜度（水面的折光用），藍是高低（雲影用）。每次開遊戲只算一次 */
export function noise(scene: Phaser.Scene): string {
  const key = 'fx-noise', S = 128;
  if (scene.textures.exists(key)) return key;
  let seed = 4127;
  const rnd = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  const height = new Float32Array(S * S);
  for (const [cells, amp] of [[4, .5], [8, .27], [16, .15], [32, .08]] as const) {
    const grid = Float32Array.from({ length: cells * cells }, rnd), at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)]!;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x * cells / S, v = y * cells / S, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
      height[y * S + x]! += amp * ((at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q);
    }
  }
  const el = document.createElement('canvas'); el.width = el.height = S;
  const g = el.getContext('2d')!, px = g.createImageData(S, S), h = (x: number, y: number) => height[((y + S) % S) * S + (x + S) % S]!;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    px.data[i] = 128 + (h(x + 1, y) - h(x - 1, y)) * 1150; px.data[i + 1] = 128 + (h(x, y + 1) - h(x, y - 1)) * 1150;
    px.data[i + 2] = Math.min(255, Math.max(0, (h(x, y) - .2) * 425)); px.data[i + 3] = 255;
  }
  g.putImageData(px, 0, 0);
  scene.textures.addCanvas(key, el);
  return key;
}
