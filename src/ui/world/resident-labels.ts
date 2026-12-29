/** 同一座城鎮只重用兩張名牌。只有已能互動，或附近看得見主線記號的人會出現。 */
import type Phaser from 'phaser';
import type { ZoneObject } from '../../content/schema.ts';
import { folkName } from '../content.ts';
import { lettered, mapFont } from './lettering.ts';
import { brow, covers, deck, jots, type Near, type Patch } from './link.ts';
import { labelSpot } from './aloft.ts';

type Resident = { o: ZoneObject; img: Phaser.GameObjects.Image; rise?: number };
type Marker = { pin: { id: string; kind: string; shy?: boolean }; text: { visible: boolean }; at?: [number, number] };
type Image = Phaser.GameObjects.Image;

export class ResidentLabels {
  private readonly tags: Phaser.GameObjects.Text[] = [];
  constructor(private scene: Phaser.Scene, private dpr: number) {}

  private tag(slot: number, name: string) {
    let t = this.tags[slot];
    if (!t) {
      t = this.tags[slot] = lettered(this.scene.add.text(0, 0, name, {
        fontFamily: mapFont('sans'), fontSize: '14px', fontStyle: 'bold',
        color: '#fff6d8', stroke: '#382313', strokeThickness: 4, resolution: this.dpr,
      }).setOrigin(.5, 1).setDepth(95000));
    } else if (t.text !== name) lettered(t.setText(name));
    return t;
  }

  update(actors: Resident[], near: Near | null, marks: Marker[], taken: Patch[], party: { x: number; y: number; hero: Image; guide: Image; dragon: Image }) {
    const focus = near?.kind === 'npc' ? actors.find(a => a.o === near) : undefined;
    const main = marks.find(m => m.at && m.pin.kind === 'main' && !m.pin.shy && m.text.visible);
    const quest = main && actors.find(a => a.o.kind === 'npc' && a.o.id === main.pin.id &&
      Math.hypot(a.img.x - party.x, a.img.y - party.y) < 200);
    for (const t of this.tags) t?.setVisible(false);
    if (focus || quest) {
      const { x, y, width, height } = this.scene.cameras.main.worldView;
      const view = { left:x, right:x + width, top:y + brow.height, bottom:y + height - deck.height };
      for (const boxes of [covers, jots]) for (const b of boxes.values()) {
        taken.push({left:x+b.left, right:x+b.right, top:y+b.top, bottom:y+b.bottom});
      }
      // 不讓名牌蓋住同伴的頭或站在後排的鎮民。
      const reserve = (img: Image, rise?: number) => {
        if (!img.visible || img.alpha < .1) return;
        const top = img.y - (rise ?? Math.min(64, img.displayHeight * img.originY));
        taken.push({ left:img.x-12, right:img.x+12, top, bottom:top+25 });
      };
      reserve(party.hero); reserve(party.guide); reserve(party.dragon);
      for (const a of actors) reserve(a.img, a.rise);
      for (const [slot, a] of [focus, quest === focus ? undefined : quest].entries()) {
        if (!a || !a.img.visible || a.img.alpha < .2) continue;
        const name = folkName(a.o.name);
        if (!name) continue;
        const {img} = a, t = this.tag(slot, name);
        const head = img.y - (a.rise ?? img.displayHeight * img.originY) - 6;
        const spot = labelSpot(img.x, head, t.displayWidth, t.displayHeight, view, taken);
        if (!spot) continue;
        t.setPosition((spot.left+spot.right)/2, spot.bottom).setVisible(true);
        taken.push(spot);
      }
    }
  }
}
