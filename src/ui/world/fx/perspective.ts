import type Phaser from 'phaser';
import { crownNodes } from './crown.ts';

// Phaser 只在第一次畫到這層時建立節點。沿用相機調色使用的暫存與取樣，
// 不讀回深度、不另做全畫面的霧或模糊。介面和書頁都在畫布外面。
export const PERSPECTIVE = 'KingdomPerspective';
export type Lens = Phaser.Filters.ColorMatrix & { air?: number[] };
const FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;
uniform sampler2D uMainSampler;
uniform vec4 uFieldRows[3];
uniform vec4 uAir;
varying vec2 outTexCoord;
void main () {
  vec4 c = texture2D(uMainSampler, outTexCoord);
  // 以預乘色直接算三列，包含偏移也乘上原來的透明度。
  vec3 rgb = vec3(dot(c, uFieldRows[0]), dot(c, uFieldRows[1]), dot(c, uFieldRows[2]));
  vec2 p = vec2(outTexCoord.x - 0.5, outTexCoord.y - uAir.y);
  float farSide = smoothstep(0.035, 0.56, p.y);
  float nearSide = smoothstep(0.055, 0.52, -p.y);
  // 從角色腳下往遠方看，暗處吃到天光，朝陽和夕照從相反方向照進來。
  float luma = dot(c.rgb, vec3(0.23, 0.68, 0.09));
  float warmth = clamp(0.14 + uAir.z * (0.8 - p.x * uAir.w), 0.0, 1.0);
  vec3 mist = mix(vec3(0.58, 0.73, 0.82), vec3(1.0, 0.78, 0.50), warmth);
  rgb = mix(rgb, mist * c.a, farSide * (0.235 - 0.135 * luma));
  // 近處林下留住暗綠，避開高光與白色名牌。
  float rim = nearSide * (0.46 + 2.0 * p.x * p.x) * (1.0 - luma);
  rgb *= 1.0 - vec3(0.24, 0.16, 0.08) * rim;
  gl_FragColor = vec4(clamp(mix(c.rgb, rgb, uAir.x), vec3(0.0), vec3(c.a)), c.a);
}`;

/** 走 Phaser 公開的 renderNodes 入口。由已載入 Phaser 的場景註冊，規則與測試不載入引擎。 */
export function fieldNodes(phaser: typeof Phaser) {
  return {
    ...crownNodes(phaser),
    [PERSPECTIVE]: class extends phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
      private rows = new Float32Array(12);
      constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
        super(PERSPECTIVE, manager, undefined, FRAG);
      }
      setupUniforms(lens: Lens) {
        const m = lens.colorMatrix.getData();
        for (let row = 0; row < 3; row++) {
          const i = 4 * row, j = 5 * row;
          this.rows[i] = m[j]!;
          this.rows[i+1] = m[j+1]!;
          this.rows[i+2] = m[j+2]!;
          this.rows[i+3] = m[j+4]!;
        }
        this.programManager.setUniform('uFieldRows[0]', this.rows);
        this.programManager.setUniform('uAir', lens.air);
      }
    },
  };
}
