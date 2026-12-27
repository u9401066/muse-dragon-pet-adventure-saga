/** 王國大地圖上空的雲：雲影慢慢掃過山野，雲縫裡的陽光照亮草地，偶爾一縷薄雲從鏡頭前飄過，看起來才有高低遠近。算在一張小圖上再放大 */
import type Phaser from 'phaser';
import type { Light } from '../../../../assets/map/daylight/sun.ts';
import { able, lively } from './level.ts';
import { noise, paint } from './paint.ts';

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
uniform float uTime;
uniform float uSun;
varying vec2 outTexCoord;
void main () {
  float down = 1.0 - outTexCoord.y;
  vec2 w = uView.xy + vec2(outTexCoord.x, down) * uView.zw;
  vec2 s = w / 2300.0 - vec2(0.0080, 0.0026) * uTime;
  float n = texture2D(uNoise, s).b * 0.84 + texture2D(uNoise, s * 2.7 + vec2(uTime * 0.004, 0.0)).b * 0.16;
  float shade = smoothstep(0.46, 0.64, n) * 0.36 * uSun;
  float ray = (1.0 - smoothstep(0.20, 0.46, n)) * uSun;
  vec2 h = vec2(w.x / 1900.0 - uTime * 0.03, w.y / 620.0 + 0.31);
  float veil = texture2D(uNoise, h).b * 0.62 + texture2D(uNoise, h * vec2(3.1, 2.3) + uTime * 0.008).b * 0.38;
  float haze = smoothstep(0.62, 0.92, veil) * 0.22 * (0.3 + 0.7 * uSun) * smoothstep(0.0, 0.25, abs(down - 0.55));
  float a = shade * (1.0 - haze) + haze;
  gl_FragColor = vec4(vec3(0.02, 0.08, 0.17) * shade * (1.0 - haze) + vec3(0.93, 0.965, 0.98) * haze + vec3(0.115, 0.085, 0.015) * ray * (1.0 - haze), a);
}`;

export class Clouds {
  private image: Phaser.GameObjects.Image;
  private shader: Phaser.GameObjects.Shader;
  private view = [0, 0, 1, 1];
  private time = 0;
  private sun = 1;
  static make(scene: Phaser.Scene, depth: number): Clouds | null { return able(scene) ? new Clouds(scene, depth) : null; }
  private constructor(private scene: Phaser.Scene, depth: number) {
    const key = 'fx-clouds';
    this.shader = paint(scene, 'Clouds', FRAG, ['uNoise'], [noise(scene)], (set) => { set('uView', this.view); set('uTime', this.time); set('uSun', this.sun); }, 78, 169);
    this.shader.setRenderToTexture(key);
    this.image = scene.add.image(0, 0, key).setScrollFactor(0).setDepth(depth);
    scene.events.once('shutdown', () => { this.shader.destroy(); if (scene.textures.exists(key)) scene.textures.remove(key); });
  }
  update(dt: number, held: boolean, light: Light): void {
    const on = lively(), cam = this.scene.cameras.main, v = cam.worldView;
    this.image.setVisible(on);
    if (!on) return;
    if (!held) this.time += Math.min(dt, 60) / 1000;
    const w = cam.width / cam.zoom, h = cam.height / cam.zoom, cw = Math.ceil(w / CELL), ch = Math.ceil(h / CELL);
    // 鏡頭會慢慢拉近拉遠，差一兩格不用換貼圖大小
    if (Math.abs(cw - this.shader.width) > 6 || Math.abs(ch - this.shader.height) > 6) this.shader.setSize(cw, ch);
    this.image.setPosition(cam.width / 2, cam.height / 2).setDisplaySize(w + 2, h + 2);
    this.view = [v.x, v.y, w, h]; this.sun = 1 - light.night * .8;
    this.shader.renderImmediate();
  }
}
