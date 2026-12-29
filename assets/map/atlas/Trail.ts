/** 王國地表回饋。距離決定落腳，時間決定消散。不動用遇敵亂數，也不參與碰撞。 */
import type Phaser from 'phaser';

import type { Realm } from '../../../src/engine/realm.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { sun } from '../daylight/sun.ts';
import { surface } from './surface.ts';

const KEY = 'kingdom-trail';
const frames = ['step','dust','leaf','wake','print','snow','plume','butterfly','firefly'] as const;
type Kind = typeof frames[number];

/** 小圖只畫一次，重進場景繼續共用。鞋印與水紋都朝右。 */
function brushes(textures: Phaser.Textures.TextureManager): void {
  if (textures.exists(KEY)) return;
  const canvas = document.createElement('canvas');
  canvas.width = frames.length * 96; canvas.height = 96;
  const g = canvas.getContext('2d')!;
  const fill = (color: string, path: string) => {
    g.fillStyle = color; g.fill(new Path2D(path));
  };
  // 鞋跟和鞋掌之間留空，下緣帶一小圈亮土。
  const sole = 'M9 34Q5 48 10 63L28 61L28 35Z M36 35C54 28 86 24 86 48C86 71 56 65 36 61Z';
  g.translate(0, 4); fill('#fff0b6', sole); g.translate(0, -4); fill('#392519', sole);
  g.translate(96, 0);
  for (const [x, y, r] of [[34,50,32],[58,38,36],[68,58,25]] as const) {
    const haze = g.createRadialGradient(x, y, 1, x, y, r);
    haze.addColorStop(0, '#ffe9b6'); haze.addColorStop(.42, '#c3894985'); haze.addColorStop(1, '#c3894900');
    g.fillStyle = haze; g.fillRect(0, 0, 96, 96);
  }
  fill('#905729bf', 'M15 43l6 -3l3 5l-7 2Z M40 17l3 -5l5 3l-3 4Z M64 60l4 -4l4 3l-3 4Z');
  fill('#fff7c6', 'M33 29l4 -1l2 4l-5 1Z M73 36l5 -3l3 4l-6 3Z');
  g.translate(96, 0);
  fill('#5c3c1a', 'M4 63Q28 52 34 41Q50 17 92 26Q73 79 24 58L6 69Z');
  fill('#c0842d', 'M21 55Q58 57 86 29Q64 70 21 55Z');
  fill('#ebc462', 'M23 54Q48 22 86 29Q54 51 23 54Z');
  g.translate(96, 0);
  fill('#15575599', 'M2 62Q61 69 93 29Q57 78 2 62Z');
  fill('#fffeec', 'M1 58Q49 61 92 25Q60 66 1 58Z M13 47Q48 46 65 34Q50 50 13 47Z');
  for (const [x,y,r] of [[8,51,2],[26,42,2],[34,53,3],[69,50,2],[81,32,3],[78,52,1.5]] as const) {
    g.beginPath(); g.arc(x,y,r,0,2*Math.PI); g.fill();
  }
  // 雪面背光的凹痕與被鞋尖踢散的雪粉。
  g.translate(96, 0);
  g.translate(0, 6); fill('#fcfeff', sole); g.translate(0, -6); fill('#405673', sole);
  fill('#adbed0', 'M13 39L24 38L24 54L12 56Z M39 40Q82 26 81 49Q78 63 39 54Z');
  g.translate(96, 0);
  const powder = g.createRadialGradient(48, 52, 3, 48, 52, 43);
  powder.addColorStop(0, '#f7feffdf'); powder.addColorStop(1, '#f7feff00');
  g.fillStyle = powder; g.fillRect(0, 0, 96, 96);
  for (let i = 0; i < 18; i++) {
    const x = 49 + 39 * Math.cos(i * 5), y = 45 + 36 * Math.sin(i * 2);
    g.fillStyle = i % 4 ? '#fff' : '#7595ac'; g.beginPath(); g.arc(x,y,1 + i%4,0,2*Math.PI); g.fill();
  }
  // 掠過芒草，帶起幾縷銀白的長穗。
  g.translate(96, 0);
  fill('#72642e', 'M4 74Q41 34 90 17Q43 44 4 77Z');
  for (let i = 0; i < 12; i++) {
    const x = 20 + i * 5, y = 59 - i * 3.3;
    fill(i%3 ? '#f3deab' : '#b99966', 'M'+x+' '+y+' q3 -19 17 -23 q-8 13 -17 23 m0 0 q20 -10 25 -7 q-10 8 -25 7');
  }
  // 林緣的紫斑蝶。飛行時讓雙翅在身體兩側收合。
  g.translate(96, 0);
  for (const side of [-1, 1]) {
    g.save(); g.translate(48, 48); g.scale(side, 1);
    fill('#221d23', 'M0 3Q18 -41 42 -39Q48 -34 28 4Q43 34 19 34Q6 34 0 3');
    fill('#7253c1', 'M5 1Q19 -32 38 -34Q31 -13 21 -1Z');
    fill('#49347e', 'M6 5L23 4Q37 26 20 28Q10 29 6 5');
    fill('#ddd6eb', 'M15 -12L22 -23L20 -14Z M30 -21L36 -29L33 -20Z M21 20l4 -3l2 5l-3 1Z M12 17l5 4l-3 4Z');
    g.restore();
  }
  fill('#272024', 'M45 6L48 21L51 6L51 29L48 38L45 29Z');
  g.translate(96, 0);
  const glow = g.createRadialGradient(48,48,1,48,48,42);
  glow.addColorStop(0, '#fffde2'); glow.addColorStop(.18, '#f5ffae'); glow.addColorStop(.37, '#cdff5f75'); glow.addColorStop(1, '#a7ff3900');
  g.fillStyle = glow; g.fillRect(0, 0, 96, 96);
  const atlas = textures.addCanvas(KEY, canvas)!;
  frames.forEach((key, i) => atlas.add(key, 0, i*96, 0, 96, 96));
}

