/** 大地圖：在手繪古地圖上走動。圖塊隨鏡頭載入，離開就釋放 */
import { Trail } from '../../../assets/map/atlas/Trail.ts';
import { Landmarks } from '../../../assets/maps/depth/Landmarks.ts';
import { Outdoors } from '../../../assets/map/daylight/outdoors.ts';
import Phaser from 'phaser';
import type { Kingdom, Terrain } from '../../content/schema.ts';
import { latLon, paceAt, terrainAt, travel } from '../../engine/map.ts';
import { loadImage } from './figures.ts';
import { boots, emit, hold, stick, type PlaceMark } from './link.ts';
import { KINGDOM_TILES } from './tiles.ts';
import { Blank, CYCLE, Pace, Party } from './walker.ts';

/** 行走圖以每單位 4 像素繪製，畫面上縮成 VIEW 像素，城堡與山才不會大得不成比例 */
const DRAWN = 4, VIEW = 2.2, TILE_W = 1200 * (VIEW / DRAWN), TILE_H = 1680 * (VIEW / DRAWN), SPEED = 74;
const NAMES: Record<string, string> = { '=': '王國大道', b: '航線', '.': '原野', t: '森林' };

export interface KingdomInit { kingdom: Kingdom; terrain: Terrain; at: [number, number]; walked: [number, number][]; places: PlaceMark[]; big: number; dpr: number; still: boolean }

export class KingdomScene extends Phaser.Scene {
  private d!: KingdomInit;
  private party!: Party;
  private landmarks!: Landmarks;
  private daylight!: Outdoors;
  private trail: Trail | null = null;
  private pace = new Pace();
  private boat!: Phaser.GameObjects.Image;
  private blank!: Blank;
  private tiles = new Map<string, Phaser.GameObjects.Image | null>();
  private near: PlaceMark | null = null;
  private tick = 0;
  private stuck = 0;
  /** 天上飛的、海裡游的；只是風景，不擋路 */
  private life: { img: Phaser.GameObjects.Image; move: (t: number) => void }[] = [];
  constructor() { super('kingdom'); }

  create(data: KingdomInit): void {
    this.d = data; this.tiles.clear(); this.near = null;
    const { kingdom: k, dpr } = data, s = VIEW;
    this.cameras.main.setBackgroundColor('#e3cf9f').setZoom(dpr).setBounds(0, 0, k.size[0] * s, k.size[1] * s);
    this.party = new Party(this, data.at[0] * s, data.at[1] * s, 62, data.still, data.big);
    this.landmarks = new Landmarks(this, data.places, s, data.still);
    this.trail = data.still ? null : new Trail(this, this.party.x, this.party.y, CYCLE.hero / 2);
    this.boat = this.add.image(0, 0, 'boat').setOrigin(0.5, 0.85).setScale(0.26).setVisible(false);
    this.blank = new Blank(this, 'kingdom-blank', k.size[0] * s, k.size[1] * s, 20, 0.48);
    this.blank.image.setDepth(89990); // 霧也染上天色，地名維持明亮
    for (const p of data.places) this.add.text(p.at[0] * s, (p.at[1] + 13) * s, p.name, { fontFamily: 'Iansui, serif', fontSize: p.name === k.center.name ? '20px' : '16px', color: p.name === k.center.name ? '#8f2d1b' : '#3a2817', stroke: '#f3e6c4', strokeThickness: 5, resolution: dpr }).setOrigin(0.5, 0).setDepth(90000);
    for (const [x, y] of data.walked) this.blank.wipe(x * s, y * s, 300, true, false);
    this.blank.wipe(this.party.x, this.party.y, 300, true);
    this.cameras.main.startFollow(this.party, true, 0.14, 0.14);
    this.cameras.main.centerOn(this.party.x, this.party.y);
    this.daylight = new Outdoors(this, data.still, this.party);
    this.stir();
    this.stream();
    this.events.once('shutdown', () => { this.landmarks.destroy(); for (const key of [...this.tiles.keys()]) this.drop(key); });
  }

