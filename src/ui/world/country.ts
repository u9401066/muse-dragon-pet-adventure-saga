/** 鏡頭附近的王國：地面一塊塊畫好再掛上，樹石、房屋與故事地標依前後排序，走遠就收掉 */
import type Phaser from 'phaser';
import { objectScale, stops as TOWNS } from '../../../assets/maps/expedition/scale.ts';
import { textures as RELIEF } from '../../../assets/maps/depth/textures.ts';
import { sample, SCALE, type Realm } from '../../engine/realm.ts';
import { STATION } from '../art-list.ts';
import { landmarkOf, roadFile } from '../road/art.ts';
import { loadImage } from './figures.ts';
import { Ground, TILE, type Art } from './land.ts';
import { LAND_ART } from './land-art.ts';
import { footShade } from './walker.ts';

type Image = Phaser.GameObjects.Image;
const S = SCALE;
/** 路邊故事的牌子 */
export interface Tale { region: number; fork: number; title: string; done: boolean }
interface Fixture { key: string; url: string; x: number; y: number; /** 指定寬度；沒有時照門的高度換算 */ width?: number; /** 以每公尺 64 像素交件，縮一半 */ half?: boolean; label?: () => string; main?: boolean }
interface Tile { img: Image; growth: Image[] }

let held: Art | null = null;
/** 地面、樹石與橋：第一次走進王國時載入，之後一直留著 */
export async function landArt(): Promise<Art> {
  if (held) return held;
  const art: Art = {};
  await Promise.all(LAND_ART.map(async (k) => { const img = await loadImage(roadFile(k)).catch(() => null); if (img) art[k] = img; }));
  if (!art['ground-grass'] || !art['ground-dirt']) throw new Error('王國的地面沒有下載完整');
  return (held = art);
}

/** 沒有街景可用的地方，直接用全圖上的那座建築 */
const LANDMARKS: Readonly<Record<string, readonly [key: string, width: number]>> = { 長明城: ['castle', 620], 學徒庭: ['practice', 380], 玻璃匠村: ['glass-lake', 372], 騎士校場: ['knights', 380], 燭匠街: ['lantern-street', 352], 晚鐘號: ['evening-bell', 348], 回頭礁: ['turnback-reef', 390], 東橋遺址: ['east-bridge', 372], 雷痕崖: ['thunder-cliff', 430] };

/** 小站的主景還沒畫好時，先借現成的建築 */
const STAND_IN: Readonly<Record<string, string>> = {
  'thousand-steps': 'mill', switchback: 'logs', 'smoking-vale': 'stores', 'swaying-bridge': 'bld-old-beacon', 'seashell-pass': 'binder', 'cloud-sea-hut': 'ivyinn',
  'flower-carts': 'prop-dorn-cart', 'jelly-well': 'prop-well', 'green-bamboo': 'binder', 'oldest-tree': 'camphor', 'covered-walk': 'quayinn',
  'persimmon-racks': 'grain', 'walled-garden': 'bld-stable', 'gold-lily-slope': 'stores', 'marble-gorge': 'crag', 'lights-out-hill': 'dome',
  'banyan-market': 'camphor', 'hundred-ponds': 'bld-stable', 'melon-sandbar': 'prop-haystack', 'ox-sugar-mill': 'grain', 'moon-gullies': 'bld-old-beacon',
  'long-net-beach': 'fisher', 'oyster-racks': 'fisher', 'hanging-pencils': 'stores', 'dark-beach': 'fisher', 'spoonbill-marsh': 'bld-old-beacon', 'turtle-back-isle': 'crag', 'seven-storey-light': 'beacon',
  'free-tea': 'ivyinn', 'lantern-market': 'quayinn',
};

export class Country {
  private ground: Ground;
  private tiles = new Map<string, Tile>();
  private fixtures: Fixture[] = [];
  private built = new Map<Fixture, { parts: Phaser.GameObjects.GameObject[]; img: Image }>();
  private pending = new Set<Fixture>();
  private gone = false;

  constructor(private scene: Phaser.Scene, private realm: Realm, art: Art, tales: () => readonly Tale[], private still: boolean) {
    this.ground = new Ground(realm, art);
    for (const [k, img] of Object.entries(art)) if (!scene.textures.exists(`land-${k}`)) scene.textures.addImage(`land-${k}`, img);
    this.settle();
    for (const s of realm.spots) {
      const key = landmarkOf(s.region, s.fork), tale = () => tales().find((t) => t.region === s.region && t.fork === s.fork);
      this.fixtures.push({ key, url: roadFile(key), x: s.at[0] * S, y: s.at[1] * S - 26, ...(/^r\d-/.test(key) ? { width: 168 } : {}), label: () => { const t = tale(); return t ? `${t.done ? '✓ ' : ''}${t.title}` : ''; } });
    }
    this.pitch();
    scene.events.once('shutdown', () => this.destroy());
  }

