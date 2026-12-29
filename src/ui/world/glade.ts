/**
 * 大地圖上擋住人的樹冠和大岩石變半透明，走開就變回來。做法和鎮上的房子一樣（ZoneScene.ts 的 covers）：
 * 一百毫秒找一次誰被擋住，每一格只淡入淡出正在變的那幾棵。樹有好幾百棵，所以只問腳下和前面那一兩塊地。
 */
import type Phaser from 'phaser';
import { overlaps } from '../../../assets/map/sightline/view.ts';
import { SCALE } from '../../engine/realm.ts';
import { TUNE } from '../../engine/roam/tune.ts';

type Image = Phaser.GameObjects.Image;
type Body = Pick<Image, 'x' | 'y' | 'depth' | 'visible' | 'alpha'>;
/** 鎮上的房子也是淡到這裡 */
const FADED = .38;
const EVERY = 100;
/** 不再擋住以後，等這麼久才變回來。沿著樹冠邊緣走，葉子的缺口會讓「擋住」一下有一下沒有 */
const LINGER = 300;
/** 比這個矮的擋不住人。人在地圖上約 54 像素高 */
const LOW = 64;
/** 失名者要近到會注意孩子才算（TUNE.sense 那九單位），不然整片樹林會為遠處的人變透明 */
const NEAR = TUNE.sense * SCALE;

export class Glade {
  /** 正在變、或已經變透明的：現在多透明、該不該透明、最後一次擋住人到現在多久 */
  private trees = new Map<Image, { now: number; hide: boolean; since: number }>();
  private tick = EVERY;
  constructor(private still: boolean) {}

  /** who 的第一個是孩子。standing 給出根在這個人前面、可能蓋到他的立牌 */
  step(dt: number, who: readonly Body[], standing: (body: Body) => Iterable<Image>): void {
    if ((this.tick += dt) >= EVERY) {
      for (const t of this.trees.values()) t.since += this.tick;
      this.tick = 0;
      for (const body of who) {
        if (!body.visible || !body.alpha || Math.hypot(body.x - who[0]!.x, body.y - who[0]!.y) > NEAR) continue;
        for (const img of standing(body)) if (this.trees.get(img)?.since !== 0 && hides(img, body)) {
          const t = this.trees.get(img);
          if (t) t.since = 0; else this.trees.set(img, { now: 1, hide: true, since: 0 });
        }
      }
      for (const t of this.trees.values()) t.hide = t.since < LINGER;
    }
    for (const [img, t] of this.trees) {
      const goal = t.hide ? FADED : 1;
      t.now = this.still || Math.abs(goal - t.now) < .02 ? goal : t.now + (goal - t.now) * Math.min(1, dt * .009);
      if (!img.active || (t.now === 1 && !t.hide)) this.trees.delete(img);
    }
  }
  /** 這一棵現在該乘上多少透明度 */
  of(img: Image): number { return this.trees.get(img)?.now ?? 1; }
}

/** 人在後面、而且真的落在樹冠或石頭的墨色裡。先比外框，差得遠的不必讀輪廓 */
export function hides(img: Image, body: Body): boolean {
  if (!img.visible || img.displayHeight < LOW || img.depth <= body.depth) return false;
  const top = img.y - img.displayHeight * img.originY;
  return body.y > top + 4 && Math.abs(img.x - body.x) < img.displayWidth / 2 - 2 && overlaps(img, body);
}
