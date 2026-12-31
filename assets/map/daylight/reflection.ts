/** 河岸的倒影。只抄臨水物件原本那一格，不擷取遊戲畫面，也不把人名、路標倒映下去。 */
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { HALF, SCALE as S, type Realm } from '../../../src/engine/realm.ts';
import { ledgeIndex } from '../../../src/engine/landform/channel.ts';
import { channels, creekHalf, feeders, inCreek, outletChannel } from '../../../src/engine/landform/streams.ts';
import { tributaries } from '../../../src/engine/landform/tributaries.ts';
import { reachAt, streams } from '../../../src/engine/landform/river.ts';
import { able } from '../../../src/ui/world/fx/level.ts';
import { noise, paint } from '../../../src/ui/world/fx/paint.ts';
import { tidalStrips } from '../../../src/ui/world/tides.ts';
import { shoals } from '../../../src/ui/world/shoals.ts';
import { spans } from '../kingdom048/segments.ts';
import { sun, type Light } from './sun.ts';
import { stopped } from './weather.ts';

type Image = Phaser.GameObjects.Image;
type Bed = { x:number; y:number; endX:number; endY:number; radius:number; vx:number; vy:number; shelf?: boolean };
type Box = { x: number; y: number; width: number; height: number };
const { min, max, abs, round } = Math;

/** 水面映出來的天色：白天偏白，黃昏橘紅，入夜是冷冷的月光 */
export function skyOn(light: Light): [number, number, number] {
  const mix = (day: number, warm: number, moon: number) => { const w = min(1, light.dawn * .7 + light.dusk), v = day + (warm - day) * w; return v + (moon - v) * light.night; };
  return [mix(.66, 1, .42), mix(.92, .66, .55), mix(.96, .44, .80)];
}

// 地磚的 y 往下，WebGL 的紋理往上。在原本的水紋上偏折倒影，波峰反光處仍透出水色。
export const SHORE = `
uniform sampler2D uShore;
uniform vec2 uSun;
vec4 mirror(vec2 uv, vec2 wave, vec2 unit, float slope) {
  vec2 p = uv + vec2(14.0, 7.0) * unit * wave;
  vec4 ink = texture2D(uShore, vec2(p.x, 1.0 - p.y));
  ink.rgb *= vec3(0.69, 0.81, 0.84);
  return ink * (0.54 - 0.27 * clamp(slope, -0.45, 1.0)) * uSun.y;
}`;

