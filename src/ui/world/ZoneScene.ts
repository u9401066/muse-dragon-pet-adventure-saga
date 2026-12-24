/** 地區地圖：小鎮、礦場、森林。內容全由 src/content/maps/<地區>.json 決定 */
import Phaser from 'phaser';
import type { Foe, Zone, ZoneObject } from '../../content/schema.ts';
import { isTooHard } from '../../engine/foe.ts';
import { isBlocked, step, TILE, tileAt } from '../../engine/map.ts';
import { INK } from './ink.ts';
import { boots, emit, hold, stick } from './link.ts';
import { drawBin, drawGranary, drawGround, drawHouse, drawMill, drawProp, drawRock, drawTree, PROPS, type Prop } from './town.ts';
import { Blank, Party } from './walker.ts';

export interface ZoneInit { zone: Zone; foes: Foe[]; childGrade: number; restored: boolean; calmed: string[]; /** 已打開的箱子 */ opened: string[]; at: [number, number] | null; big: number; dpr: number; still: boolean }
interface Actor { o: ZoneObject; img: Phaser.GameObjects.Image; home: { x: number; y: number }; goal: { x: number; y: number }; tag?: Phaser.GameObjects.Text }

export class ZoneScene extends Phaser.Scene {
  private d!: ZoneInit;
  party!: Party;
  private blank!: Blank;
  private actors: Actor[] = [];
  private chests = new Map<string, Phaser.GameObjects.Image>();
  private near: ZoneObject | null = null;
  private mark!: Phaser.GameObjects.Text;
  private target: string | null = null;
  private lamp!: Phaser.GameObjects.Image;
  private tick = 0;
  constructor() { super('zone'); }

  /** 程式畫的圖只畫一次，重複使用 */
  private art(key: string, make: () => HTMLCanvasElement): string {
    if (!this.textures.exists(key)) this.textures.addCanvas(key, make());
    return key;
  }

  create(data: ZoneInit): void {
    this.d = data; this.actors = []; this.chests.clear(); this.near = null;
    const { zone, dpr } = data, cols = zone.rows[0]!.length, rows = zone.rows.length, W = cols * TILE, H = rows * TILE;
    this.cameras.main.setBackgroundColor('#cdb583').setZoom(dpr).setBounds(0, 0, W, H);
    this.add.image(0, 0, this.art(`${zone.id}-ground`, () => drawGround(zone, 2))).setOrigin(0).setScale(0.5).setDepth(-10);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const t = tileAt(zone, c, r), n = ((c * 7 + r * 13) % 3) + 1, x = (c + 0.5) * TILE, y = (r + 1) * TILE;
      if (t === '#') this.add.image(x, y + 2, this.art(`rock-${n}`, () => drawRock(n * 31))).setOrigin(0.5, 1).setScale(0.5).setDepth(y - 6);
      if (t === 'T') this.add.image(x, y, this.art(`tree-${n}`, () => drawTree(n * 17))).setOrigin(0.5, 1).setScale(0.5).setDepth(y - 6);
    }
    const [lx, ly] = zone.lamp;
    this.art('lamp', () => drawProp('lamp')); this.art('lamp-lit', () => drawProp('lamp-lit'));
    this.lamp = this.add.image((lx + 0.5) * TILE, (ly + 1) * TILE, data.restored ? 'lamp-lit' : 'lamp').setOrigin(0.5, 1).setScale(0.5).setDepth((ly + 1) * TILE - 4);
    for (const o of zone.objects) this.place(o);
    this.mark = this.add.text(0, 0, '！', { fontFamily: 'serif', fontSize: '26px', fontStyle: 'bold', color: '#8f2d1b', stroke: '#fbf4dc', strokeThickness: 5, resolution: dpr }).setOrigin(0.5, 1).setDepth(95000).setVisible(false);

