/** 會流動的水：把已經畫好的水面拿來輕輕折一下，再加上天光、碎光和燈火的倒影。筆觸還是原來的筆觸 */
import type Phaser from 'phaser';
import type { Zone } from '../../../content/schema.ts';
import { TILE } from '../../../engine/map.ts';
import { BED, SIDE, SOUTH } from '../../../../assets/map/horizon/bounds.ts';
import { outskirts } from '../../../../assets/map/horizon/terrain.ts';
import type { Light } from '../../../../assets/map/daylight/sun.ts';
import { partKey } from '../board.ts';
import { able, lively } from './level.ts';
import { noise, paint } from './paint.ts';

export interface Gleam { x: number; y: number; r: number }
const GLEAMS = 6, STEP = 8;

export const WATER = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uGround;
uniform sampler2D uMask;
uniform sampler2D uNoise;
uniform vec4 uWorld;
uniform vec4 uPart;
uniform vec4 uWet;
uniform vec2 uFlow;
uniform float uTime;
uniform float uBend;
uniform vec3 uSky;
uniform float uGlint;
uniform vec3 uLamp[${GLEAMS}];
varying vec2 outTexCoord;
void main () {
  vec2 q = vec2(outTexCoord.x, 1.0 - outTexCoord.y);
  vec2 wet = uWet.xy + q * uWet.zw;
  float m = texture2D(uMask, vec2(wet.x, 1.0 - wet.y)).r;
  if (m < 0.03) { gl_FragColor = vec4(0.0); return; }
  vec2 w = uWorld.xy + q * uWorld.zw;
  vec2 s = w / 210.0;
  vec2 n = texture2D(uNoise, s * vec2(0.62, 1.9) - uFlow * uTime).rg
         + texture2D(uNoise, s * vec2(1.45, 4.3) - uFlow * uTime * 1.7 + vec2(uTime * 0.011, uTime * 0.017)).rg - 1.0;
  vec2 g = uPart.xy + q * uPart.zw;
  g += n * m * uBend * uPart.zw / uWorld.zw;
  vec3 c = texture2D(uGround, vec2(g.x, 1.0 - g.y)).rgb;
  float slope = n.y * 0.9 + n.x * 0.45;
  c = mix(c, uSky, clamp(0.10 + slope * 0.5, 0.0, 0.42) * m);
  // 波谷略暗、波稜一道細亮線，才有起伏
  c *= 1.0 + 0.24 * clamp(slope, -0.7, 0.4) * m;
  float web = smoothstep(0.90, 1.0, 1.0 - abs(n.x * 0.8 + n.y)) * 0.13;
  float spark = (smoothstep(0.36, 0.56, slope) + web) * smoothstep(0.1, 0.5, m);
  c += uSky * spark * uGlint;
  for (int i = 0; i < ${GLEAMS}; i++) {
    vec2 d = w - uLamp[i].xy;
    float reach = max(uLamp[i].z, 1.0);
    float down = smoothstep(-6.0, 14.0, d.y) * max(0.0, 1.0 - d.y / reach);
    float wide = 9.0 + d.y * 0.10;
    float across = (d.x + n.x * 42.0) / wide;
    c += vec3(1.0, 0.62, 0.24) * down * exp(-across * across) * (0.35 + 1.5 * max(0.0, slope + 0.12)) * step(1.5, uLamp[i].z);
  }
  gl_FragColor = vec4(c * m, m);
}`;

/** 水面映出來的天色：白天偏白，黃昏橘紅，入夜是冷冷的月光 */
export function skyOn(light: Light): [number, number, number] {
  const mix = (day: number, warm: number, moon: number) => { const w = Math.min(1, light.dawn * .7 + light.dusk), v = day + (warm - day) * w; return v + (moon - v) * light.night; };
  return [mix(.66, 1, .42), mix(.92, .66, .55), mix(.96, .44, .80)];
}

/** 哪裡是水：一格六點，橋和岸不算，邊緣糊開 */
function mask(zone: Zone, top: number, bottom: number): HTMLCanvasElement {
  const rows = zone.rows, cols = rows[0]!.length, el = document.createElement('canvas'), u = TILE / STEP;
  const at = (c: number, r: number) => rows[Math.min(rows.length - 1, r)]?.[Math.max(0, Math.min(cols - 1, c))];
  el.width = (cols + SIDE * 2) * u; el.height = (bottom - top) * u;
  const g = el.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, el.width, el.height);
  // 先畫淡的外圈，再把水心填滿，岸邊就不會跟著晃
  for (const [tone, pad] of [['#444', 1], ['#999', 2], ['#fff', 3]] as const) {
    g.fillStyle = tone;
    for (let r = top; r < bottom; r++) for (let c = -SIDE; c < cols + SIDE; c++) {
      if (at(c, r) !== '~') continue;
      const wet = (dc: number, dr: number) => at(c + dc, r + dr) === '~', l = wet(-1, 0) ? 0 : pad, t = wet(0, -1) ? 0 : pad + 1;
      g.fillRect((c + SIDE) * u + l, (r - top) * u + t, u - l - (wet(1, 0) ? 0 : pad), u - t - (wet(0, 1) ? 0 : pad));
    }
  }
  return el;
}

export class TownWater {
  private quads: Phaser.GameObjects.Shader[] = [];
  private time = 0;
  private sky: [number, number, number] = [.8, .9, .9];
  private glint = 1;
  private lamps = new Array<number>(GLEAMS * 3).fill(0);
  /** 沒有水、是雲海、或手機不支援時回傳 null */
  static make(scene: Phaser.Scene, zone: Zone): TownWater | null {
    return able(scene) && zone.water !== 'mist' && zone.rows.some((r) => r.includes('~')) ? new TownWater(scene, zone) : null;
  }
  private constructor(private scene: Phaser.Scene, zone: Zone) {
    const { scale, parts } = outskirts(zone), top = zone.rows.findIndex((r) => r.includes('~')), last = zone.rows.reduce((n, r, i) => r.includes('~') ? i : n, 0);
    const bottom = last === zone.rows.length - 1 ? last + 1 + SOUTH : last + 1, wide = (zone.rows[0]!.length + SIDE * 2) * TILE, sea = zone.water === 'sea', name = `fx-water-${zone.id}`;
    if (!scene.textures.exists(name)) scene.textures.addCanvas(name, mask(zone, top, bottom));
    const hash = noise(scene), x0 = -SIDE * TILE, y0 = top * TILE, tall = (bottom - top) * TILE;
    for (const [i, p] of parts.entries()) {
      // 這一塊地面和水域重疊的長方形，用世界座標算
      const left = p.x / scale + x0, up = p.y / scale - BED * TILE, w = p.w / scale, h = p.h / scale;
      const a = Math.max(left, x0), b = Math.max(up, y0), c = Math.min(left + w, x0 + wide), d = Math.min(up + h, y0 + tall);
      if (c - a < 2 || d - b < 2) continue;
      const world = [a, b, c - a, d - b], part = [(a - left) / w, (b - up) / h, (c - a) / w, (d - b) / h], wet = [(a - x0) / wide, (b - y0) / tall, (c - a) / wide, (d - b) / tall];
      const quad = paint(scene, 'TownWater', WATER, ['uGround', 'uMask', 'uNoise'], [partKey(zone.id, i), name, hash], (set) => {
        set('uWorld', world); set('uPart', part); set('uWet', wet); set('uFlow', sea ? [.006, .030] : [.052, .004]); set('uTime', this.time); set('uBend', sea ? 13 : 10);
        set('uSky', this.sky); set('uGlint', this.glint); set('uLamp[0]', this.lamps);
      }, c - a, d - b);
      quad.setOrigin(0).setPosition(a, b).setDepth(-9.5);
      scene.add.existing(quad); this.quads.push(quad);
    }
    scene.events.once('shutdown', () => { if (scene.textures.exists(name)) scene.textures.remove(name); });
  }
  update(dt: number, held: boolean, light: Light, gleams: readonly Gleam[]): void {
    const on = lively(), view = this.scene.cameras.main.worldView;
    for (const q of this.quads) q.setVisible(on && q.y < view.bottom + 8 && q.y + q.height > view.y - 8);
    if (!on || !this.quads.some((q) => q.visible)) return;
    if (!held) this.time += Math.min(dt, 60) / 1000;
    this.sky = skyOn(light); this.glint = .7 - .3 * light.night;
    const seen = light.lamps > .05 ? gleams.filter((l) => l.x > view.x - 60 && l.x < view.right + 60 && l.y > view.y - 160 && l.y < view.bottom) : [];
    for (let i = 0; i < GLEAMS; i++) { const l = seen[i]; this.lamps[i * 3] = l?.x ?? 0; this.lamps[i * 3 + 1] = l?.y ?? 0; this.lamps[i * 3 + 2] = l ? l.r * light.lamps : 0; }
  }
}
