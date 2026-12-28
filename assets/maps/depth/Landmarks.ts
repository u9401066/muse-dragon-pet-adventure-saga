/** 地標只參與繪製。半徑、場景入口和可走的格子仍由引擎決定。 */
import type Phaser from 'phaser';
import type { PlaceMark } from '../../../src/ui/world/link.ts';
import { loadImage } from '../../../src/ui/world/figures.ts';
import { footShade, type Party } from '../../../src/ui/world/walker.ts';
import layout from './layout.ts';
import { KingdomCurrent } from './current.ts';
import { textures } from './textures.ts';
import { placeTitle, type Label, streamCenter } from './fit.ts';

type Image = Phaser.GameObjects.Image;
type Point = { key: string; x: number; y: number; width: number; foreground: boolean };
type View = { art: Image; shade: Image; foreground: boolean };

export class Landmarks {
  private sites: Point[] = [];
  private active = new Map<Point, View>();
  private loading = new Map<string, Promise<void>>();
  private wanted = new Set<Point>();
  private labels?: Label[];
  private rim?: Image;
  private current?: KingdomCurrent;
  private released = false;
  private retry = new Map<string, number>();

  constructor(private scene: Phaser.Scene, private places: PlaceMark[], scale: number, private still: boolean) {
    if (!still) this.current = new KingdomCurrent(scene, scale);
    const add = (key: string, x: number, y: number, width: number, foreground: boolean) => {
      if (textures[key]) this.sites.push({key, x: x * scale, y: y * scale, width: width * scale, foreground});
    };
    for (const { name, at } of places) {
      const entry = layout.places[name as keyof typeof layout.places];
      if (entry && typeof entry[0] === "string" && typeof entry[1] === "number") add(entry[0], at[0], at[1], entry[1], false);
    }
    for (const [key, x, y, w] of layout.roads as [string, number, number, number][]) add(key, x, y, w, true);
    // 道路旁的近景。視差只用在草木，地點與入口永遠維持同一座標。
    for (const [key, x, y, w] of [
      ['cypress',475,855,47], ['fir',655,705,31], ['basalt',515,725,30], ['cypress',638,965,41],
      ['fir',635,645,32], ['cypress',385,825,40], ['basalt',775,765,26], ['fir',914,656,32],
      ['cypress',525,1045,37], ['fir',694,520,42], ['basalt',347,940,36],
    ] as const) add(key,x,y,w,true);
  }

  /** 同一張圖只在鏡頭附近解碼一次。場景重啟後，舊請求不能重新掛圖。 */
  private async show(p: Point): Promise<void> {
    const { scene } = this, id = 'relief-' + p.key;
    if (!scene.textures.exists(id)) {
      let wait = this.loading.get(id);
      if (!wait) {
        if ((this.retry.get(id) ?? 0) > scene.time.now) return;
        wait = loadImage(textures[p.key]!).then(image => {
          if (!this.released && !scene.textures.exists(id)) scene.textures.addImage(id, image);
        }).catch(() => {
          if (!this.released) this.retry.set(id, scene.time.now + 5000);
        }).finally(() => { this.loading.delete(id); });
        this.loading.set(id, wait);
      }
      await wait;
    }
    if (this.released || !this.wanted.has(p) || this.active.has(p) || !scene.textures.exists(id)) return;
    const shade = footShade(scene, p.width * 1.12).setDepth(-4);
    const art = scene.add.image(p.x,p.y,id).setOrigin(.5,.97).setDepth(p.y - 1);
    art.setScale(p.width / art.width);
    shade.setPosition(p.x + p.width * .06, p.y - art.displayHeight * .05);
    this.active.set(p,{art,shade,foreground:p.foreground});
  }

  /** 邊界內實際看得到的圖塊與立牌要用同一個中心。 */
  center(x: number, y: number, width: number, height: number) {
    const cam = this.scene.cameras.main;
    return streamCenter(x, y, cam.width / cam.zoom, cam.height / cam.zoom, width, height);
  }

