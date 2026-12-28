/** 霧、雪和強風。這一包等大地圖或城鎮開了才下載（../skies.ts） */
import type Phaser from 'phaser';
import type { Light } from '../../../../assets/map/daylight/sun.ts';
import type { Weather } from '../../../engine/weather.ts';
import type { Look } from '../skies.ts';
import { Fog } from './fog.ts';
import { Gale } from './gale.ts';
import { Snow } from './snow.ts';

export { Squall } from './gale.ts';

export class WeatherFx {
  private fog: Fog | null = null;
  private snow: Snow | null = null;
  private gale: Gale | null = null;
  /** 大風往哪邊吹，-1 到 1。風向掉頭時慢慢轉過去；0 是還沒問過 */
  private way = 0;
  constructor(private scene: Phaser.Scene, private still: boolean, private layer: { fog: number; fall: number }) {}
  /** 用到哪一種才準備哪一種。停住時 weatherAt 已經把雨、雪、霧、風都歸零 */
  update(now: Weather, ms: number, held: boolean, gust: number, light: Light, look: Look): void {
    // 走進來的時候已經在下，就直接是那個樣子；後來才開始的，從沒有慢慢聚起來
    const { scene, still, layer } = this, from = this.way ? 0 : -1, to = now.wind.dx < 0 ? -1 : 1;
    this.way = this.way && !still ? this.way + (to - this.way) * Math.min(1, ms / 1200) : to;
    if (now.fog > .01) this.fog ??= new Fog(scene, still, layer.fog, from, look.paper);
    this.fog?.update(ms, held, now.fog, now.wind, look, light);
    if (now.snow > .01) this.snow ??= new Snow(scene, still, layer.fall, from);
    this.snow?.update(ms, held, now.snow, now.wind, light, gust, this.way);
    if (gust > 0 && !still) this.gale ??= new Gale(scene, layer.fall);
    this.gale?.update(ms, held, gust, this.way, now.rain > .05 || now.snow > .05 || !look.leafy);
  }
}
