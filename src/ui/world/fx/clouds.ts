/** 王國大地圖上空的雲：雲影慢慢掃過山野，雲縫裡的陽光照亮草地，偶爾一縷薄雲從鏡頭前飄過，看起來才有高低遠近。算在一張小圖上再放大 */
import type Phaser from 'phaser';
import type { Light } from '../../../../assets/map/daylight/sun.ts';
import { able, lively, rich } from './level.ts';
import { noise, paint, paintNow } from './paint.ts';
import { AirDepth } from './air-depth.ts';

const CELL = 5;
const FRAG = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uNoise;
uniform vec4 uView;
uniform vec2 uAir;
uniform float uTime;
uniform float uSun;
uniform float uRay;
varying vec2 outTexCoord;
void main () {
  float down = 1.0 - outTexCoord.y;
  vec2 w = uView.xy + vec2(outTexCoord.x, down) * uView.zw;
  vec2 s = w / 2300.0 - vec2(0.0080, 0.0026) * uTime;
  float n = texture2D(uNoise, s).b * 0.84 + texture2D(uNoise, s * 2.7 + vec2(uTime * 0.004, 0.0)).b * 0.16;
  float shade = smoothstep(0.46, 0.64, n) * 0.36 * uSun;
  float ray = (1.0 - smoothstep(0.20, 0.46, n)) * uRay;
  vec2 h = (w + uAir) / vec2(1900.0, 620.0) + vec2(-uTime * 0.03, 0.31);
  float veil = texture2D(uNoise, h).b * 0.62 + texture2D(uNoise, h * vec2(3.1, 2.3) + uTime * 0.008).b * 0.38;
  float haze = smoothstep(0.62, 0.92, veil) * 0.22 * (0.3 + 0.7 * uSun) * smoothstep(0.0, 0.25, abs(down - 0.55));
  // 陽光只加亮、不遮東西，透明度本來是 0。引擎會把 0 的點整個丟掉，那裡就照不到光，邊緣變成一格一格的方塊，所以至少留一點點
  float a = max(shade * (1.0 - haze) + haze, 0.012);
  gl_FragColor = vec4(vec3(0.02, 0.08, 0.17) * shade * (1.0 - haze) + vec3(0.93, 0.965, 0.98) * haze + vec3(0.115, 0.085, 0.015) * ray * (1.0 - haze), a);
}`;

export class Clouds {
  private image: Phaser.GameObjects.Image;
  private shader: Phaser.GameObjects.Shader;
  private view = [0, 0, 1, 1];
  private air = new AirDepth();
  private time = 0;
  private drawn = -1;
  private width = 0;
  private height = 0;
  private sun = 1; private ray = 1;
  static make(scene: Phaser.Scene, depth: number): Clouds | null { return able(scene) ? new Clouds(scene, depth) : null; }
  private constructor(private scene: Phaser.Scene, depth: number) {
    const key = 'fx-clouds';
    this.shader = paint(scene, 'Clouds', FRAG, ['uNoise'], [noise(scene)], (set) => {
      set('uView', this.view); set('uAir', this.air.shift); set('uTime', this.time);
      set('uSun', this.sun); set('uRay', this.ray);
    }, 78, 169);
    this.shader.setRenderToTexture(key);
    this.image = scene.add.image(0, 0, key).setScrollFactor(0).setDepth(depth);
    // 手機從背景回來、戰鬥結束或 WebGL 貼圖被收回時，鏡頭即使沒動也要補畫。
    const redo = () => { this.drawn = -1; }, { renderer } = scene.sys;
    renderer.on('restorewebgl', redo);
    scene.game?.events.on('visible', redo);
    scene.events.on('wake', redo);
    scene.events.on('resume', redo);
    scene.events.once('shutdown', () => {
      renderer.off('restorewebgl', redo);
      scene.game?.events.off('visible', redo);
      scene.events.off('wake', redo);
      scene.events.off('resume', redo);
      this.shader.destroy();
      if (scene.textures.exists(key)) scene.textures.remove(key);
    });
  }
  /** dim：起霧的地方沒有太陽直射，雲影和陽光都收淡，0 到 1。above：站在雲海上面，頭上沒有雲，只有陽光 */
  update(dt: number, held: boolean, light: Light, dim = 0, above = 0): void {
    const cam = this.scene.cameras.main, v = cam.worldView;
    const on = lively() && cam.width > 0 && cam.height > 0 && cam.zoom > 0;
    this.image.setVisible(on);
    if (!on || (typeof document !== 'undefined' && document.hidden)) { this.drawn = -1; return; }
    if (!held) this.time += Math.min(dt, 60) / 1000;
    const w = cam.width / cam.zoom, h = cam.height / cam.zoom;
    const lit = 1 - light.night * .8, sun = lit * (1 - dim), ray = lit * (1 - dim * (1 - above));
    // 靜止時自動模式每秒約二十張，暫停時沿用同一張。行走、縮放、轉向和光照變化優先，
    // 和上一次真正畫出的座標比，鏡頭停穩前小於八分之一個畫素的尾差也不會累積。
    const drift = !held && this.time !== this.drawn &&
      (rich() === 'full' || Math.floor(this.time * 20) !== Math.floor(this.drawn * 20));
    const view = this.view;
    if (this.drawn >= 0 && !drift && this.width === cam.width && this.height === cam.height &&
        Math.max(Math.abs(v.x - view[0]!), Math.abs(v.y - view[1]!), Math.abs(w - view[2]!), Math.abs(h - view[3]!)) * cam.zoom < .125 &&
        Math.abs(sun - this.sun) < 1 / 256 && Math.abs(ray - this.ray) < 1 / 256) return;
    // 鏡頭會慢慢拉近拉遠，差一兩格不用換貼圖大小
    const cw = Math.ceil(w / CELL), ch = Math.ceil(h / CELL);
    if (Math.abs(cw - this.shader.width) > 6 || Math.abs(ch - this.shader.height) > 6) this.shader.setSize(cw, ch);
    this.image.setPosition(cam.width / 2, cam.height / 2).setDisplaySize(w + 2, h + 2);
    this.width = cam.width; this.height = cam.height;
    view[0] = v.x; view[1] = v.y; view[2] = w; view[3] = h;
    this.air.place(v.x, v.y, w, h, on);
    this.sun = sun; this.ray = ray;
    paintNow(this.shader);
    this.drawn = this.time;
  }
}