  /** 替每座城鎮找地方蓋房子：避開路面，留出門前的廣場 */
  private settle(): void {
    const { realm } = this, street = new Map(realm.k.regions.flatMap((r, i) => r.stops.map((s, j) => [s.name, TOWNS[i]![j]!] as const)));
    for (const s of realm.stops) {
      const [x, y] = [s.at[0] * S, s.at[1] * S], taken: [number, number, number][] = [], big = LANDMARKS[s.name], town = street.get(s.name), sea = !realm.isLand(s.at[0], s.at[1]);
      const roomy = (px: number, py: number, half: number) => Math.min(...[-half, 0, half].map((d) => realm.verge((px + d) / S, py / S, 5))) - (taken.some(([a, b, h]) => Math.abs(a - px) < h + half && Math.abs(b - py) < 52) ? 9 : 0);
      const spot = (list: readonly (readonly [number, number])[], half: number): [number, number] => { const best = list.map(([dx, dy], i) => ({ dx, dy, v: Math.min(1.1, roomy(x + dx, y + dy, half)) - i * 0.05 })).sort((a, b) => b.v - a.v)[0]!; taken.push([x + best.dx, y + best.dy, half]); return [x + best.dx, y + best.dy]; };
      const width = big?.[1] ?? 250, off = width / 2 + 58, [mx, my] = sea ? [x, y - 60] : spot([[0, -78], [-off, -12], [off, -12], [-off, -96], [off, -96], [0, -150]], width * 0.36);
      this.fixtures.push(big ? { key: `relief-${big[0]}`, url: RELIEF[big[0]]!, x: mx, y: my, width, label: () => s.name, main: true } : { key: town![0], url: roadFile(town![0]), x: mx, y: my, label: () => s.name, main: true });
      if (sea || !town) continue;
      for (const [i, key] of town.slice(1).entries()) {
        const back = i === 2, [px, py] = spot(back ? [[mx - x - 120, my - y - 66], [mx - x + 120, my - y - 66], [-240, -120], [240, -120]] : [[i ? 178 : -178, -34], [i ? 190 : -190, 66], [i ? -150 : 150, 78], [i ? 250 : -250, -70], [0, 110]], 34);
        this.fixtures.push({ key, url: roadFile(key), x: px, y: py });
      }
    }
  }