    const at = data.at ?? [(zone.spawn[0] + 0.5) * TILE, (zone.spawn[1] + 0.5) * TILE];
    this.party = new Party(this, at[0], at[1], 64, data.still, data.big);
    this.blank = new Blank(this, `${zone.id}-blank`, W, H, 8, data.restored ? 0 : 0.9);
    this.blank.wipe(at[0], at[1], 190, true);
    this.cameras.main.startFollow(this.party, true, 0.14, 0.14);
    this.cameras.main.centerOn(at[0], at[1]);
    this.point(this.target);
  }

  private place(o: ZoneObject): void {
    const [w, h] = o.size ?? [1, 1], x = (o.at[0] + w / 2) * TILE, y = (o.at[1] + h) * TILE;
    const building = {
      granary: () => drawGranary('一百二十日'), mill: drawMill, house: () => drawHouse(4), bin: drawBin,
    }[o.sprite];
    if (building) {
      this.add.image(x, y, this.art(o.sprite, building)).setOrigin(0.5, 1).setScale(0.5).setDepth(y - 8);
      return;
    }
    if (o.kind === 'foe') {
      const foe = this.d.foes.find((f) => f.id === o.foe)!;
      const calm = this.d.calmed.includes(o.id);
      const img = this.add.image(x, y, `${foe.id}-${calm ? 'restored' : 'blank'}`).setOrigin(0.5, 0.95).setScale(0.13).setDepth(y);
      const actor: Actor = { o, img, home: { x, y: y - TILE / 2 }, goal: { x, y: y - TILE / 2 } };
      if (!calm) {
        const hard = isTooHard(foe.level, this.d.childGrade);
        actor.tag = this.add.text(x, y - 62, hard ? '太難' : foe.name, { fontFamily: 'sans-serif', fontSize: '13px', fontStyle: 'bold', color: hard ? '#fff6e0' : INK, backgroundColor: hard ? '#8f2d1b' : '#f7eed6', padding: { x: 6, y: 2 }, resolution: this.d.dpr }).setOrigin(0.5, 1).setDepth(95000);
      }
      this.actors.push(actor);
      return;
    }
    const prop = o.kind === 'chest' && this.d.opened.includes(o.id) ? 'chest-open' : o.sprite;
    const key = PROPS.includes(o.sprite) ? this.art(prop, () => drawProp(prop as Prop)) : o.sprite;
    const img = this.add.image(x, y - 4, key).setOrigin(0.5, 0.95).setScale(o.kind === 'npc' ? 64 / 368 : 0.5).setDepth(y - 4);
    if (o.kind === 'chest') this.chests.set(o.id, img);
    if (o.kind === 'npc' && !this.d.still) this.tweens.add({ targets: img, scaleY: img.scaleY * 1.02, duration: 900 + x, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  /** 玩家目前的位置（存檔用） */
  get where(): [number, number] { return [Math.round(this.party.x), Math.round(this.party.y)]; }

  /** 標出下一個主線目標 */
  point(id: string | null): void {
    this.target = id;
    const o = this.d?.zone.objects.find((e) => e.id === id);
    this.mark?.setVisible(!!o);
    if (!o) return;
    this.tweens.killTweensOf(this.mark);
    const x = (o.at[0] + (o.size?.[0] ?? 1) / 2) * TILE, y = o.at[1] * TILE - (o.kind === 'npc' ? 18 : 2);
    this.mark.setPosition(x, y);
    if (!this.d.still) this.tweens.add({ targets: this.mark, y: y - 8, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  /** 事件解開：墨線從這裡長回整座鎮 */
  restore(): void {
    this.d.restored = true;
    const { x, y } = this.party, run = { r: 180 };
    this.tweens.add({
      targets: run, r: 1700, duration: this.d.still ? 1 : 2600, ease: 'Quad.in',
      onUpdate: () => this.blank.wipe(x, y, run.r, true),
      onComplete: () => { this.blank.image.setAlpha(0); this.lamp.setTexture('lamp-lit'); },
    });
    this.point(null);
  }

  openChest(id: string): void {
    this.d.opened.push(id);
    this.chests.get(id)?.setTexture(this.art('chest-open', () => drawProp('chest-open')));
  }

  calm(id: string): void {
    const a = this.actors.find((e) => e.o.id === id);
    if (!a) return;
    this.d.calmed.push(id);
    a.img.setTexture(`${a.o.foe}-restored`);
    a.tag?.destroy();
    delete a.tag;
  }

  override update(time: number, delta: number): void {
    const dt = Math.min(delta, 50), zone = this.d.zone, v = hold.on ? 0 : (136 * (1 + boots.pace) * dt) / 1000;
    const p = step(zone, this.party.x, this.party.y, stick.x * v, stick.y * v);
    this.party.moveTo(p.x, p.y, dt);
    this.blank.wipe(p.x, p.y, 190 * (1 + boots.sight));
    for (const a of this.actors) {
      if (this.d.calmed.includes(a.o.id) || hold.on) continue;
      const cx = a.img.x, cy = a.img.y - TILE / 2, dx = a.goal.x - cx, dy = a.goal.y - cy, d = Math.hypot(dx, dy);
      if (d < 4) {
        const g = { x: a.home.x + Phaser.Math.Between(-52, 52), y: a.home.y + Phaser.Math.Between(-34, 34) };
        if (!isBlocked(zone, Math.floor(g.x / TILE), Math.floor(g.y / TILE))) a.goal = g;
      } else {
        const q = step(zone, cx, cy, (dx / d) * dt * 0.022, (dy / d) * dt * 0.022);
        if (Math.hypot(q.x - cx, q.y - cy) < 0.01) a.goal = a.home;
        a.img.setPosition(q.x, q.y + TILE / 2).setDepth(q.y + TILE / 2).setFlipX(dx > 0);
      }
      a.tag?.setPosition(a.img.x, a.img.y - 62 + (this.d.still ? 0 : Math.sin(time / 400) * 2));
    }
    if ((this.tick += dt) < 100) return;
    this.tick = 0;
    let best: ZoneObject | null = null, bestD = 54;
    for (const o of zone.objects) {
      if (o.kind === 'foe' && this.d.calmed.includes(o.id)) continue;
      const a = this.actors.find((e) => e.o === o), [w, h] = o.size ?? [1, 1];
      const l = a ? a.img.x : o.at[0] * TILE + (o.size ? 0 : TILE / 2), t = a ? a.img.y - 20 : o.at[1] * TILE + (o.size ? 0 : TILE / 2);
      const r = o.size ? l + w * TILE : l, b = o.size ? t + h * TILE : t;
      let d = Math.hypot(Math.max(l - p.x, 0, p.x - r), Math.max(t - p.y, 0, p.y - b));
      if (o.kind === 'building') d += 14;
      if (o.id === this.target) d -= 24;
      if (d < bestD) { best = o; bestD = d; }
    }
    if (best !== this.near) emit('near', (this.near = best));
    emit('fps', this.game.loop.actualFps);
  }
}
