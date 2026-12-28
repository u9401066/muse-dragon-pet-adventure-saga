/** 城鎮裡的天氣：和大地圖問同一份，問的是走進城以前站的那一點（docs/sky.md「城鎮」）。屋裡不用這一個 */
import type Phaser from 'phaser';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { skyAt } from '../../../assets/map/daylight/weather.ts';
import { habitatElevation } from '../../engine/landform/ecology.ts';
import type { Weather } from '../../engine/weather.ts';
import { TerrainAudio } from '../audio-terrain.ts';
import { gustOf, LAYER, Skies, type Spot } from './skies.ts';

/** 海拔多高，霧就像山裡的霧：海邊是 0，九百公尺以上是 1 */
export const hillAt = (x: number, y: number): number => Math.max(0, Math.min(1, habitatElevation(x, y) / 900));

export class TownSky {
  /** 停住了多久。落葉和水紋從停住的那一刻接著動 */
  private halted = 0;
  private clock = 0;
  private skies: Skies;
  private hill: number;
  constructor(scene: Phaser.Scene, private at: readonly [number, number], still: boolean, private leafy = true, private snowy = false, private audio = new TerrainAudio()) {
    this.skies = new Skies(scene, still, LAYER.town);
    this.hill = hillAt(...at);
    audio.bind(scene.events);
  }
  /** eye 是孩子，spots 是霧要讓開的地方，paper 是白蝕的紙 */
  update(time: number, held: boolean, eye: { x: number; y: number }, spots: () => readonly Spot[], paper?: Phaser.GameObjects.Image | null): { now: Weather; /** 扣掉停住的時間 */ time: number } {
    const now = skyAt(sun, ...this.at), ms = this.clock ? time - this.clock : 0;
    if (now.still) this.halted += ms;
    this.clock = time;
    this.audio.shower(time, held, now.rain, gustOf(now));
    this.skies.update(now, time, ms, held, { eye, spots, hill: this.hill, leafy: this.leafy && !this.snowy, snowy: this.snowy, paper });
    return { now, time: time - this.halted };
  }
}