  private stir(): void {
    this.life = [];
    const { still } = this.d, s = VIEW, stop = (name: string) => this.d.places.find((p) => p.name === name)?.at;
    const put = (art: string, size: number, move: (img: Phaser.GameObjects.Image, t: number) => void, depth = 90000) => {
      if (!this.textures.exists(`life-${art}`)) return;
      const img = this.add.image(0, 0, `life-${art}`).setDepth(depth); img.setScale(size / img.width);
      const go = (t: number) => move(img, t); go(0); this.life.push({ img, move: go });
    };
    /** 繞著一點飛橢圓，翅膀上下拍 */
    const bird = (kind: string, [x, y]: readonly [number, number], rx: number, ry: number, size: number, phase: number) => put(`${kind}-1`, size, (img, t) => {
      const a = t / 5200 + phase, wing = Math.floor(t / 260 + phase * 3) % 4 === 0 ? 2 : 1;
      if (this.textures.exists(`life-${kind}-${wing}`)) img.setTexture(`life-${kind}-${wing}`);
      img.setPosition((x + Math.cos(a) * rx) * s, (y + Math.sin(a) * ry) * s + Math.sin(t / 700 + phase) * 4).setFlipX(Math.sin(a) > 0);
    });
    bird('gull', [600, 1210], 120, 34, 34, 0); bird('gull', [520, 1330], 90, 46, 30, 2.1); bird('gull', [760, 1390], 80, 30, 28, 4);
    bird('crow', [905, 1130], 70, 40, 30, 1); bird('crow', [860, 1210], 54, 26, 26, 3.4);
    const farm = stop('雲上牧場'), mill = stop('石磨鎮'), inn = stop('岔路旅店');
    if (farm) put('flock', 66, (img, t) => { img.setPosition((farm[0] + 46 + Math.sin(t / 9000) * 10) * s, (farm[1] + 16) * s); }, 5);
    for (const [i, at] of [mill, inn].entries()) if (at) put('smoke', 26, (img, t) => { const u = ((t / 4200 + i * 0.4) % 1); img.setPosition((at[0] + 12) * s + Math.sin(u * 5) * 4, (at[1] - 46) * s - u * 34).setAlpha(still ? 0.5 : Math.sin(u * Math.PI) * 0.65); });
    // 鯨尾每 14 秒露出水面一次
    put('whale', 70, (img, t) => { const u = still ? 0.15 : (t / 14000) % 1, up = u < 0.3 ? Math.sin((u / 0.3) * Math.PI) : 0; img.setPosition(300 * s, 1500 * s + (1 - up) * 16).setAlpha(up); }, 5);
  }

  private drop(key: string): void {
    this.tiles.get(key)?.destroy();
    this.tiles.delete(key);
    if (this.textures.exists(key)) this.textures.remove(key);
  }
  private stream(): void {
    this.landmarks.stream(this.party.x, this.party.y);
    const cam = this.cameras.main, w = cam.width / cam.zoom, h = cam.height / cam.zoom, pad = 260;
    const [l, t] = [this.party.x - w / 2 - pad, this.party.y - h / 2 - pad];
    const want = new Set<string>();
    for (let r = Math.max(0, Math.floor(t / TILE_H)); r <= Math.min(3, Math.floor((t + h + pad * 2) / TILE_H)); r++)
      for (let c = Math.max(0, Math.floor(l / TILE_W)); c <= Math.min(3, Math.floor((l + w + pad * 2) / TILE_W)); c++) {
        const key = `tile-${r}${c}`;
        want.add(key);
        if (this.tiles.has(key)) continue;
        this.tiles.set(key, null);
        loadImage(KINGDOM_TILES[r]![c]!).then((img) => {
          if (!this.scene.isActive() || !this.tiles.has(key) || this.tiles.get(key)) return;
          if (!this.textures.exists(key)) this.textures.addImage(key, img);
          this.tiles.set(key, this.add.image(c * TILE_W, r * TILE_H, key).setOrigin(0).setScale(VIEW / DRAWN).setDepth(-10));
        }, () => this.tiles.delete(key));
      }
    for (const key of [...this.tiles.keys()]) if (!want.has(key)) this.drop(key);
  }

