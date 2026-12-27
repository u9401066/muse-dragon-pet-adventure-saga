import { seaStops } from '../../engine/ferry.ts';
import type { Realm } from '../../engine/realm.ts';
import type Phaser from 'phaser';
import { face, type Party } from './walker.ts';

// 船沿在三張 384 × 384 原畫上的高度。船身、乘客與船沿都以這條線的中心為旋轉軸。
const side = { key: 'life-boat-side', edge: 190 / 384 };
const front = { key: 'life-boat-front', edge: 248 / 384 };
const back = { key: 'life-boat-back', edge: 279 / 384 };
const fallback = { key: 'boat', edge: 40 / 64 };

export class Ferry {
  private hull: Phaser.GameObjects.Image;
  private rim: Phaser.GameObjects.Image;
  private rider: Phaser.GameObjects.Image;
  private view = front;
  private left = false;

  constructor(private scene: Phaser.Scene, private party: Party, private still: boolean, private realm?: Realm) {
    this.hull = scene.add.image(0, 0, 'boat').setVisible(false);
    this.rim = scene.add.image(0, 0, 'boat').setVisible(false);
    // 共用原有黃斗篷立牌，不讓陸上的腳步圖、地勢抬升或日照投影套到船上。
    this.rider = scene.add.image(0, 0, 'player').setScale(party.hero.scaleX).setVisible(false);
  }

  moveTo(x: number, y: number, dt: number, held: boolean, sea: boolean, time: number) {
    const { party, hull, rim, rider } = this;
    if (!sea) {
      if (hull.visible) {
        hull.setVisible(false);
        rim.setVisible(false);
        rider.setVisible(false);
        party.land(x, y);
      }
      party.moveTo(x, y, dt, held);
      return;
    }

    const dx = x - party.x, dy = y - party.y;
    // 只看實際位移。頂著岸推或放手時維持航向，斜行在兩方向交界留一點餘裕。
    if (Math.abs(dx) + Math.abs(dy) > .05) {
      const horizontal = Math.abs(dx) > Math.abs(dy) * (hull.visible && this.view === side ? .9 : 1.1);
      this.view = horizontal ? side : dy < 0 ? back : front;
      this.left = horizontal && dx < 0;
    } else if (!hull.visible) {
      this.view = front;
      this.left = false;
    }

    const art = this.scene.textures.exists(this.view.key) ? this.view : fallback;
    if (!hull.visible || hull.texture.key !== art.key || hull.flipX !== this.left) {
      for (const img of [hull, rim]) {
        img.setTexture(art.key).setOrigin(.5, art.edge).setScale(104 / img.width).setFlipX(this.left).setVisible(true);
      }
      rim.setCrop(0, rim.height * art.edge, rim.width, rim.height * (1 - art.edge));
      face(rider, 'player', this.view === side ? (this.left ? -1 : 1) : 0, this.view === back ? -1 : 0);
      // 腰線在原圖第 648 列。保留一點衣襬伸入船沿後方，靴子不穿過船底。
      rider.setOrigin(.5, 648 / 768).setCrop(0, 0, rider.width, rider.height * 664 / 768).setVisible(true);
    }
    party.sailTo(x, y);
    const roll = this.still ? 0 : Math.sin(time * .0022);
    // 船以船艉靠棧板，不讓船腹壓住木樁。只調畫面，存檔與航線仍跟著隊伍。
    if (this.realm) for (const pier of seaStops(this.realm)) {
      const u=x-pier.x, v=y-pier.y;
      if (Math.abs(u)>260 || Math.abs(v)>260) continue;
      const c=Math.cos(pier.angle), s=Math.sin(pier.angle);
      const along=u*c+v*s, across=Math.abs(v*c-u*s);
      if (along < -95 || along > 240 || across > 105) continue;
      const offset=(1-along/240)*106*Math.min(1,(105-across)/38);
      x+=offset*c; y+=offset*s;
    }
    const seat = y - 12 + roll, angle = roll * .016;
    hull.setPosition(x, seat).setRotation(angle).setDepth(y - 1);
    rider.setPosition(x, seat).setRotation(angle).setDepth(y);
    rim.setPosition(x, seat).setRotation(angle).setDepth(y + 1);
  }
}
