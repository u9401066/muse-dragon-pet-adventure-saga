/** 大地圖：在手繪古地圖上走動。圖塊隨鏡頭載入，離開就釋放 */
import Phaser from 'phaser';
import type { Kingdom, Terrain } from '../../content/schema.ts';
import { latLon, terrainAt, travel } from '../../engine/map.ts';
import { loadImage } from './figures.ts';
import { boots, emit, hold, stick, type PlaceMark } from './link.ts';
import { KINGDOM_TILES } from './tiles.ts';
import { Blank, Party } from './walker.ts';

const TILE_W = 1200, TILE_H = 1680, SPEED = 118;
const NAMES: Record<string, string> = { '=': '王國大道', b: '航線', '.': '原野', t: '森林' };

export interface KingdomInit { kingdom: Kingdom; terrain: Terrain; at: [number, number]; walked: [number, number][]; places: PlaceMark[]; big: number; dpr: number; still: boolean }

export class KingdomScene extends Phaser.Scene {
  private d!: KingdomInit;
  private party!: Party;
  private boat!: Phaser.GameObjects.Image;
  private blank!: Blank;
  private tiles = new Map<string, Phaser.GameObjects.Image | null>();
  private near: PlaceMark | null = null;
  private tick = 0;
  constructor() { super('kingdom'); }

  create(data: KingdomInit): void {
    this.d = data; this.tiles.clear(); this.near = null;
    const { kingdom: k, dpr } = data, s = k.geo.pxPerUnit;
    this.cameras.main.setBackgroundColor('#e3cf9f').setZoom(dpr).setBounds(0, 0, k.size[0] * s, k.size[1] * s);
    this.party = new Party(this, data.at[0] * s, data.at[1] * s, 62, data.still, data.big);
    this.boat = this.add.image(0, 0, 'boat').setOrigin(0.5, 0.85).setScale(0.26).setVisible(false);
    this.blank = new Blank(this, 'kingdom-blank', k.size[0] * s, k.size[1] * s, 20, 0.62);
    for (const [x, y] of data.walked) this.blank.wipe(x * s, y * s, 300, true);
    this.cameras.main.startFollow(this.party, true, 0.14, 0.14);
    this.cameras.main.centerOn(this.party.x, this.party.y);
    this.stream();
    this.events.once('shutdown', () => { for (const key of [...this.tiles.keys()]) this.drop(key); });
  }

  private drop(key: string): void {
    this.tiles.get(key)?.destroy();
    this.tiles.delete(key);
    if (this.textures.exists(key)) this.textures.remove(key);
  }
  private stream(): void {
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
          this.tiles.set(key, this.add.image(c * TILE_W, r * TILE_H, key).setOrigin(0).setDepth(-10));
        }, () => this.tiles.delete(key));
      }
    for (const key of [...this.tiles.keys()]) if (!want.has(key)) this.drop(key);
  }

  override update(_: number, delta: number): void {
    const dt = Math.min(delta, 50), { kingdom: k, terrain, places } = this.d, s = k.geo.pxPerUnit;
    const v = hold.on ? 0 : (SPEED * (1 + boots.pace) * dt) / 1000 / s;
    const p = travel(terrain, this.party.x / s, this.party.y / s, stick.x * v, stick.y * v);
    this.party.moveTo(p.x * s, p.y * s, dt);
    const ground = terrainAt(terrain, p.x, p.y), sea = ground === 'b';
    this.boat.setVisible(sea).setPosition(this.party.x, this.party.y + 12).setDepth(this.party.y - 1);
    this.party.dragon.setAlpha(sea ? 0 : 1);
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
