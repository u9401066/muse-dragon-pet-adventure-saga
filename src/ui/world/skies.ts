/** 大地圖和城鎮共用的天氣畫面：雨先畫，霧、雪、強風另外一包，地圖開了才下載（docs/sky.md「畫面」） */
import type Phaser from 'phaser';
import { daylight, sun } from '../../../assets/map/daylight/sun.ts';
import { again } from '../../../assets/runtime/steady.ts';
import type { Weather } from '../../engine/weather.ts';
import type { Squall, WeatherFx } from './fx/weather.ts';
import { Framed, shower } from './rain.ts';

/** 霧蓋在地景、人物和白蝕的紙上，雨雪再上面；夜色、名牌、任務標記、出口的箭頭都更高。over 放失名者抬頭的光圈 */
export const LAYER = { kingdom: { fog: 89991, over: 89992, fall: 89993 }, town: { fog: 90000.3, over: 90000.6, fall: 90001 } } as const;
/** 霧要讓開的地方：[x, y, 多大, 讓開幾成] */
export type Spot = readonly [x: number, y: number, r: number, k: number];
export interface Height { at: (x: number, y: number) => number; /** 一格地圖是幾點 */ unit: number }
export interface Look { eye: { x: number; y: number }; spots: () => readonly Spot[]; /** 像不像山裡的霧，0 到 1 */ hill: number; /** 大地圖：從哪個高度看出去，低的地方霧比較厚 */ height?: Height; /** 大地圖上看得到雲海的地方。k 是幾成；at 問一格地圖有多乾，1 是露出雲面的路和屋前 */ shore?: { k: number; at: (x: number, y: number) => number; unit: number; /** 樹和岩石的腳在哪裡，前面要補一小朵雲 */ feet: () => readonly Phaser.GameObjects.Image[] } | undefined; /** 有沒有葉子可以吹 */ leafy: boolean; /** 地上積著雪。雪和霧一樣白，霧要暗一點才看得出來 */ snowy?: boolean; /** 沒走過的地方蓋著的白蝕紙。紙蓋著的地方霧要薄一點 */ paper?: Phaser.GameObjects.Image | null | undefined; /** 大地圖走近城門時鏡頭會拉遠。這是還沒拉遠的縮放 */ zoom?: number }

/** 風有多強，平常的風是 0。樹、葉子、煙、雨絲都看這個。沒有故事時，山坡上的風最大是 .877（weather.ts 的 breeze），故事的大風是 .95 */
export const gustOf = ({ wind, still }: Pick<Weather, 'wind' | 'still'>): number => (still ? 0 : Math.max(0, Math.min(1, (wind.force - .88) / .07)));

export type Pack = typeof import('./fx/weather.ts');
let pack: Pack | null = null;
const fetchPack = () => again(() => import('./fx/weather.ts')).then((m) => (pack = m));
/** 封面底下先編霧和雲海的著色器（rehearsal.ts），和地圖用同一包 */
export const skyPack = (): Promise<Pack> => (pack ? Promise.resolve(pack) : fetchPack());

export class Skies {
  private fx: WeatherFx | null = null;
  private rain: Phaser.GameObjects.Graphics;
  private framed = new Framed();
  private wet = false;
  /** 上一次畫的雨有多大。讀故事時換了天氣，雨絲停著也要跟著變多變少 */
  private drawn = 0;
  private squall: Squall | null = null;
  /** 雲海現在畫出幾成。沒有 WebGL、還沒下載到都是 0 */
  get sea(): number { return Math.max(0, this.fx?.sea?.k ?? 0); }
  /** 雨絲落到哪裡。讀故事時停在這一刻 */
  private fell = 0;
  constructor(private scene: Phaser.Scene, private still: boolean, private layer: { fog: number; fall: number }) {
    this.rain = scene.add.graphics().setDepth(layer.fall);
    // 沒抓到就只有雨，下次開地圖再試
    if (!pack) void fetchPack().catch(() => undefined);
  }
  /** time 是場景的時刻，ms 是過了多久，held 是正在讀故事 */
  update(now: Weather, time: number, ms: number, held: boolean, look: Look): void {
    const cam = this.scene.cameras.main, view = cam.worldView, gust = gustOf(now), moved = this.framed.moved(view);
    // 減少動態時雨絲不落下，只畫一次
    const wet = now.rain > .01, stop = held || this.still, redraw = !stop || moved || !this.wet || Math.abs(now.rain - this.drawn) > .04;
    if (!stop) this.fell = time;
    if (this.wet && (!wet || redraw)) this.rain.clear();
    if (wet && redraw) {
      this.drawn = now.rain;
      // 照沒有拉遠的大小畫，再整片縮放。雨絲的位置照範圍的寬高算，寬高每格都在變就會亂跳
      const frame = look.zoom ? { x: 0, y: 0, width: cam.width / look.zoom, height: cam.height / look.zoom } : { x: 0, y: 0, width: view.width, height: view.height };
      this.rain.setPosition(view.x, view.y).setScale(view.width / frame.width);
      if (gust && pack) (this.squall ??= new pack.Squall()).draw(this.rain, frame, stop ? 0 : ms, now.rain, now.wind.dx * gust);
      else shower(this.rain, frame as Phaser.Geom.Rectangle, this.fell / 1000, now.rain);
    }
    this.wet = wet;
    if (!this.fx && pack) this.fx = new pack.WeatherFx(this.scene, this.still, this.layer);
    this.fx?.update(now, ms, held, gust, daylight(sun.now), look);
  }
}
