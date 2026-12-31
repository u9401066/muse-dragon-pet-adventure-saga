/** 雲海：站在山上看雲在腳下。一團一團的雲頂前後疊著，鋪在地上，屋子、樹和人都立在雲的上面。
 * 路、屋前和孩子身邊沒有雲，像露出雲面的山頭。和霧一樣算在小圖上再放大（docs/sky.md「畫面」） */
import type Phaser from 'phaser';
import type { Light } from '../../../../assets/map/daylight/sun.ts';
import type { Look } from '../skies.ts';
import { noise, paint, paintNow } from './paint.ts';

/** 腳影、足跡之上，人和立牌之下 */
export const DEPTH = -3.5;
const CELL = 2, CLEAR = 3.6 * 48;

const FRAG = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uNoise;
uniform sampler2D uDry;
uniform vec4 uView;
uniform vec2 uDrift;
uniform vec4 uGrid;
uniform vec3 uEye;
uniform vec3 uSun;
uniform vec3 uLit;
uniform vec3 uMid;
uniform vec3 uShade;
uniform float uSea;
varying vec2 outTexCoord;
const vec2 STEP = vec2(86.0, 35.0);
// 這一點有多少雲：路上、屋前和孩子身邊沒有
float much (vec2 c) {
  vec2 q = (c - uGrid.xy) / uGrid.zw;
  float dry = texture2D(uDry, vec2(q.x, 1.0 - q.y)).r;
  float n = texture2D(uNoise, (c + uDrift) / 1100.0).b - 0.5;
  float open = smoothstep(uEye.z * 0.66, uEye.z * 1.3, length((c - uEye.xy) * vec2(1.0, 1.12)) + n * 90.0);
  return clamp(1.18 - 1.3 * dry + n * 0.7, 0.0, 1.0) * open * uSea;
}
void main () {
  float down = 1.0 - outTexCoord.y;
  vec2 w = uView.xy + vec2(outTexCoord.x, down) * uView.zw, s = w + uDrift;
  vec3 big = texture2D(uNoise, s / 260.0).rgb - 0.5, fine = texture2D(uNoise, s / 92.0 + 0.31).rgb - 0.5;
  // 雲頂的鼓包
  float lump = big.b * 0.62 + fine.b * 0.34;
  vec2 slope = big.rg * 1.1 + fine.rg * 0.85;
  float here = much(w), thick = here + lump * 0.3, a = smoothstep(0.26, 0.70, thick) * 0.9;
  // 薄的地方是亮的，厚到看不見地面才有暗面。薄薄一層暗色蓋在草地上會像髒掉
  vec3 col = mix(uLit, mix(uShade, uMid, 0.35 + lump * 0.5), smoothstep(0.55, 0.95, thick));
  vec2 q = s / STEP;
  float row = floor(q.y);
  // 由遠到近一排一排疊上來，近的蓋住遠的
  for (int j = -2; j <= 2; j++) {
    // 每一排錯開多少不一定，才不會像排好的
    float r = row + float(j), shift = fract(sin(r * 12.9) * 43.7), c0 = floor(q.x - shift);
    for (int i = -1; i <= 1; i++) {
      vec2 id = vec2(c0 + float(i), r);
      vec3 h = fract(sin(vec3(dot(id, vec2(12.71, 31.17)), dot(id, vec2(26.95, 18.33)), dot(id, vec2(7.13, 45.21)))) * 4375.85);
      vec2 mid = (id + vec2(0.5 + shift, 0.5) + (h.xy - 0.5) * vec2(0.66, 0.8)) * STEP - uDrift, d = w - mid;
      if (abs(d.x) > 100.0 || d.y > 62.0 || d.y < -82.0) continue;
      // 大多是小朵，隔一陣子有一朵特別大的
      float size = (h.z > 0.9 ? 96.0 : mix(28.0, 66.0, h.z * h.z)) * smoothstep(0.10, 0.72, much(mid));
      if (size < 13.0) continue;
      // 一朵雲是三顆圓頂靠在一起，中間那顆最高
      vec2 v = d / size, one = v / 0.80, two = (v - vec2(0.47 + 0.12 * h.x, 0.16)) / (0.44 + 0.12 * h.y), three = (v + vec2(0.48 + 0.11 * h.y, -0.20)) / (0.42 + 0.13 * h.x);
      float far = dot(one, one), next = dot(two, two);
      if (next < far) { one = two; far = next; }
      next = dot(three, three);
      if (next < far) { one = three; far = next; }
      far = sqrt(far) + lump * 0.70;
      float cover = (1.0 - smoothstep(0.86, 0.99, far)) * (1.0 - smoothstep(0.12, 0.62, v.y)) * smoothstep(13.0, 24.0, size);
      if (cover <= 0.0) continue;
      vec3 n = normalize(vec3(one - slope * 1.5, sqrt(max(0.05, 1.0 - min(far * far, 1.0)))));
      // 迎光的圓頂亮，往下沉進前一朵的影子裡
      float lum = 0.5 + 0.5 * dot(n, uSun) - 0.42 * smoothstep(-0.45, 0.42, v.y) + lump * 0.16;
      vec3 tone = mix(mix(uShade, uMid, smoothstep(0.18, 0.56, lum)), uLit, smoothstep(0.50, 0.90, lum));
      col = mix(col, tone, cover);
      a = max(a, cover);
    }
  }
  // 越遠越淡，融進天光裡
  col = mix(col, mix(uMid, uLit, 0.55), 0.5 * (1.0 - smoothstep(0.02, 0.34, down)));
  a *= 0.97;
  gl_FragColor = vec4(col * a, a);
}`;

type Tone = readonly [number, number, number];
type Part = 'day' | 'dawn' | 'dusk' | 'night';
/** 亮面、中間、暗面。清晨和黃昏還會再蓋一層天色，這裡先調淡一點，疊起來才是金粉色，不會變成泥色 */
const LIT: Record<Part, Tone> = { day: [1, 1, 1], dawn: [1, .95, .88], dusk: [1, .92, .74], night: [.86, .91, 1] };
const MID: Record<Part, Tone> = { day: [.86, .91, .985], dawn: [1, .84, .80], dusk: [1, .72, .70], night: [.62, .69, .86] };
const SHADE: Record<Part, Tone> = { day: [.60, .69, .89], dawn: [.70, .66, .87], dusk: [.62, .50, .82], night: [.40, .46, .68] };
const mix = (a: Tone, b: Tone, k: number): Tone => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const toned = (t: Record<Part, Tone>, l: Light): Tone => mix(mix(mix(t.day, t.dawn, l.dawn), t.dusk, l.dusk), t.night, deep(l));

/** 天真的黑了才算夜裡。清晨六點半、黃昏五點半，night 已經有三四成，照它算雲會發灰 */
const deep = (l: Light) => Math.max(0, Math.min(1, (l.night - .45) / .5));

export class Sea {
  private shader: Phaser.GameObjects.Shader;
  private image: Phaser.GameObjects.Image;
  /** 樹和岩石腳前的小雲，輪流用 */
  private puffs: Phaser.GameObjects.Image[] = [];
  private dry: Dry;
  private view = [0, 0, 1, 1]; private drift = [0, 0]; private eye = [0, 0, CLEAR]; private sun = [0, -.8, .6];
  private lit = LIT.day; private mid = MID.day; private shade = SHADE.day;
  private was = '';
  /** k：現在多滿。-1 是一來就這麼滿 */
  constructor(private scene: Phaser.Scene, private still: boolean, public k: number) {
    const key = `fx-sea-${scene.sys.settings.key}`;
    this.dry = new Dry(scene, key + '-dry');
    this.shader = paint(scene, 'CloudSea', FRAG, ['uNoise', 'uDry'], [noise(scene), this.dry.key], (set) => {
      set('uView', this.view); set('uDrift', this.drift); set('uGrid', this.dry.grid); set('uEye', this.eye); set('uSun', this.sun);
      set('uLit', this.lit); set('uMid', this.mid); set('uShade', this.shade); set('uSea', this.k);
    }, 195, 422);
    this.shader.setRenderToTexture(key);
    const { renderer } = scene.sys, redo = () => { this.was = ''; };
    renderer.on('restorewebgl', redo);
    scene.events.once('shutdown', () => { renderer.off('restorewebgl', redo); this.shader.destroy(); if (scene.textures.exists(key)) scene.textures.remove(key); });
    this.image = scene.add.image(0, 0, key).setDepth(DEPTH).setScrollFactor(0);
  }
  /** 樹和岩石的底是平的，前面補一小朵雲，才像陷在雲裡 */
  private tuck(on: boolean, shore: Look['shore'], eye: Look['eye']): void {
    let n = 0;
    if (on && shore) for (const f of shore.feet()) {
      const far = Math.hypot(f.x - eye.x, f.y - eye.y), a = this.k * f.alpha * Math.min(1, Math.max(0, (far - CLEAR * .9) / 60)) * Math.min(1, Math.max(0, 1.1 - 1.5 * shore.at(f.x / shore.unit, f.y / shore.unit)));
      if (a < .05 || n === 24) continue;
      const puff = this.puffs[n++] ??= this.scene.add.image(0, 0, tuft(this.scene)), w = Math.min(130, f.displayWidth * 1.15);
      const c = mix(this.mid, this.lit, .7).map((v) => Math.round(v * 255));
      puff.setVisible(true).setPosition(f.x, f.y - w * .01).setDisplaySize(w, w * .42).setDepth(f.depth + .1).setAlpha(a * .96).setTint(c[0]! << 16 | c[1]! << 8 | c[2]!).setFlipX(f.flipX);
    }
    for (; n < this.puffs.length; n++) this.puffs[n]!.setVisible(false);
  }
  update(ms: number, held: boolean, sea: number, wind: { dx: number; dy: number; force: number }, { eye, shore }: Look, light: Light): void {
    this.k = this.k < 0 || this.still ? sea : this.k + (sea - this.k) * Math.min(1, ms / 1400);
    if (Math.abs(sea - this.k) < .004) this.k = sea;
    const on = this.k > .01 && !!shore, { image, shader, drift } = this;
    image.setVisible(on);
    if (!on) return this.tuck(false, shore, eye);
    const cam = this.scene.cameras.main, v = cam.worldView, w = cam.width / cam.zoom, h = cam.height / cam.zoom, stop = held || this.still;
    if (!stop) { const s = Math.min(ms, 60) / 1000 * (5 + 16 * wind.force); drift[0]! -= s * (wind.dx || 1); drift[1]! -= s * .3 * wind.dy; }
    this.view = [v.x, v.y, w, h]; this.eye = [eye.x, eye.y - 14, CLEAR];
    const low = Math.max(light.dawn, light.dusk) * (1 - light.night), x = -light.side * (.25 + .5 * low), y = -.78 + .22 * low, z = .55, r = Math.hypot(x, y, z);
    this.sun = [x / r, y / r, z / r];
    this.lit = toned(LIT, light); this.mid = toned(MID, light); this.shade = toned(SHADE, light);
    this.dry.look(shore, v); this.tuck(true, shore, eye);
    image.setPosition(cam.width / 2, cam.height / 2).setDisplaySize(w + 2, h + 2);
    const now = stop ? [v.x | 0, v.y | 0, w | 0, h | 0, eye.x | 0, eye.y | 0, this.k.toFixed(2), ...this.lit.map((a) => a.toFixed(2))].join() : '';
    if (now && now === this.was) return;
    this.was = now;
    const cw = Math.ceil(w / CELL), ch = Math.ceil(h / CELL);
    if (Math.abs(cw - shader.width) > 8 || Math.abs(ch - shader.height) > 8) shader.setSize(cw, ch);
    paintNow(shader);
  }
}

/** 一小朵雲：上緣一球一球，下面淡掉。白的，用的時候再染色 */
function tuft(scene: Phaser.Scene): string {
  const key = 'fx-sea-tuft';
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, 192, 80)!, g = tex.context;
  for (const [x, y, r] of [[26, 56, 20], [58, 42, 32], [150, 48, 26], [174, 58, 15], [108, 40, 38]] as const) {
    const s = g.createRadialGradient(x, y - r * .3, r * .1, x, y, r);
    s.addColorStop(0, '#fff'); s.addColorStop(.62, '#f3f6ff'); s.addColorStop(.86, '#e2e9fbe0'); s.addColorStop(1, '#dbe4fa00');
    g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  const fade = g.createLinearGradient(0, 40, 0, 78);
  fade.addColorStop(0, '#0000'); fade.addColorStop(1, '#000');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 40, 192, 40);
  tex.refresh();
  return key;
}

/** 哪裡露出雲面，一格地圖一個點 */
class Dry {
  static readonly COLS = 20; static readonly ROWS = 32;
  readonly grid = [0, 0, 1, 1];
  private tex: Phaser.Textures.CanvasTexture;
  private was = '';
  constructor(scene: Phaser.Scene, readonly key: string) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    this.tex = scene.textures.createCanvas(key, Dry.COLS, Dry.ROWS)!;
    scene.events.once('shutdown', () => { if (scene.textures.exists(key)) scene.textures.remove(key); });
  }
  look({ at, unit }: NonNullable<Look['shore']>, v: Phaser.Geom.Rectangle): void {
    const { COLS, ROWS } = Dry, step = Math.max(1, Math.ceil(Math.max(v.width / (COLS - 6), v.height / (ROWS - 6)) / unit)), u = Math.floor(v.x / unit / step / 2) * 2 - 2, w = Math.floor(v.y / unit / step / 2) * 2 - 2, now = `${u},${w},${step}`;
    if (now === this.was) return;
    this.was = now;
    const g = this.tex.context, px = g.createImageData(COLS, ROWS);
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const k = (j * COLS + i) * 4;
      px.data[k] = px.data[k + 1] = px.data[k + 2] = at((u + i + .5) * step, (w + j + .5) * step) * 255; px.data[k + 3] = 255;
    }
    g.putImageData(px, 0, 0); this.tex.refresh();
    this.grid.splice(0, 4, u * step * unit, w * step * unit, COLS * step * unit, ROWS * step * unit);
  }
}
