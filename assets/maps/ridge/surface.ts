import { route } from './route.ts';
import grass from '../../map/ground-grass.webp';
import soil from '../../map/ground-dirt.webp';
import stone from '../../map/ground-cobble.webp';
import { indices, stride, tile, vertices, type View } from './mesh.ts';

export const materials = { grass, soil, stone };
export type Images = Record<string, HTMLCanvasElement | HTMLImageElement>;
export interface Surface {
  mode: string;
  draw(v: View): { draws: number; triangles: number };
  dispose(): void;
}

const vertex = `
attribute vec3 pos;
attribute vec3 values;
uniform vec3 eye;
uniform vec4 lens;
varying vec2 uv;
varying vec3 info;
void main(){
  vec3 p = pos-eye;
  float y = p.y*lens.z - p.z*lens.w;
  float depth = p.y*lens.w + p.z*lens.z;
  gl_Position = vec4(p.x*lens.x, -y*lens.y, -depth/8192., 1.);
  uv = pos.xy / 256.;
  info = values;
}`;

const fragment = `
precision highp float;
varying vec2 uv;
varying vec3 info;
uniform sampler2D grass;
uniform sampler2D soil;
uniform sampler2D stone;
void main(){
  vec3 g = texture2D(grass, uv*.69).rgb;
  vec3 d = texture2D(soil, uv*.91).rgb;
  vec3 c = texture2D(stone, uv*1.84).rgb;
  vec3 broad = texture2D(grass, vec2(uv.y,-uv.x)*.17).rgb;
  float broken = (g.g-.54)*63. + (broad.g-.54)*36. + (d.r-.7)*28.;
  float verge = info.x + broken;
  float wear = 1. - smoothstep(29.,49.,verge);
  float ruts = 1. - smoothstep(1.,7.,abs(info.x-17.+broken*.15));
  float bank = 1. - smoothstep(0.,15.,abs(verge-41.));
  float apron = 1. - smoothstep(-8.,9.,info.y + broken);
  vec3 grassland = g*vec3(.91, .94, .87) + vec3(.023,.032,.02);
  grassland *= .69 + broad.g*.57;
  vec3 road = d * vec3(1.02,.99,.95) * (1. - ruts*.137);
  vec3 base = mix(grassland,road,wear) * (1.-bank*.20);
  base = mix(base,c*vec3(.91,.93,.96),apron);
  float light = clamp(info.z,.47,1.35);
  gl_FragColor = vec4(base*light + max(0.,1.-light)*vec3(.035,.054,.087),1.);
}`;

/** 只保留鏡頭周圍的地塊。共用索引、材質，不為每幀重建網格。 */
export function terrain(gl: WebGLRenderingContext, images: Images): Surface {
  const program = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) ?? '著色器無法使用');
    gl.attachShader(program, shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) ?? '無法連接地表材質');
  gl.useProgram(program);
  const eye = gl.getUniformLocation(program, 'eye'), lens = gl.getUniformLocation(program, 'lens');
  const location = ['pos', 'values'].map(key => gl.getAttribLocation(program, key));
  location.forEach(a => gl.enableVertexAttribArray(a));
  const textures = Object.keys(materials).map((key, i) => {
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, images[key]!);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(gl.getUniformLocation(program, key), i);
    return tex;
  });
  const faces = indices(), index = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  const loaded = new Map<string, WebGLBuffer>();
  return {
    mode: 'WebGL',
    draw(v) {
      const { w, h, sine, cosine, x, y, z, zoom } = v;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(eye, x, y, z);
      gl.uniform4f(lens, 2 * zoom / w, 2 * zoom / h, sine, cosine);
      const halfX = w / (2 * zoom) + 1, halfY = (h / (2 * zoom) + 260) / sine;
      const seen = new Set<string>();
      for (let j = Math.floor((y - halfY) / tile); j <= Math.floor((y + halfY) / tile); j++) {
        for (let i = Math.floor((x - halfX) / tile); i <= Math.floor((x + halfX) / tile); i++) {
          const key = route.expansion + ':' + i + ',' + j;
          seen.add(key);
          let buffer = loaded.get(key);
          if (buffer) gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          else {
            buffer = gl.createBuffer()!;
            loaded.set(key, buffer);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, vertices(i * tile, j * tile), gl.STATIC_DRAW);
          }
          location.forEach((a, k) => gl.vertexAttribPointer(a, 3, gl.FLOAT, false, stride * 4, k * 12));
          gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
        }
      }
      for (const [key, b] of loaded) if (!seen.has(key)) { gl.deleteBuffer(b); loaded.delete(key); }
      return { draws: seen.size, triangles: seen.size * faces.length / 3 };
    },
    dispose() {
      for (const b of loaded.values()) gl.deleteBuffer(b);
      loaded.clear();
      gl.deleteBuffer(index); textures.forEach(tex => gl.deleteTexture(tex)); gl.deleteProgram(program);
    },
  };
}