interface Mark {
  image: Phaser.GameObjects.Image;
  kind: Kind;
  age: number;
  life: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  angle: number;
  width: number;
  opacity: number;
}

export class Trail {
  lift?: (x: number, y: number) => number;
  private marks: Mark[] = [];
  private next = 0;
  private travel = 0;
  private step = 0;
  private atSea = false;
  private quiet = 0;
  private alive = 0;

  constructor(scene: Phaser.Scene, private x: number, private y: number, private stride: number, private area: Realm | Zone) {
    brushes(scene.textures);
    // 場景自行銷毀這些共用貼圖的立牌，途中不增建物件或 tween。
    for (let i = 0; i < 28; i++) {
      const image = scene.add.image(0, 0, KEY, 'step').setDepth(-5).setVisible(false);
      this.marks.push({ image, kind:'step', age:0, life:0, x:0, y:0, dx:0, dy:0, angle:0, width:0, opacity:0 });
    }
  }

  private put(kind: Kind, x: number, y: number, dx: number, dy: number, angle: number,
    width: number, opacity: number, life: number, flip = false): void {
    const m = this.marks[this.next]!;
    this.next = (this.next + 1) % this.marks.length;
    if (!m.image.visible) this.alive++;
    m.kind = kind; m.age = 0; m.life = life; m.x = x; m.y = y - (this.lift?.(x, y) ?? 0);
    m.dx = dx; m.dy = dy; m.angle = angle; m.width = width; m.opacity = opacity;
    m.image.setFrame(kind).setFlipY(flip).setVisible(true);
  }

