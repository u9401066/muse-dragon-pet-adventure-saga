/**
 * 不說話的路人（docs/world-scale.md 第四節）。沿用鎮民的走路程式，但不登記成物件：
 * 沒有光環、不能對話、不會擋住人，也不會占走任務的位置。只有靠近鏡頭的才動。
 */
import type Phaser from 'phaser';
import type { Zone } from '../../content/schema.ts';
import { TILE } from '../../engine/map.ts';
import { about } from '../../engine/streets.ts';
import { requestWalk, standingView } from '../../../assets/map/folk066/originals.ts';
import { Resident, type Traffic } from '../../../assets/map/folk066/travel.ts';
import { PER_METER, PERSON_FOOT } from '../../../assets/map/scale.ts';
import { drawn } from '../../../assets/map/streets/catalog.ts';
import { streetOf } from '../../../assets/map/streets/index.ts';
import { loadImage } from './figures.ts';
import { face, footShade } from './walker.ts';

/** 共用立牌：原圖身高幾像素、畫成幾公尺 */
const LOOKS: Readonly<Record<string, readonly [number, number]>> = { apron: [210, 1.62], flax: [222, 1.74], indigo: [214, 1.68], ochre: [168, 1.28] };
/** 同一張立牌換一點衣服的深淺，街上才不會都是同一個人 */
const DYES = [0xffffff, 0xf2dcc4, 0xd6e2ee, 0xe6ebcb, 0xeed3d0, 0xd9d2e6];
/** 站著不動的一組人；i 是資料裡的第幾筆 */
interface Group { i: number; img: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image; out: boolean }
interface Passer extends Group { walk: Resident; dye: number }
const blend = (a: number, b: number): number => [16, 8, 0].reduce((n, s) => n | (Math.round(((a >> s) & 255) * ((b >> s) & 255) / 255) << s), 0);

export class Passers {
  private list: Passer[] = [];
  private groups: Group[] = [];
  private settled = false;
  constructor(private scene: Phaser.Scene, private map: Zone, private still: boolean) {
    for (const [i, { look, at, path }] of streetOf(map.id).folk.entries()) {
      const body = `npc-${look}`, [tall, metres] = LOOKS[look] ?? LOOKS.flax!, x = (at[0] + 0.5) * TILE, y = (at[1] + 0.5) * TILE;
      if (!scene.textures.exists(body)) continue;
      const img = scene.add.image(x, y + 20, body).setOrigin(0.5, PERSON_FOOT).setScale(metres * (0.96 + (i * 7 % 9) / 100) * PER_METER / tall).setDepth(y + 20);
      // 站著的時候也不是每個人都面向前方
      const [dx, dy] = ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const)[i % 4]!;
      face(img, body, dx, dy);
      this.list.push({ i, img, shade: footShade(scene, 22), walk: new Resident(`passer-${String(i).padStart(2, '0')}`, body, { x, y }, map, path), dye: DYES[(i * 5 + (i >> 2)) % DYES.length]!, out: false });
    }
    for (const [i, { art, at: [c, r], flip }] of streetOf(map.id).groups.entries()) {
      const key = `street-${art}`, d = drawn[art], x = (c + 1) * TILE, y = (r + 1) * TILE - 6;
      if (!d || !scene.textures.exists(key)) continue;
      const img = scene.add.image(x, y, key).setOrigin(0.5, d.foot).setScale(d.scale).setFlipX(!!flip).setDepth(y);
      this.groups.push({ i, img, shade: footShade(scene, 74).setPosition(x, y).setDepth(y - 1), out: false });
    }
  }
  get images(): Phaser.GameObjects.Image[] { return [...this.list, ...this.groups].map((p) => p.img); }
  tone(rgb: number): void { for (const p of this.list) p.img.setTint(blend(rgb, p.dye)); for (const g of this.groups) g.img.setTint(rgb); }
  /** 街上的東西換了：重新找路 */
  refresh(map: Zone): void {
    this.map = map;
    const { folk } = streetOf(map.id);
    for (const p of this.list) p.walk.refresh(map, folk[p.i]!.path);
  }
  update(dt: number, hour: number, held: boolean, flow: Traffic, view: Phaser.Geom.Rectangle): void {
    const now = about(streetOf(this.map.id), hour), near = (x: number, y: number, pad: number) => x > view.x - pad && x < view.right + pad && y > view.y - pad && y < view.bottom + pad * 1.6;
    // 住在這裡的人先走，路人讓他們
    const peers = [...flow.peers, ...this.list.filter((p) => p.out).map((p) => p.walk)];
    for (const p of this.list) {
      const { img, shade, walk } = p, seen = near(walk.x, walk.y, 60);
      // 到了該回家的時間，走出畫面才不見，不會在眼前消失
      if (!this.settled || !seen) p.out = now.folk[p.i]!;
      img.setVisible(p.out && seen); shade.setVisible(img.visible);
      if (!p.out || !near(walk.x, walk.y, 260)) continue;
      if (!this.still && !held) {
        if (seen && !walk.requested) { requestWalk(this.scene.textures, walk.body, loadImage); walk.requested = true; }
        walk.tick(this.map, dt, hour, img.scaleX, { ...flow, peers }, Math.hypot(walk.x - flow.player.x, walk.y - flow.player.y) < 46, false);
        if (walk.dx || walk.dy) face(img, walk.body, walk.dx, walk.dy, walk.frame);
        else if (img.texture.key.endsWith('~walk')) { const stand = standingView(img.texture.key, img.frame.name); if (this.scene.textures.exists(stand)) img.setTexture(stand); }
        img.setPosition(walk.x, walk.y + 20).setDepth(walk.y + 20);
      }
      shade.setPosition(img.x, img.y).setDepth(img.depth - 1);
    }
    for (const g of this.groups) {
      const { img, shade } = g, seen = near(img.x, img.y, 70);
      if (!this.settled || !seen) g.out = now.groups[g.i]!;
      img.setVisible(g.out && seen); shade.setVisible(img.visible);
      if (!img.visible) continue;
      // 自己走到他們後面或中間時變淡，才看得到自己
      const dx = Math.abs(flow.player.x - img.x), dy = img.y - flow.player.y, goal = dx < 52 && dy > -10 && dy < 58 ? 0.42 : 1;
      img.setAlpha(this.still ? goal : img.alpha + (goal - img.alpha) * Math.min(1, dt * 0.009));
      shade.setAlpha(img.alpha);
    }
    this.settled = true;
  }
}
