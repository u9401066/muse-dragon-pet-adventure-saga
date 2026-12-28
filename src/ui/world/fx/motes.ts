/** 大地圖平常的飛絮。位置記成占畫面幾成，逐格累加；拿總時間和世界座標去取餘數，鏡頭拉遠拉近時會整片亂跳（fx/pan.ts） */
import type Phaser from 'phaser';
import { sample } from '../../../engine/realm.ts';
import { loop, Pan, type Box } from './pan.ts';

export class Motes {
  private at = Array.from({ length: 26 }, (_, i) => ({ x: sample(i, 3, 41), y: sample(i, 3, 72) }));
  private pan = new Pan();
  private was = 0;
  /** fly：飄了幾秒，停住的時間不算。shown：下雨下雪時不畫，位置照樣跟著地面 */
  draw(g: Pick<Phaser.GameObjects.Graphics, 'fillStyle' | 'fillCircle'>, view: Box, fly: number, [color, wind, fall, size]: readonly [number, number, number, number], shown: boolean): void {
    const [px, py] = this.pan.move(view), step = Math.max(0, Math.min(.1, fly - this.was)), w = view.width + 20, h = view.height + 20;
    this.was = fly;
    this.at.forEach((m, i) => {
      const p = sample(i, 3, 9) * 100, deep = .6 + sample(i, 3, 11) * .7;
      m.x = loop(m.x + (deep * step * wind - px) / w); m.y = loop(m.y + (deep * step * fall - py) / h);
      if (!shown) return;
      g.fillStyle(color, .5 + .3 * Math.sin(p + fly * 1.8));
      g.fillCircle(view.x - 10 + m.x * w + Math.sin(fly + p) * 10, view.y - 10 + m.y * h + Math.cos(p + fly * .7) * 6, size * deep);
    });
  }
}