  /** 小船和乘客是一組，船沿在鞋尖前面。正面、背面與側面各自排除透明邊。 */
  board(party: Party, boat: Image): void {
    const key = boat.texture.key;
    if (!boat.visible || !key.startsWith('life-boat-')) {
      this.rim?.setVisible(false);
      return;
    }
    const side = key === 'life-boat-side';
    boat.setOrigin(.5, side ? .72 : .85).setDepth(party.y - .25);
    const rim = this.rim ??= this.scene.add.image(boat.x, boat.y, key);
    if (rim.texture.key !== key) rim.setTexture(key);
    const lip = Math.round(boat.height * (side ? .49 : key === 'life-boat-front' ? .65 : .73));
    rim.setVisible(true).setPosition(boat.x, boat.y).setFlipX(boat.flipX).setRotation(boat.rotation)
      .setScale(boat.scaleX).setOrigin(.5, boat.originY).setDepth(party.y + .25)
      .setCrop(0, lip, boat.width, boat.height - lip);
  }

  stream(x: number, y: number): void {
    const cam = this.scene.cameras.main;
    const w = cam.width / (2 * cam.zoom) + 190, h = cam.height / (2 * cam.zoom) + 190;
    this.wanted.clear();
    for (const p of this.sites) {
      if (Math.abs(p.x - x) > w + p.width / 2 || p.y < y - h || p.y > y + h + p.width * 1.6) continue;
      this.wanted.add(p);
      if (!this.active.has(p)) void this.show(p);
    }
    for (const [p, v] of this.active) {
      if (this.wanted.has(p)) continue;
      v.art.destroy(); v.shade.destroy(); this.active.delete(p);
    }
  }

  update(party: Party, dt: number): void {
    this.current?.update(dt);
    // 地名在開圖時一次建立。只收主線提供的城鎮名，不碰其他介面。
    this.labels ??= this.scene.children.list.filter((c): c is Phaser.GameObjects.Text =>
      c.type === 'Text' && (c as Phaser.GameObjects.Text).depth === 90000 &&
      this.places.some(p => p.name === (c as Phaser.GameObjects.Text).text))
      .map(text => ({ text, y: text.y }));
    for (const label of this.labels) placeTitle(label, party, this.rim?.visible ?? false);
    const cam = this.scene.cameras.main, blend = this.still ? 1 : 1 - Math.exp(-dt / 68);
    for (const [p, {art, shade, foreground}] of this.active) {
      const near = foreground && !this.still && (p.key === "fir" || p.key === "cypress" || p.key === "basalt");
      const dx = near ? clampOffset((p.x - cam.midPoint.x) * .024, 6) : 0;
      const dy = near ? clampOffset((p.y - cam.midPoint.y) * .012, 3) : 0;
      art.setPosition(p.x+dx, p.y+dy);
      if (near && p.key !== "basalt") art.setRotation(.016 * Math.sin(this.scene.time.now * .0017 + p.x / 120));
      shade.setPosition(art.x + p.width * .06, art.y - art.displayHeight * .05);
      const covers = (actor: Image) => actor.visible && actor.alpha > .1 && actor.depth < art.depth &&
        actor.y > art.y - art.displayHeight * .92 && Math.abs(art.x - actor.x) < p.width * .44 + 5;
      const alpha = covers(party.hero) || covers(party.dragon) || covers(party.guide) ? .34 : 1;
      art.setAlpha(art.alpha + (alpha - art.alpha) * blend);
      shade.setAlpha(art.alpha * .86);
    }
  }

  destroy(): void {
    this.released = true;
    this.rim?.destroy();
    this.labels = [];
    for (const {art, shade} of this.active.values()) { art.destroy(); shade.destroy(); }
    this.active.clear(); this.wanted.clear();
    for (const key of Object.keys(textures)) {
      const id = 'relief-' + key;
      if (this.scene.textures.exists(id)) this.scene.textures.remove(id);
    }
  }
}
const clampOffset = (value: number, range: number) => Math.max(-range, Math.min(range, value));