  update(x: number, y: number, ground: string, dt: number, feet: { landed: number; overrun: number }): void {
    const dx = x - this.x, dy = y - this.y, distance = Math.hypot(dx, dy);
    this.x = x; this.y = y;
    if (distance > this.stride * 2) {
      for (const m of this.marks) m.image.setVisible(false);
      this.travel = this.alive = 0;
      return;
    }
    if (this.quiet > 0) this.quiet = Math.max(0, this.quiet - dt);
    const sea = ground === 'b';
    if (sea !== this.atSea) { this.atSea = sea; this.travel = 0; }
    // 船尾的浪按航程算，陸地的痕跡跟動畫、腳步聲用同一腳。
    if (distance > .05 && (sea ? (this.travel += distance) >= 10 : feet.landed)) {
      if (sea) this.travel %= 10;
      const u = dx/distance, v = dy/distance, a = Math.atan2(v, u);
      const base = surface(this.area, x, y, ground);
      if (base === 'sea') {
        // 船側的小浪沿切線擴散。轉彎後舊浪留在原處。
        const beam = 12 + 20 * Math.abs(v);
        for (const side of [-1, 1]) {
          this.put('wake', x - u*27 - side*v*beam, y - 4 - v*27 + side*u*beam,
            -side*v*19, side*u*19, a, 27, .88, 860, side === -1);
        }
      } else {
        this.step++;
        const side = feet.landed;
        const fx = x - u*feet.overrun - side*v*3, fy = y - v*feet.overrun + side*u*3;
        // 鎮裡地上的鞋印是任務線索，自己的鞋只帶起粉塵。
        if (base === 'snow') {
          if (!('rows' in this.area)) this.put('print', fx, fy, 0, 0, a + side*.12, 14, .82, 3000);
          this.put('snow', fx, fy, -u*20 + side*9, -v*21, a, 29, 1, 600);
        } else if (base === 'earth' || base === 'sand') {
          if (!('rows' in this.area)) this.put('step', fx, fy, 0, 0, a + side*.12, 13, base === 'earth' ? .36 : .58, 1850);
          if (base === 'earth') {
            this.put('dust', fx, fy, -u*14, -v*12-6, 0, 34, .65, 520);
            this.put('dust', fx, fy, -u*10 + side*8, -v*10-13, 1, 21, .6, 400);
          }
        } else if (base !== 'hard') {
          const plume = base === 'meadow';
          this.put(plume ? 'plume' : 'leaf', fx, fy, -u*12 + side*17, -v*16, a, 17, .95, 1000);
          if (!plume) this.put('leaf', fx, fy, -u*22 - side*16, -v*25+8, a+1, 13, .93, 920);
          if (!this.quiet && base !== 'autumn') {
            const hour = sun.step(0, false, true);
            const night = hour >= 18 || hour < 6;
            const away = Math.abs(v) > .5 ? side : -Math.sign(u);
            this.put(night ? 'firefly' : 'butterfly', fx + away*19, fy - 8, away*51, -70, away*.45, night ? 19 : 18, 1, 1690);
            this.quiet = 4200 + (this.step % 4) * 470;
          }
        }
      }
    }
    if (!this.alive) return;
    for (const m of this.marks) {
      if (!m.image.visible) continue;
      m.age += dt;
      if (m.age >= m.life) { m.image.setVisible(false); this.alive--; continue; }
      const t = m.age/m.life, leaf = m.kind === 'leaf' || m.kind === 'plume';
      const butterfly = m.kind === 'butterfly', fly = butterfly || m.kind === 'firefly';
      const width = m.width * (m.kind === 'dust' || m.kind === 'snow' ? .45 + t : 1);
      const hop = 4*t*(1-t) * (leaf ? 17 : m.kind === 'snow' ? 9 : 0);
      const drift = fly ? Math.sin(t * 15) : 0;
      const alpha = m.kind === 'firefly' ? .68 + .32 * Math.sin(t * 21) : 1;
      m.image.setPosition(m.x + m.dx*t + drift*8, m.y + m.dy*t - hop + drift*4)
        .setRotation(m.angle + (leaf ? t*5 : drift*.45))
        .setDisplaySize(width * (butterfly ? .26 + .74*Math.abs(Math.cos(t*26)) : 1), width * (leaf ? .25 + .75*Math.abs(Math.cos(t*6)) : 1))
        .setAlpha(m.opacity * (1 - t*t) * alpha);
    }
  }
}
