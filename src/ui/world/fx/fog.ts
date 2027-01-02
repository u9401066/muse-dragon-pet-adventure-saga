/** 天氣的霧：遠的濃、近的淡，慢慢飄。孩子身邊和失名者、門口會讓開。算在一張小圖上再放大，和雲影用同一張雜訊圖（docs/sky.md「畫面」） */
import type Phaser from 'phaser';
import type { Light } from '../../../../assets/map/daylight/sun.ts';
import type { Height, Look } from '../skies.ts';
import { able, lively } from './level.ts';
import { AirDepth } from './air-depth.ts';
import { noise, paint, paintNow } from './paint.ts';

const CELL = 5, SPOTS = 12;
/** 離孩子多遠以內要看得清楚：五格 */
export const CLEAR = 5 * 48;

const FRAG = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uNoise;
uniform sampler2D uLand;
uniform sampler2D uPaper;
uniform vec4 uSheet;
uniform float uInk;
uniform vec4 uView;
uniform vec4 uDrift;
uniform vec2 uAir;
uniform vec3 uEye;
uniform vec4 uGrid;
uniform float uFrom;
uniform vec3 uLit;
uniform vec3 uShade;
uniform float uFog;
uniform float uHill;
uniform float uDeep;
uniform float uSnow;
uniform vec4 uSpot[${SPOTS}];
varying vec2 outTexCoord;
void main () {
  float down = 1.0 - outTexCoord.y;
  vec2 p = vec2(outTexCoord.x, down) * uView.zw, w = uView.xy + p;
  // 海邊和盆地的霧平平的一層一層，山腰的雲霧一團一團
  vec2 tall = mix(vec2(1.0, 3.1), vec2(1.2, 1.7), uHill);
  vec3 a = texture2D(uNoise, (w * tall + uDrift.xy) / 1500.0).rgb;
  vec3 b = texture2D(uNoise, (w * tall + uDrift.xy * 1.9) / 560.0 + a.b * 0.13).rgb;
  vec3 c = texture2D(uNoise, ((w + uAir) * vec2(1.0, 2.9) + uDrift.zw) / 1050.0 + vec2(b.b * 0.07, 0.37)).rgb;
  vec3 d = texture2D(uNoise, (w * tall + uDrift.xy * 2.7) / 215.0 + b.b * 0.16).rgb;
  float bank = a.b * 0.50 + b.b * 0.34 + d.b * 0.16;
  // 比孩子低的地方，霧積得厚；高的地方露出來
  vec2 q = (w - uGrid.xy) / uGrid.zw;
  float low = uFrom < 0.0 ? 0.0 : clamp((uFrom - texture2D(uLand, vec2(q.x, 1.0 - q.y)).r) * 4.2, -0.16, 0.42);
  // 三層：遠處的霧牆、中間一條一條的、從眼前飄過的薄紗
  float far = 1.0 - smoothstep(0.02, 0.62, down);
  float wall = smoothstep(0.30, 0.66, bank + far * 0.34 + low) * mix(0.74, 1.0, max(far, low * 3.0));
  // 雪地本來就白，淡淡一層看不出來：整片先鋪一層底，再一道一道加濃
  wall = mix(wall, mix(0.50, 1.0, max(smoothstep(0.30, 0.58, bank + far * 0.30), far)), uSnow);
  float veil = smoothstep(0.46, 0.80, c.b * 0.84 + d.b * 0.16) * 0.42;
  // 孩子身邊一圈讓開，邊緣跟著霧的形狀走，看不出是一個圓
  vec2 e = p - uEye.xy;
  float r = length(e * vec2(1.0, 0.94)) + (b.b - 0.5) * 120.0;
  float open = smoothstep(uEye.z * mix(0.45, 0.2, uSnow), uEye.z * mix(1.55, 1.05, uSnow), r);
  float fog = max(wall * open, veil * smoothstep(50.0, 230.0, r));
  for (int i = 0; i < ${SPOTS}; i++) {
    vec2 d = (p - uSpot[i].xy) / max(uSpot[i].z, 1.0);
    fog *= 1.0 - uSpot[i].w * (1.0 - smoothstep(0.35, 1.0, dot(d, d)));
  }
  // 還沒走過的地方蓋著白蝕的紙，那裡的霧薄一點
  vec2 s = (w - uSheet.xy) / uSheet.zw;
  float paper = uInk * texture2D(uPaper, vec2(s.x, 1.0 - s.y)).a;
  fog *= uFog * (1.0 - 0.8 * paper);
  // 五格以內，紙和霧疊起來也只到三成多，那裡的東西一定認得出來
  float cap = mix(0.32, 0.90, smoothstep(uEye.z, uEye.z * mix(1.7, 1.35, uSnow), length(e)));
  fog = min(fog, max(0.0, 1.0 - (1.0 - cap) / (1.0 - paper)));
  // 迎光的那一面亮，凹下去的地方帶一點影子，看起來才有厚度
  float lift = clamp(0.60 + max(low, 0.0) * 0.9 + (bank - 0.5) * 1.0 + (0.5 - (a.g * 0.35 + b.g * 0.35 + d.g * 0.30)) * uDeep, 0.0, 1.0);
  vec3 tone = mix(uShade, uLit, lift);
  gl_FragColor = vec4(tone * fog, fog);
}`;

type Tone = readonly [number, number, number];
const mix = (a: Tone, b: Tone, k: number): Tone => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** 亮面和影子。帶青的藍灰，和白蝕暖黃的紙一眼就分得出來。清晨和黃昏的天色本來就偏暖，會再蓋在霧上面，所以亮面要更藍，暖色只留一點在影子裡 */
const LIT = { day: [.965, .99, 1], dawn: [.80, .95, 1], dusk: [.72, .90, 1], night: [.84, .92, 1] } as const, SHADE = { day: [.62, .74, .81], dawn: [.50, .60, .78], dusk: [.52, .54, .76], night: [.50, .62, .78] } as const;
const DIM: Tone = [.42, .52, .66];
const toned = (t: Record<'day' | 'dawn' | 'dusk' | 'night', Tone>, l: Light): Tone => mix(mix(mix(t.day, t.dawn, l.dawn * .85), t.dusk, l.dusk * .85), t.night, l.night);

export class Fog {
  private shader: Phaser.GameObjects.Shader | null = null;
  /** 沒有 WebGL 時改用這一張 */
  private plain: Phaser.Textures.CanvasTexture | null = null;
  readonly image: Phaser.GameObjects.Image;
  private view = [0, 0, 1, 1];
  private drift = [0, 0, 0, 0];
  private air = new AirDepth();
  private eye = [0, 0, CLEAR];
  private data = new Array<number>(SPOTS * 4).fill(0);
  private lit: Tone = LIT.day; private shade: Tone = SHADE.day;
  private hill = 0; private snow = 0;
  private land: Land | null = null;
  /** 白蝕的紙鋪在哪裡；霧的亮面和影子差多少 */
  private sheet = [0, 0, 1, 1]; private deep = 1.15;
  private was = '';

  /** k：現在多濃。天氣換了，霧慢慢聚、慢慢散；從 -1 開始就是一來就這麼濃。paper：白蝕的紙 */
  constructor(private scene: Phaser.Scene, private still: boolean, depth: number, private k: number, private paper?: Phaser.GameObjects.Image | null) {
    const key = `fx-fog-${scene.sys.settings.key}`;
    if (able(scene)) {
      this.shader = paint(scene, 'Fog', FRAG, ['uNoise', 'uLand', 'uPaper'], [noise(scene), (this.land = new Land(scene, key + '-land')).key, paper?.texture.key ?? key + '-land'], (set) => {
        set('uView', this.view); set('uDrift', this.drift); set('uEye', this.eye); set('uLit', this.lit); set('uShade', this.shade);
        set('uAir', this.air.shift);
        set('uFog', this.k); set('uHill', this.hill); set('uSpot[0]', this.data); set('uGrid', this.land!.grid); set('uFrom', this.land!.from);
        set('uSheet', this.sheet); set('uInk', this.paper?.alpha ?? 0); set('uDeep', this.deep); set('uSnow', this.snow);
      }, 78, 169);
      this.shader.setRenderToTexture(key);
      // 手機收走繪圖資源再還回來時，那張圖是空的，要重算一次
      const { renderer } = scene.sys, redo = () => { this.was = ''; };
      renderer.on('restorewebgl', redo);
      scene.events.once('shutdown', () => { renderer.off('restorewebgl', redo); this.shader?.destroy(); if (scene.textures.exists(key)) scene.textures.remove(key); });
    } else {
      if (scene.textures.exists(key)) scene.textures.remove(key);
      this.plain = scene.textures.createCanvas(key, 49, 106);
    }
    this.image = scene.add.image(0, 0, key).setDepth(depth).setScrollFactor(0);
  }
  update(ms: number, held: boolean, fog: number, wind: { dx: number; dy: number; force: number }, { hill, eye, spots, height, snowy }: Look, light: Light): void {
    this.k = this.k < 0 || this.still ? fog : this.k + (fog - this.k) * Math.min(1, ms / 900);
    if (Math.abs(fog - this.k) < .004) this.k = fog;
    const on = this.k > .01, { image, shader, data } = this;
    image.setVisible(on);
    if (!on) return;
    const cam = this.scene.cameras.main, v = cam.worldView, w = cam.width / cam.zoom, h = cam.height / cam.zoom;
    if (!held && !this.still) {
      // 沒有風也會慢慢飄；風大就飄得快
      const s = Math.min(ms, 60) / 1000, gust = 7 + 38 * wind.force * wind.force, { drift } = this;
      drift[0]! -= s * (gust * (wind.dx || 1)); drift[1]! -= s * gust * .35 * wind.dy;
      drift[2]! -= s * (gust * 2.6 * (wind.dx || 1)); drift[3]! -= s * gust * .7 * wind.dy;
    }
    this.view = [v.x, v.y, w, h]; this.eye = [eye.x - v.x, eye.y - 24 - v.y, CLEAR]; this.hill = hill;
    this.lit = toned(LIT, light); this.shade = toned(SHADE, light);
    // 雪和霧一樣白。霧的影子調深，才看得出一團一團的
    this.snow = snowy ? 1 : 0;
    if (snowy) this.shade = mix(this.shade, DIM, .8);
    this.deep = (snowy ? 2.1 : 1.15) + .55 * Math.max(light.dawn, light.dusk) * (1 - light.night);
    if (this.paper) this.sheet = [this.paper.x, this.paper.y, this.paper.displayWidth, this.paper.displayHeight];
    if (height) this.land?.look(height, eye, v, ms);
    let near = '', n = 0;
    for (const [x, y, r, k] of spots()) {
      if (n === SPOTS) break;
      if (x < v.x - r || x > v.right + r || y < v.y - r || y > v.bottom + r) continue;
      const i = n++ * 4;
      data[i] = x - v.x; data[i + 1] = y - v.y; data[i + 2] = r; data[i + 3] = k;
      near += `,${x >> 2},${y >> 2},${r | 0}`;
    }
    for (let i = n * 4; i < data.length; i += 4) { data[i + 2] = 1; data[i + 3] = 0; }
    image.setPosition(cam.width / 2, cam.height / 2);
    // 停著不動時沿用上一張。減少動態時失名者照樣會走，牠到哪裡，霧就讓到哪裡
    const now = held || this.still ? [v.x | 0, v.y | 0, w | 0, h | 0, eye.x | 0, eye.y | 0, ...[this.k, hill, this.paper?.alpha ?? 0, this.land?.from ?? 0, ...this.lit, ...this.shade].map((a) => a.toFixed(2)), near].join() : '';
    if (now && now === this.was) return;
    this.was = now;
    if (!shader) { this.sweep(w, h, n); image.setDisplaySize(w + 2, h + 2).setAlpha(this.k); return; }
    this.air.place(v.x, v.y, w, h, !this.still && lively());
    const cw = Math.ceil(w / CELL), ch = Math.ceil(h / CELL);
    if (Math.abs(cw - shader.width) > 6 || Math.abs(ch - shader.height) > 6) shader.setSize(cw, ch);
    image.setDisplaySize(w + 2, h + 2);
    paintNow(shader);
  }
  /** 沒有 WebGL：整片淡霧，孩子身邊和要讓開的地方擦薄。沒有飄動，也不看高低 */
  private sweep(w: number, h: number, n: number): void {
    const { plain, data, eye, lit } = this, by = 8;
    if (!plain) return;
    const cw = Math.ceil(w / by), ch = Math.ceil(h / by), g = plain.context;
    // 圖換了大小，要再套一次，不然中心還照舊的寬高算，會偏一邊
    if (cw !== plain.width || ch !== plain.height) { plain.setSize(cw, ch); this.image.setTexture(plain.key); }
    const tone = lit.map((a) => Math.round(a * 232)).join(), s = g.createLinearGradient(0, 0, 0, ch);
    s.addColorStop(0, `rgba(${tone},.92)`); s.addColorStop(1, `rgba(${tone},.66)`);
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch); g.fillStyle = s; g.fillRect(0, 0, cw, ch);
    g.globalCompositeOperation = 'destination-out';
    const thin = (x: number, y: number, r: number, stops: readonly (readonly [number, number])[]) => {
      const c = g.createRadialGradient(x / by, y / by, 0, x / by, y / by, r / by);
      for (const [at, k] of stops) c.addColorStop(at, `rgba(0,0,0,${k})`);
      g.fillStyle = c; g.fillRect(0, 0, cw, ch);
    };
    thin(eye[0]!, eye[1]!, CLEAR * 1.8, [[0, .95], [.56, .66], [1, 0]]);
    for (let i = 0; i < n * 4; i += 4) thin(data[i]!, data[i + 1]!, data[i + 2]!, [[0, data[i + 3]!], [.5, data[i + 3]!], [1, 0]]);
    plain.refresh();
  }
}

/** 眼前的高低，一格地圖一個點。霧照它積在低的地方。五公尺一階，差六百多公尺以外就當成一樣 */
class Land {
  static readonly COLS = 16; static readonly ROWS = 28; static readonly SPAN = 1280;
  readonly grid = [0, 0, 1, 1];
  /** 孩子的高度換成 0 到 1；沒有高低資料時是 -1 */
  from = -1;
  private tex: Phaser.Textures.CanvasTexture;
  private base = 0; private z = NaN; private was = '';
  constructor(scene: Phaser.Scene, readonly key: string) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    this.tex = scene.textures.createCanvas(key, Land.COLS, Land.ROWS)!;
    scene.events.once('shutdown', () => { if (scene.textures.exists(key)) scene.textures.remove(key); });
  }
  look({ at, unit }: Height, eye: { x: number; y: number }, v: Phaser.Geom.Rectangle, ms: number): void {
    const { COLS, ROWS, SPAN } = Land, z = at(eye.x / unit, eye.y / unit);
    this.z = Number.isNaN(this.z) ? z : this.z + (z - this.z) * Math.min(1, ms / 600);
    // 超出一格的邊各多留一點，走兩三格才重填一次
    const step = Math.max(1, Math.ceil(Math.max(v.width / (COLS - 5), v.height / (ROWS - 5)) / unit)), u = Math.floor(v.x / unit / step / 2) * 2 - 1, w = Math.floor(v.y / unit / step / 2) * 2 - 1, now = `${u},${w},${step}`;
    if (now !== this.was) {
      this.was = now; this.base = Math.round(z / 100) * 100;
      const g = this.tex.context, px = g.createImageData(COLS, ROWS);
      for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
        const k = (j * COLS + i) * 4, tall = Math.max(0, Math.min(255, 128 + (at((u + i + .5) * step, (w + j + .5) * step) - this.base) / SPAN * 255));
        px.data[k] = px.data[k + 1] = px.data[k + 2] = tall; px.data[k + 3] = 255;
      }
      g.putImageData(px, 0, 0); this.tex.refresh();
      this.grid.splice(0, 4, u * step * unit, w * step * unit, COLS * step * unit, ROWS * step * unit);
    }
    this.from = Math.max(0, .502 + (this.z - this.base) / SPAN);
  }
}
