/** 城鎮裡的天氣：和大地圖問同一份，問的是走進城以前站的那一點（docs/sky.md「城鎮」）。屋裡不用這一個 */
import type Phaser from 'phaser';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { skyAt } from '../../../assets/map/daylight/weather.ts';
import type { Weather } from '../../engine/weather.ts';
import { TerrainAudio } from '../audio-terrain.ts';
import { Framed, shower } from './rain.ts';

/** 雨畫在街景和人物上面。夜色、名牌、任務標記、出口的箭頭都在雨的上面，字和要去的地方不會被蓋住 */
const DEPTH = 90001;

export class TownSky {
  /** 停住了多久。落葉和水紋從停住的那一刻接著動 */
  private halted = 0;
  private clock = 0;
  private wet = false;
  /** 雨絲落到哪裡。讀故事時停在這一刻 */
  private fell = 0;
  private framed = new Framed();
  private rain: Phaser.GameObjects.Graphics;
  constructor(private scene: Phaser.Scene, private at: readonly [number, number], private still: boolean, private audio = new TerrainAudio()) {
    this.rain = scene.add.graphics().setDepth(DEPTH);
    audio.bind(scene.events);
  }
  update(time: number, held: boolean): { now: Weather; /** 扣掉停住的時間 */ time: number } {
    const now = skyAt(sun, ...this.at);
    if (now.still && this.clock) this.halted += time - this.clock;
    this.clock = time;
    this.audio.shower(time, held, now.rain);
    // 減少動態時沒有雨絲，小天空照樣說在下雨
    const wet = now.rain > .01 && !this.still, view = this.scene.cameras.main.worldView, moved = this.framed.moved(view), redraw = !held || moved || !this.wet;
    if (!held) this.fell = time;
    if (this.wet && (!wet || redraw)) this.rain.clear();
    if (wet && redraw) shower(this.rain, view, this.fell / 1000, now.rain);
    this.wet = wet;
    return { now, time: time - this.halted };
  }
}