const RIVER = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uCurrent;
uniform sampler2D uNoise;
uniform vec4 uGrid;
uniform vec3 uSky;
uniform float uPhase;
varying vec2 outTexCoord;
${SHORE}
void main() {
  vec4 map = texture2D(uCurrent, outTexCoord);
  if (map.a < 0.08) { gl_FragColor = vec4(0.0); return; }
  vec2 q = vec2(outTexCoord.x, 1.0 - outTexCoord.y);
  vec2 s = uGrid.xy + q * uGrid.zw;
  // 兩組循環相差半拍。浪沿當地流向前進，轉彎處不會隨時間越扯越長。
  vec2 v = (map.rg / map.a - 0.5) * vec2(0.88, 1.86);
  vec2 a = texture2D(uNoise, s - v * uPhase).rg;
  vec2 b = texture2D(uNoise, s - v * fract(uPhase + 0.5)).rg;
  vec2 n = (mix(a, b, abs(uPhase * 2.0 - 1.0)) - 0.5) * 1.65;
  float slope = n.y + n.x * (0.36 + uSun.x);
  float light = smoothstep(0.20, 0.74, slope);
  vec4 shade = mirror(q, n, vec2(1.0 / 112.0, 1.0 / 52.0) / uGrid.zw, slope);
  float edge = map.b > 0.02 ? smoothstep(0.08, 0.87, map.a) : smoothstep(0.62, 0.98, map.a);
  float k = (0.12 + 0.42 * light) * uSun.y;
  vec3 col = mix(vec3(0.025, 0.19, 0.24), uSky, smoothstep(-0.05, 0.53, slope));
  gl_FragColor = (shade + (1.0 - shade.a) * vec4(col * k, k)) * edge;
}`;

/** 沿用鋪地磚與水花的分段索引。只收畫面內的河段，讓開瀑布、洲頭和白蝕。 */
export function riverBeds(world: Realm, area: Box) {
  const beds: Bed[] = [];
  const { x, y, width, height } = area;
  for (const lines of [world.rivers, channels, feeders]) {
    const main = lines === world.rivers;
    for (const block of spans(lines, main ? 22 : lines === channels ? 21 : 20)) {
      const k = block.line;
      if ((main && k >= streams.length) || block.right < x - 60 || block.left > x + width + 60 ||
          block.bottom < y - 60 || block.top > y + height + 60) continue;
      const path = lines.lines[k]!;
      const half = main ? HALF.river : lines === feeders ? tributaries[k]!.half : creekHalf[k]!;
      for (let i = block.first; i < block.end; i++) {
        const [a,b] = path[i-1]!, [u,v] = path[i]!;
        if (max(a,u)*S < x-60 || min(a,u)*S > x+width+60 || max(b,v)*S < y-60 || min(b,v)*S > y+height+60) continue;
        const mx = (a+u)/2, my = (b+v)/2, d = Math.hypot(u-a,v-b);
        if (!d || !world.isLand(mx,my) || world.isLake(mx,my) || world.fade(mx,my) > 0 || stopped(sun,mx,my)) continue;
        if (main && (abs(i-.5-(ledgeIndex[k] ?? -9)) < 1.5 || shoals(world).split[k]?.has(i))) continue;
        const section = main ? reachAt(k,i-1) : lines === channels && k === outletChannel ? reachAt(4,i-1) : undefined;
        // 紅綠通道存水流向量。依斷面流速移動，窄溪沿用河浪的寬度估算。
        const speed = min(.47, .09 + (section?.speed ?? half*S/20) * .155) / d;
        beds.push({x:a*S, y:b*S, endX:u*S, endY:v*S, radius:half*S*.74, vx:(u-a)*speed, vy:(v-b)*speed});
      }
    }
  }
  return beds;
}

/** 湖海只有近岸的一帶映光。海側跟潮汐共用可起浪的岸段，整個光斑都要在最大退潮線外。
 * 靠湖心的一側用湖岸實際輪廓判斷，退讓支流、棧道及聚落。兩者都不改動原水線。 */
export function shoreLights(r: Realm, area: Box) {
  const lights: Bed[] = [], {x,y,width,height} = area;
  const right = x+width, bottom = y+height;
  function patch(px:number, py:number, radius:number, vx:number, vy:number, sea:boolean) {
    if (px+radius<x || py+radius<y || px-radius>right || py-radius>bottom) return;
    const u=px/S, v=py/S, gap=(radius+68)/S;
    if (r.fade(u,v)>0 || stopped(sun,u,v) || r.verge(u,v,gap+.1)<gap) return;
    if (sea ? r.isLand(u,v) || r.coast.near(u,v,gap) :
        !r.isMirrorLake(u,v) || r.rivers.near(u,v,(radius+10)/S)) return;
    if (inCreek(u,v,radius/S+.35)) return;
    const close = (p:{at:readonly number[]}) => Math.hypot(p.at[0]!-u,p.at[1]!-v)*S < radius+190;
    if (r.stations.some(close) || r.stops.some(close)) return;
    lights.push({x:px, y:py, endX:px, endY:py, radius, vx, vy, shelf:true});
  }
  for (const {a,b} of tidalStrips(r,{x,y,right,bottom})) {
    const steps=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/48);
    for (let i=0;i<steps;i++) {
      const f=(i+.5)/steps;
      const dx=a.dx+(b.dx-a.dx)*f, dy=a.dy+(b.dy-a.dy)*f;
      // 外海的浪從深處往岸上推，避開最遠退潮的 61 像素、潮池和碼頭。
      patch(a.x+(b.x-a.x)*f+dx*152,a.y+(b.y-a.y)*f+dy*152,68,-dx*.36,-dy*.36,true);
    }
  }
  for (const block of spans(r.rivers,22)) {
    if (block.line !== streams.length || block.right<x-140 || block.left>right+140 ||
        block.bottom<y-140 || block.top>bottom+140) continue;
    const lake=r.rivers.lines[block.line]!;
    for (let i=block.first;i<block.end;i++) {
      const [a,b]=lake[i-1]!, [c,d]=lake[i]!;
      const mx=(a+c)*.5, my=(b+d)*.5, len=Math.hypot(d-b,c-a);
      if (!len || mx*S<x-140 || mx*S>right+140 || my*S<y-140 || my*S>bottom+140) continue;
      const dx=(d-b)/len, dy=(a-c)/len;
      const sign=r.isMirrorLake(mx+dx*.5,my+dy*.5)?1:-1;
      patch(mx*S+sign*dx*75,my*S+sign*dy*75,56,.11,.04,false);
    }
  }
  return lights;
}

/** 以較寬的乾帶切掉路、橋板和欄杆。反光邊界永遠取自未扭曲的遮罩。 */
function currentMap(ink: CanvasRenderingContext2D, world: Realm, area: Box, beds: ReturnType<typeof riverBeds>) {
  const { x, y, width, height } = area;
  ink.save();
  ink.scale(ink.canvas.width / width, ink.canvas.height / height);
  ink.translate(-x,-y); ink.clearRect(x,y,width,height);
  ink.lineCap = 'round'; ink.lineJoin = 'round';
  for (const bed of beds) {
    const red=round(127.5+255*bed.vx), green=round(127.5+255*bed.vy);
    if (bed.shelf) {
      const {x,y,radius:r}=bed;
      const spot=ink.createRadialGradient(x,y,0,x,y,r);
      spot.addColorStop(0,`rgb(${red},${green},255)`);
      spot.addColorStop(1,`rgba(${red},${green},255,0)`);
      ink.fillStyle=spot; ink.fillRect(x-r,y-r,r*2,r*2);
      continue;
    }
    ink.strokeStyle = `rgb(${red},${green},0)`;
    ink.lineWidth = bed.radius*2;
    ink.beginPath(); ink.moveTo(bed.x,bed.y); ink.lineTo(bed.endX,bed.endY); ink.stroke();
  }
  ink.globalCompositeOperation = 'destination-out';
  for (const lines of [world.roads, world.trails]) {
    ink.lineWidth = lines === world.roads ? 124 : 84;
    ink.beginPath();
    for (const block of spans(lines,10)) {
      if (block.right < x - 64 || block.left > x + width + 64 || block.bottom < y - 64 || block.top > y + height + 64) continue;
      const path = lines.lines[block.line]!, first = path[block.first-1]!;
      ink.moveTo(first[0]*S, first[1]*S);
      for (let i = block.first; i < block.end; i++) ink.lineTo(path[i]![0]*S, path[i]![1]*S);
    }
    ink.stroke();
  }
  ink.restore();
}

const towns = new WeakMap<Phaser.Scene, Reflection>();
const texture = (scene: Phaser.Scene, key:string, w:number, h:number) => {
  const tex = scene.textures.createCanvas(key,w,h)!;
  scene.events.once('shutdown', () => { if (scene.textures.exists(key)) scene.textures.remove(key); });
  return tex;
};

/** 鎮上共用原有的水面著色器與水域遮罩。野外才需要局部流向圖，沿河移動時每 80 像素補一次。 */
export class Reflection {
  readonly sun = [0,0];
  private shore?: Phaser.Textures.CanvasTexture;
  private flow?: Phaser.Textures.CanvasTexture;
  private quad?: Phaser.GameObjects.Shader;
  private sky = [0,0,0];
  private grid = [0,0,1,1];
  private phase = 0;
  private last?: Box;
  private stops?: Realm['stops'];
  private due = 0;
  private cast: string | undefined = '';
  private constructor(private scene: Phaser.Scene, private box: Box | undefined, private world?: Realm) {}

  static make(scene: Phaser.Scene, town?: Zone): Reflection | null {
    if (!able(scene)) return null;
    if (town) return towns.get(scene) ?? null;
    const world = (scene.sys.settings.data as {realm?: Realm} | undefined)?.realm;
    return world ? new Reflection(scene, undefined, world) : null;
  }

  static town(scene: Phaser.Scene, area: Box) {
    const layer = new Reflection(scene, area);
    layer.shore = texture(scene,'town-shore', min(384,Math.ceil(area.width/3)), min(256,Math.ceil(area.height/3)));
    towns.set(scene, layer);
    scene.events.once('shutdown', () => towns.delete(scene));
    return { key: layer.shore.key, sun: layer.sun };
  }

  private relocate(view: Box, world: Realm) {
    this.stops = world.stops;
    const area = this.last = {x:Math.floor(view.x)-80, y:Math.floor(view.y)-80, width:Math.ceil(view.width)+161, height:Math.ceil(view.height)+161};
    const beds = shoreLights(world,area).concat(riverBeds(world,area));
    this.box = undefined;
    if (!beds.length) return;
    let x=area.x+area.width, y=area.y+area.height, right=area.x, bottom=area.y;
    for (const b of beds) {
      x=min(x, b.x-b.radius, b.endX-b.radius); y=min(y, b.y-b.radius, b.endY-b.radius);
      right=max(right, b.x+b.radius, b.endX+b.radius); bottom=max(bottom, b.y+b.radius, b.endY+b.radius);
    }
    x = max(area.x,Math.floor(x)-5); y = max(area.y,Math.floor(y)-5);
    const width = min(area.x+area.width,Math.ceil(right)+5)-x, height = min(area.y+area.height,Math.ceil(bottom)+5)-y;
    if (width<=0 || height<=0) return;
    this.box = {x,y,width,height};
    if (this.cast) this.cast = undefined;
    this.due = 0;
    const {scene} = this;
    this.flow ??= texture(scene,'river-flow',160,224);
    this.shore ??= texture(scene,'river-shore',160,224);
    currentMap(this.flow.context,world,this.box,beds);
    this.flow.refresh();
    if (!this.quad) {
      this.quad = paint(scene,'RiverReflection', RIVER, ['uCurrent','uNoise','uShore'], [this.flow.key,noise(scene),this.shore.key], (set) => {
        set('uGrid',this.grid); set('uPhase',this.phase); set('uSun',this.sun); set('uSky',this.sky);
      }, width, height);
      scene.add.existing(this.quad.setDepth(-8.5));
    }
    this.grid = [x/112%1,y/52%1,width/112,height/52];
    this.quad.setSize(width,height).setOrigin(0).setPosition(x,y);
  }

  private reflect(images: readonly Image[], box: Box) {
    const {x,y,width,height} = box;
    const near = images.filter(i => i.active && i.visible && i.alpha > .25 && i.displayHeight >= 26 &&
      i.y >= y-170 && i.y < y+height && i.x+i.displayWidth > x && i.x-i.displayWidth < x+width);
    const key = near.map(i => i.texture.key+'/'+i.frame.name+'/'+round(i.x)+'/'+round(i.y)+'/'+Number(i.flipX)).join(',');
    if (key === this.cast) return;
    this.cast = key;
    const tex = this.shore!, ink = tex.context;
    ink.save(); ink.scale(tex.width/width,tex.height/height); ink.translate(-x,-y);
    ink.clearRect(x,y,width,height);
    for (const item of near) {
      const f = item.frame, src = item.texture.getSourceImage(f.name);
      if (!(src instanceof HTMLCanvasElement || src instanceof HTMLImageElement) || !src.width || !src.height) continue;
      ink.save(); ink.translate(item.x,item.y); ink.scale(1,-.62); ink.rotate(item.rotation);
      ink.scale(item.scaleX * (item.flipX ? -1 : 1), item.scaleY * (item.flipY ? -1 : 1));
      // 和 Phaser 的 Image 使用相同的翻面軸。原點偏離中線的樹不能倒映到另一側。
      const ox = item.flipX && !f.customPivot ? f.realWidth-item.displayOriginX : item.displayOriginX;
      const oy = item.flipY && !f.customPivot ? f.realHeight-item.displayOriginY : item.displayOriginY;
      ink.drawImage(src, f.cutX, f.cutY, f.cutWidth, f.cutHeight, f.x-ox, f.y-oy, f.cutWidth, f.cutHeight);
      ink.restore();
    }
    ink.restore(); tex.refresh();
  }

  update(dt: number, paused: boolean, light: Light, strength: number, images: readonly Image[]) {
    this.sun[0] = light.side * .34;
    this.sun[1] = strength * (1 - .8*light.night);
    const v = this.scene.cameras.main.worldView;
    if (!strength || !v.width || !v.height) { this.quad?.setVisible(false); return; }
    if (this.world) {
      // 走近地標時鏡頭會逐格變焦。只有視野越出邊界或縮小一大截才需要重傳。
      const b=this.last;
      if (!b || this.stops !== this.world.stops || v.x<b.x || v.y<b.y || v.right>b.x+b.width || v.bottom>b.y+b.height ||
          b.width>v.width+420 || b.height>v.height+420) this.relocate(v,this.world);
    }
    const b = this.box;
    if (!b || v.right<=b.x || v.x>=b.x+b.width || v.bottom<=b.y || v.y>=b.y+b.height) { this.quad?.setVisible(false); return; }
    if ((this.due -= dt) <= 0) { this.due=320; this.reflect(images,b); }
    if (this.quad) {
      this.quad.setVisible(true);
      if (!paused) this.phase = (this.phase + min(60,dt)*.00037)%1;
      this.sky = skyOn(light);
    }
  }
}