  /** 一直往走不過去的地方推，就說明被什麼擋住 */
  private feel(dt: number, v: number, p: { x: number; y: number }): void {
    const push = Math.hypot(stick.x, stick.y), went = Math.hypot(p.x - this.party.x / VIEW, p.y - this.party.y / VIEW);
    if (push < 0.5 || hold.on || went > v * push * 0.25) { this.stuck = 0; return; }
    const before = this.stuck; this.stuck += dt;
    if (before >= 350 || this.stuck < 350) return;
    // 往前一小步一小步找，回報真正擋住去路的地形；窄窄的河也不會漏掉
    for (let i = 1; i <= 8; i++) {
      const x = p.x + (stick.x / push) * i * 2, y = p.y + (stick.y / push) * i * 2;
      if (!paceAt(this.d.terrain, x, y)) return emit('blocked', terrainAt(this.d.terrain, x, y));
    }
  }
  override update(time: number, delta: number): void {
    if (!this.d.still) for (const l of this.life) l.move(time);
    const dt = Math.min(delta, 50), { kingdom: k, terrain, places } = this.d, s = VIEW;
    const v = hold.on ? 0 : (SPEED * (1 + boots.pace) * dt) / 1000 / s;
    if (hold.on) this.pace.stop();
    const go = this.d.still ? stick : this.pace.toward(stick.x, stick.y, dt), p = travel(terrain, this.party.x / s, this.party.y / s, go.x * v, go.y * v);
    this.feel(dt, v, p);
    this.party.moveTo(p.x * s, p.y * s, dt);
    this.landmarks.update(this.party, dt);
    this.daylight.update(delta, this.party, hold.on);
    const ground = terrainAt(terrain, p.x, p.y), sea = ground === 'b';
    this.trail?.update(this.party.x, this.party.y, ground, dt);
    // 在航線讀檔時，搖桿還沒動也要換上正式圖。停下時保留原方向。
    if (sea && (this.boat.texture.key === 'boat' || Math.hypot(stick.x, stick.y) > 0.1)) {
      const side = Math.abs(stick.x) >= Math.abs(stick.y), art = `life-boat-${side ? 'side' : stick.y > 0 ? 'front' : 'back'}`;
      if (this.textures.exists(art)) { this.boat.setTexture(art).setFlipX(side && stick.x < 0); this.boat.setScale(70 / this.boat.width); }
    }
    const roll = sea && !this.d.still ? Math.sin(time * .0022) : 0;
    this.boat.setVisible(sea).setPosition(this.party.x, this.party.y + 12 + roll).setRotation(roll * .016).setDepth(this.party.y - 1);
    this.party.dragon.setAlpha(sea ? 0 : 1); this.party.guide.setAlpha(sea ? 0 : 1);
    this.blank.wipe(this.party.x, this.party.y, 300 * (1 + boots.sight));
    if ((this.tick += dt) < 140) return;
    this.tick = 0;
    this.stream();
    const found = places.map((q) => ({ q, d: Math.hypot(q.at[0] - p.x, q.at[1] - p.y) })).filter((e) => e.d < 34).sort((a, b) => a.d - b.d)[0]?.q ?? null;
    if (found !== this.near) emit('place', (this.near = found));
    emit('travel', { ...latLon(k, [p.x, p.y]), terrain: NAMES[ground] ?? '岸邊', at: [p.x, p.y] });
    emit('fps', this.game.loop.actualFps);
  }
}
