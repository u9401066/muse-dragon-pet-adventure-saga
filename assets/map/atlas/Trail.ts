/** 王國地表回饋。距離決定落腳，時間決定消散。不動用遇敵亂數，也不參與碰撞。 */
import type Phaser from 'phaser';

const KEY = 'kingdom-trail';
type Kind = 'step' | 'dust' | 'leaf' | 'wake';

/** 小圖只畫一次，重進場景繼續共用。鞋印與水紋都朝右。 */
function brushes(textures: Phaser.Textures.TextureManager): void {
  if (textures.exists(KEY)) return;
  const canvas = document.createElement('canvas');
  canvas.width = 384; canvas.height = 96;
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
  const atlas = textures.addCanvas(KEY, canvas)!;
  ['step','dust','leaf','wake'].forEach((key, i) => atlas.add(key, 0, i*96, 0, 96, 96));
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
  private marks: Mark[] = [];
  private next = 0;
  private travel = 0;
  private step = 0;
  private atSea = false;

  constructor(scene: Phaser.Scene, private x: number, private y: number, private stride: number) {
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
    m.kind = kind; m.age = 0; m.life = life; m.x = x; m.y = y;
    m.dx = dx; m.dy = dy; m.angle = angle; m.width = width; m.opacity = opacity;
    m.image.setFrame(kind).setFlipY(flip).setVisible(true);
  }

  update(x: number, y: number, ground: string, dt: number): void {
    const dx = x - this.x, dy = y - this.y, distance = Math.hypot(dx, dy);
    this.x = x; this.y = y;
    const sea = ground === 'b';
    if (sea !== this.atSea) { this.atSea = sea; this.travel = 0; }
    const gap = sea ? 10 : this.stride;
    if (distance > .05 && (this.travel += distance) >= gap) {
      this.travel %= gap;
      const u = dx/distance, v = dy/distance, a = Math.atan2(v, u);
      if (sea) {
        // 船側的小浪沿切線擴散。轉彎後舊浪留在原處。
        const beam = 9 + 13 * Math.abs(v);
        for (const side of [-1, 1]) {
          this.put('wake', x - u*12 - side*v*beam, y + 9 - v*12 + side*u*beam,
            -side*v*19, side*u*19, a, 27, .88, 860, side === -1);
        }
      } else {
        const side = this.step++ % 2 ? -1 : 1;
        const fx = x - side*v*3, fy = y + side*u*3;
        this.put('step', fx, fy, 0, 0, a + side*.12, 12, ground === '=' ? .52 : .36, 1750);
        if (ground === '=') {
          this.put('dust', fx, fy, -u*14, -v*12-6, 0, 36, .7, 520);
          this.put('dust', fx, fy, -u*10 + side*8, -v*10-13, 1, 21, .66, 400);
        } else if (ground === 't' || this.step % 3 === 1) {
          this.put('leaf', fx, fy, -u*12 + side*15, -v*16, a, 16, .98, 1000);
          if (ground === 't') this.put('leaf', fx, fy, -u*22 - side*16, -v*25+8, a+1, 13, .95, 920);
        }
      }
    }
    for (const m of this.marks) {
      if (!m.image.visible) continue;
      m.age += dt;
      if (m.age >= m.life) { m.image.setVisible(false); continue; }
      const t = m.age/m.life, leaf = m.kind === 'leaf', dust = m.kind === 'dust';
      const width = m.width * (dust ? .45 + t : 1);
      const hop = leaf ? 4*t*(1-t) : 0;
      m.image.setPosition(m.x + m.dx*t, m.y + m.dy*t - 17*hop)
        .setRotation(m.angle + (leaf ? t*5 : 0))
        .setDisplaySize(width, width * (leaf ? .25 + .75*Math.abs(Math.cos(t*6)) : 1))
        .setAlpha(m.opacity * (1 - t*t));
    }
  }
}
