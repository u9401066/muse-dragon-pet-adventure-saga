import { prepareParty, party, scenery, type Sprite } from './art.ts';
import { gates, route } from './route.ts';
import { elevation, onMesh, tile, type View } from './mesh.ts';
import type { Images } from './surface.ts';

function blend(n: number) {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
}
export function viewpoint(s: number, w: number, h: number, overhead: boolean, flat: boolean): View {
  const p = route.at(s), home = 1 - blend((s - 85) / 740), end = 1 - blend((route.length - s - 68) / 585);
  const sine = flat ? .62 : overhead ? .84 : .62;
  const cosine = flat ? 0 : Math.sqrt(1 - sine * sine);
  // 城門縮鏡時整個場景共用同一倍率。留出下方控制列，進城前仍看得到隊伍。
  const mid = Math.min(1.58, Math.max(.77, Math.min(w / 356, h / 520))) * (overhead ? .85 : 1);
  const zoom = mid + home * (Math.min(mid, (w - 22) / 620, h / 880) - mid)
    + end * (Math.min(mid, (w - 22) / 475, h / 605) - mid);
  const x = p.x + end * (gates[1].x - route.at(route.length).x) * .68;
  const y = p.y - h * (.026 + home * .131 + end * .077) / (zoom * sine);
  return { x, y, z: onMesh(p.x, p.y), w, h, sine, cosine, zoom };
}

type Instance = Sprite & { z: number; cast: number };
function setFoot(p: Sprite): Instance {
  const z = onMesh(p.x, p.y);
  // 以林冠落影處的坡高修正投影，樹下若為上坡，影子較短。
  const cast = p.height > 100 ? onMesh(p.x + p.height * .56, p.y + p.height * .34) - z : 0;
  return { ...p, z, cast };
}
function shade() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d')!;
  g.scale(2, 1);
  const r = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  r.addColorStop(0, '#160e08bc'); r.addColorStop(.45, '#24180277'); r.addColorStop(1, '#30230d00');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return c;
}

/** 角色和景物保留原畫，不隨地面投影壓扁。只有腳點套用高度與鏡頭。 */
export class Stage {
  private shadow = shade();
  private masks = new Map<string, HTMLCanvasElement>();
  private cache = new Map<string, Instance[]>();
  private visible: Instance[] = [];
  private last = '';
  constructor(private g: CanvasRenderingContext2D, private images: Images) {
    prepareParty(images);
    // 低解析樹冠剪影只做一次，不重複讀取畫素或模糊全螢幕。
    for (const key of ['camphor', 'rainTree', 'cypress', 'fernTree', 'castle', 'millstone']) {
      const mask = document.createElement('canvas');
      mask.width = 96; mask.height = 96;
      const brush = mask.getContext('2d')!;
      brush.drawImage(images[key]!, 0, 0, 96, 96);
      brush.globalCompositeOperation = 'source-in';
      brush.fillStyle = '#181908';
      brush.fillRect(0, 0, 96, 96);
      this.masks.set(key, mask);
    }
  }

  private collect(v: View) {
    const hx = v.w / (2 * v.zoom) + 570, hy = v.h / (2 * v.zoom);
    const l = Math.floor((v.x - hx) / tile), r = Math.floor((v.x + hx) / tile);
    const t = Math.floor((v.y - (hy + 475) / v.sine) / tile);
    const b = Math.floor((v.y + (hy + 730) / v.sine) / tile);
    const key = [route.expansion, l, r, t, b].join();
    if (this.last === key) return;
    this.last = key;
    const next = new Map<string, Instance[]>();
    this.visible = [];
    for (let j = t; j <= b; j++) for (let i = l; i <= r; i++) {
      const id = route.expansion + ':' + i + ',' + j;
      const group = this.cache.get(id) ?? scenery(i * tile, j * tile, tile, tile).map(setFoot);
      this.visible.push(...group); next.set(id, group);
    }
    this.cache = next;
    this.visible.sort((a, b) => a.y - b.y);
  }

  draw(v: View, s: number, dir: number, walking: boolean, low: boolean) {
    const g = this.g, z = v.zoom, ratio = g.canvas.width / v.w;
    g.setTransform(ratio, 0, 0, g.canvas.height / v.h, 0, 0);
    g.clearRect(0, 0, v.w, v.h);
    this.collect(v);
    const sprites = party(s, dir, walking).map(setFoot);
    for (const p of this.visible) {
      if (Math.abs(p.x - v.x) > v.w / (2 * z) + p.width / 2 + (low ? 0 : p.height * .56)) continue;
      const sy = elevation(v, p.y, p.z);
      if (sy < -p.height * (low ? .07 : .45) * z - 20 || sy > v.h + p.height * z) continue;
      sprites.push(p);
    }
    // 依地面南北順序繪製。門檻後退，避免把走在草坡的人當成走進屋裡。
    const depth = (p: Instance) => p.y - (p.key === 'castle' ? p.height * .115 : p.key === 'millstone' ? p.height * .08 : 0);
    sprites.sort((a, b) => depth(a) - depth(b));
    for (const p of sprites) if (p.shadow) {
      const x = v.w / 2 + (p.x - v.x) * z, y = elevation(v, p.y, p.z), w = p.shadow * z;
      const base = p.key === 'castle' || p.key === 'millstone';
      const h = base ? w * .16 : w * .51;
      const mask = this.masks.get(p.key);
      if (mask && !low) {
        const height = p.height * z;
        const shadeSlope = Math.max(.065, Math.min(.45, .34 * v.sine - p.cast / p.height * v.cosine));
        g.save();
        g.globalAlpha = base ? .18 : .26;
        g.transform(p.flip ? -1 : 1, 0, -.56, -shadeSlope, x, y);
        g.drawImage(mask, -p.width * z * .5, -height * .97, p.width * z, height);
        g.restore();
      }
      g.drawImage(this.shadow, x - w * .56, y - h * .52, w * 1.15, h);
      if (!base && p.height > 100) {
        g.globalAlpha = .5;
        g.drawImage(this.shadow, x - w * .29, y - h * .38, w * 1.62, h * 1.21);
        g.globalAlpha = 1;
      }
    }
    for (const p of sprites) {
      const img = this.images[p.key]!, w = p.width * z, h = p.height * z;
      const x = v.w / 2 + (p.x - v.x) * z, y = elevation(v, p.y, p.z) - h * (p.foot ?? .97);
      if (p.flip) { g.save(); g.translate(2 * x, 0); g.scale(-1, 1); }
      if (p.uv) {
        const [u, a, du, da] = p.uv;
        g.drawImage(img, u * img.width, a * img.height, du * img.width, da * img.height, x - w / 2, y, w, h);
      } else g.drawImage(img, x - w / 2, y, w, h);
      if (p.flip) g.restore();
    }
    return sprites.length;
  }
}
