import { daylight } from '../../map/daylight/sun.ts';
import { locations } from './locations.ts';
import { Brushes } from './motion.ts';

export interface StationFrame {
  /** 傳入引擎這一格已算好的小時，避免再次推進整個王國的日夜。 */
  hour: number;
  ms: number;
  paused: boolean;
  still: boolean;
  low?: boolean;
}

/** 跟著場景建立一份，不自行排程，不載入圖片，也不改變路線或存檔。 */
export class StationLife {
  private brushes?: Brushes;
  private sky = daylight(12);
  private seconds = 0;
  private still = false;
  private low = false;

  frame({ hour, ms, paused, still, low }: StationFrame) {
    this.sky = daylight(hour);
    this.still = still;
    this.low = !!low;
    if (!paused && !still && ms > 0 && ms < 180) this.seconds += ms / 1000;
  }

  /** 主景貼圖後、人物與迷霧前呼叫，左上角與尺寸和 drawImage 最後四個參數完全相同。 */
  paint(g: CanvasRenderingContext2D, id: string, left: number, top: number, width: number, height: number) {
    if (!Object.hasOwn(locations, id) || !(width > 0 && height > 0) || g.globalAlpha <= 0) return;
    const site = locations[id]!, brush = this.brushes ??= new Brushes();
    const h = height * 320 / width;
    g.save();
    g.translate(left, top);
    g.scale(width / 320, width / 320);
    if (!this.still) {
      for (const effect of site.motion) brush.move(g, h, effect, this.seconds, this.sky, this.low);
    }
    for (const light of site.lights) brush.shine(g, h, light, this.seconds, this.sky, this.still);
    g.restore();
  }
}
