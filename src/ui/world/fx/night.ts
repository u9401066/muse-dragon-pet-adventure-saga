/** 夜裡的燈光：把整個畫面的明暗算在一張小圖上，再放大蓋回去。燈照得到的地方退掉夜色、染上暖光，人背著燈的那一側有影子 */
import type Phaser from 'phaser';
import { able, lively } from './level.ts';
import { paint, paintNow } from './paint.ts';

type Image = Phaser.GameObjects.Image;
export interface Lamp { x: number; y: number; /** 照多遠 */ r: number; /** 0–1 */ k: number }
/** 一個畫面最多算幾盞；再多就取離隊伍近的 */
const MOST = 14, CELL = 4, MARGIN = 170;

const FRAG = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uSky;
uniform vec3 uNight;
uniform vec4 uLamp[${MOST}];
varying vec2 outTexCoord;
void main () {
  vec2 p = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uNight.xy;
  vec4 sky = texture2D(uSky, outTexCoord);
  float dark = 1.0, glow = 0.0;
  for (int i = 0; i < ${MOST}; i++) {
    if (uLamp[i].z <= 0.0) break;
    vec2 d = (p - uLamp[i].xy) * vec2(1.0, 1.34) / max(uLamp[i].z, 1.0);
    float a = max(0.0, 1.0 - dot(d, d));
    a *= a * uLamp[i].w;
    dark *= 1.0 - a * 0.9;
    glow += a * a;
  }
  dark = mix(1.0, max(dark, 0.1), uNight.z);
  glow = glow / (1.0 + 0.55 * glow) * uNight.z;
  // 燈光只加亮。透明度是 0 的點會被引擎丟掉，留一點點，光暈的邊才不會變成方塊（clouds.ts 同一個道理）
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(sky.rgb * dark + vec3(0.27, 0.135, 0.035) * glow + grain / 255.0, max(sky.a * dark, min(glow, 0.012)));
}`;

export class NightLight {
  readonly image: Image;
  private shader: Phaser.GameObjects.Shader;
  private shades: Image[] = [];
  private data = new Array<number>(MOST * 4).fill(0);
  private night = [1, 1, 0];

  /** 需要 WebGL；沒有就回傳 null，由呼叫的人沿用畫布版 */
  static make(scene: Phaser.Scene, sky: string, depth: number): NightLight | null {
    return able(scene) ? new NightLight(scene, sky, depth) : null;
  }
  private constructor(private scene: Phaser.Scene, sky: string, depth: number) {
    const key = sky + '-lit';
    this.shader = paint(scene, 'NightLight', FRAG, ['uSky'], [sky], (set) => { set('uLamp[0]', this.data); set('uNight', this.night); }, 98, 211);
    this.shader.setRenderToTexture(key);
    this.image = scene.add.image(0, 0, key).setScrollFactor(0).setDepth(depth).setVisible(false);
    scene.events.once('shutdown', () => { this.shader.destroy(); if (scene.textures.exists(key)) scene.textures.remove(key); });
  }
  get on(): boolean { return lively(); }

  /** lamps 用世界座標；night 是夜有多深，power 是路燈點亮了幾成 */
  update(lamps: Lamp[], night: number, power: number, near: { x: number; y: number }, still: boolean): void {
    const cam = this.scene.cameras.main, w = cam.width / cam.zoom, h = cam.height / cam.zoom, view = cam.worldView, { data } = this;
    this.image.setVisible(true).setPosition(cam.width / 2, cam.height / 2).setDisplaySize(w + 2, h + 2);
    const cw = Math.ceil(w / CELL), ch = Math.ceil(h / CELL);
    // 跟隨鏡頭慢慢拉近時不逐格重建貼圖。燈座標仍按當格視窗計算。
    if (Math.abs(cw - this.shader.width) > 3 || Math.abs(ch - this.shader.height) > 3) this.shader.setSize(cw, ch);
    this.night[0] = w; this.night[1] = h; this.night[2] = Math.max(night, power * .8);
    const seen = lamps.filter((l) => l.x > view.x - MARGIN && l.x < view.right + MARGIN && l.y > view.y - MARGIN && l.y < view.bottom + MARGIN);
    if (seen.length > MOST) seen.sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y));
    const t = this.scene.time.now / 1000;
    for (let i = 0; i < MOST; i++) {
      const l = seen[i], at = i * 4;
      if (!l) { data[at + 2] = 0; break; }
      // 火苗輕輕晃。關掉動態時亮度固定
      const beat = still ? 1 : .955 + .03 * Math.sin(t * 5.1 + l.x) + .015 * Math.sin(t * 12.7 + l.y);
      data[at] = l.x - view.x; data[at + 1] = l.y - view.y; data[at + 2] = l.r; data[at + 3] = l.k * beat;
    }
    if (this.night[2]! > .01 || this.image.alpha) paintNow(this.shader);
  }

  /** 背著燈的影子：直接用身上這一格的輪廓，走路時跟著擺腿 */
  cast(bodies: readonly Image[], lamps: readonly Lamp[], power: number): void {
    let used = 0;
    if (power > .02) for (const body of bodies) {
      if (!body.visible || body.alpha < .5) continue;
      const near = lamps.filter((l) => l.k > .3).map((l) => ({ l, d: Math.hypot(body.x - l.x, (body.y - l.y) * 1.34) })).filter(({ l, d }) => d > 16 && d < l.r).sort((a, b) => a.d / a.l.r - b.d / b.l.r).slice(0, 2);
      for (const { l, d } of near) {
        const img = this.shades[used++] ??= this.scene.add.image(0, 0, body.texture.key).setTint(0x0a0d1c).setTintMode(1);
        const a = Math.atan2(body.y - l.y, body.x - l.x), u = 1 - d / l.r;
        img.setTexture(body.texture.key, body.frame.name).setOrigin(body.originX, body.originY).setVisible(true).setFlipX(body.flipX)
          .setPosition(body.x, body.y - 1).setRotation(a + Math.PI / 2).setDepth(body.depth - 1.5)
          .setScale(body.scaleX, Math.abs(body.scaleX) * (.62 + .75 * d / l.r) * (1 - .28 * Math.abs(Math.sin(a))))
          .setAlpha(.5 * Math.min(1, u * 2.2) * l.k * power);
      }
    }
    for (let i = used; i < this.shades.length; i++) this.shades[i]!.setVisible(false);
  }
  hide(): void { this.image.setVisible(false); for (const s of this.shades) s.setVisible(false); }
}