  /** 小站：主景蓋在路旁比較空的一側；海上的蓋在自己的小島上 */
  private pitch(): void {
    for (const s of this.realm.stations) {
      const key = STATION[s.id] ? `st-${s.id}` : STAND_IN[s.id] ?? 'stores', url = STATION[s.id] ?? roadFile(key), [x, y] = [s.at[0] * S, s.at[1] * S];
      const [px, py] = s.isle ? [s.isle[0] * S, s.isle[1] * S + 60] : ([[0, -78], [-120, -112], [120, -112], [0, -150], [-176, -40], [176, -40], [-176, 24], [176, 24], [0, 214]] as const).map(([dx, dy], i) => ({ p: [x + dx, y + dy] as const, v: Math.min(1, ...[-90, 0, 90].map((d) => this.realm.verge((x + dx + d) / S, (y + dy) / S, 5))) - i * 0.035 - (this.realm.dryLand((x + dx) / S, (y + dy) / S, 0.8) ? 0 : 5) })).reduce((a, b) => (b.v > a.v ? b : a)).p;
      this.fixtures.push({ key, url, x: px, y: py, ...(STATION[s.id] ? { half: true } : {}), label: () => s.name, main: true });
    }
  }
  private want(x: number, y: number, w: number, h: number, pad: number): string[] {
    const out: [string, number][] = [];
    for (let j = Math.floor((y - h / 2 - pad) / TILE); j <= Math.floor((y + h / 2 + pad) / TILE); j++) for (let i = Math.floor((x - w / 2 - pad) / TILE); i <= Math.floor((x + w / 2 + pad) / TILE); i++) out.push([`${i}/${j}`, Math.hypot((i + 0.5) * TILE - x, (j + 0.5) * TILE - y)]);
    return out.sort((a, b) => a[1] - b[1]).map(([k]) => k);
  }
  private lay(key: string): void {
    const [i, j] = key.split('/').map(Number) as [number, number], id = `soil-${key}`, { scene } = this;
    if (!scene.textures.exists(id)) scene.textures.addCanvas(id, this.ground.tile(i, j));
    const img = scene.add.image(i * TILE + TILE / 2, j * TILE + TILE / 2, id).setDepth(-10);
    const growth = this.ground.scatter(i, j).map((g) => {
      const tree = scene.add.image(g.x, g.y, `land-${g.key}`).setOrigin(0.5, 0.97).setDepth(g.y).setFlipX(g.flip).setDisplaySize(g.w, g.h);
      tree.setData('sway', /camphor|cypress|fern|rain|taiwania|fir/.test(g.key) ? sample(Math.round(g.x), Math.round(g.y), 3) * 6 : null);
      return tree;
    });
    // 樹根的影子貼在地上
    for (const t of [...growth]) growth.push(footShade(scene, t.displayWidth * 0.8).setPosition(t.x, t.y - 2).setDepth(-5).setAlpha(0.8));
    this.tiles.set(key, { img, growth });
  }
  private drop(key: string): void {
    const t = this.tiles.get(key); if (!t) return;
    t.img.destroy(); t.growth.forEach((g) => g.destroy()); this.tiles.delete(key);
    if (this.scene.textures.exists(`soil-${key}`)) this.scene.textures.remove(`soil-${key}`);
  }
  /** 鏡頭看得到的先畫；外圈一次只補一塊，走路才不會頓 */
  stream(x: number, y: number, w: number, h: number): void {
    for (const k of this.want(x, y, w, h, 24)) if (!this.tiles.has(k)) this.lay(k);
    const soon = this.want(x, y, w, h, 330).find((k) => !this.tiles.has(k)), keep = new Set(this.want(x, y, w, h, 800));
    if (soon) this.lay(soon);
    for (const k of [...this.tiles.keys()]) if (!keep.has(k)) this.drop(k);
    for (const f of this.fixtures) {
      const close = Math.abs(f.x - x) < w / 2 + 700 && Math.abs(f.y - y) < h / 2 + 800;
      if (close && !this.built.has(f) && !this.pending.has(f)) void this.raise(f);
      else if (!close && this.built.has(f)) { this.built.get(f)!.parts.forEach((p) => p.destroy()); this.built.delete(f); }
    }
  }
  relabel(): void { for (const [f, { parts }] of this.built) if (f.label && !f.main) { parts.forEach((p) => p.destroy()); this.built.delete(f); } }
  private async raise(f: Fixture): Promise<void> {
    const { scene } = this, id = f.key.startsWith('relief-') ? f.key : `land-${f.key}`;
    this.pending.add(f);
    try {
      if (!scene.textures.exists(id)) { const img = await loadImage(f.url); if (!this.gone && !scene.textures.exists(id)) scene.textures.addImage(id, img); }
      if (this.gone) return;
      const img = scene.add.image(f.x, f.y, id).setOrigin(0.5, 0.97).setDepth(f.y), scale = f.half ? 0.5 : f.width ? f.width / img.width : objectScale(f.key, img.height), parts: Phaser.GameObjects.GameObject[] = [img];
      img.setScale(scale); parts.push(footShade(scene, img.displayWidth * 0.94).setPosition(f.x, f.y - 4).setDepth(-5));
      const text = f.label?.();
      if (text) parts.push(scene.add.text(f.x, f.y + (f.main ? 8 : 4), text, { fontFamily: 'Iansui, serif', fontSize: f.main ? '21px' : '15px', color: f.main ? '#3a2817' : '#5b3a1c', stroke: '#f6ebcd', strokeThickness: f.main ? 6 : 4, resolution: scene.cameras.main.zoom }).setOrigin(0.5, 0).setDepth(90000));
      this.built.set(f, { parts, img });
    } catch (e) { console.warn('地標稍後再畫', f.key, e); } finally { setTimeout(() => this.pending.delete(f), this.built.has(f) ? 0 : 5000); }
  }
  /** 樹梢隨風輕擺；擋在隊伍前面的樹和屋簷變淡 */
  update(time: number, dt: number, x: number, y: number): void {
    // 地標露出一角時，名字貼著畫面邊緣，不會被切掉
    const view = this.scene.cameras.main.worldView;
    for (const [f, { parts }] of this.built) for (const t of parts) if (f.main && t.type === 'Text') { const name = t as Phaser.GameObjects.Text, half = name.displayWidth / 2 + 10; if (Math.abs(f.x - x) < view.width) name.x = Math.max(view.x + half, Math.min(view.right - half, f.x)); }
    const veil = (o: Image) => {
      const hides = o.depth > y && o.y - o.displayHeight * 0.92 < y - 6 && Math.abs(o.x - x) < o.displayWidth * 0.42 + 14, to = hides ? 0.38 : 1;
      if (o.alpha !== to) o.setAlpha(Math.abs(o.alpha - to) < 0.03 ? to : o.alpha + (to - o.alpha) * Math.min(1, dt / 120));
    };
    for (const t of this.tiles.values()) for (const g of t.growth) {
      if (g.depth < 0) continue;
      veil(g); const sway = g.getData('sway') as number | null;
      if (!this.still && sway !== null) g.setRotation(Math.sin(time / 1300 + sway) * 0.011);
    }
    for (const { img } of this.built.values()) veil(img);
  }
  destroy(): void { this.gone = true; for (const k of [...this.tiles.keys()]) this.drop(k); this.built.clear(); }
}
