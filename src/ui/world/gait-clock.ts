import { stride } from '../../../assets/map/party/apprentice.ts';

/** 地圖上的速度用像素／秒，時間用毫秒。移動判定交給各地圖，這裡只換算動作。 */
export const CYCLE = { hero: stride, guide: 50, dragon: 26, folk: 46 } as const;
export const response = { startMs: 70, brakeMs: 45, settleMs: 60 } as const;

/** 原畫走完左右各一步的距離。慢慢挪動時縮步，趕路時跨大步，朝畫面深處時縮短投影。 */
export interface Gait {
  cycle: number;
  slowSpeed: number;
  fastSpeed: number;
  short: number;
  long: number;
  depth: number;
}
export const gait = {
  hero: { cycle: CYCLE.hero, slowSpeed: 28, fastSpeed: 136, short: .78, long: 1.08, depth: .88 },
  guide: { cycle: CYCLE.guide, slowSpeed: 30, fastSpeed: 146, short: .86, long: 1.12, depth: .93 },
  dragon: { cycle: CYCLE.dragon, slowSpeed: 24, fastSpeed: 148, short: .88, long: 1.12, depth: .95 },
} as const satisfies Record<string, Gait>;

/** 每位同行者各留一份。用這一小段的實際速度決定步幅，轉彎、變速都接著上一腳走。 */
export class Footsteps {
  /** 原畫的一輪內走到哪裡，給 Phaser 和 Canvas 共用。 */
  distance = 0;
  /** 本格落地的腳。0 表示這一格沒有落腳。 */
  landed: -1 | 0 | 1 = 0;
  /** 這一格從落腳到畫完多走的距離，足跡需扣回。 */
  overrun = 0;

  constructor(private readonly profile: Readonly<Gait>) {}

  reset(): void { this.distance = this.landed = this.overrun = 0; }

  advance(moved: number, ms: number, vertical: boolean, rate = 1): void {
    this.landed = this.overrun = 0;
    const p = this.profile;
    if (moved > p.cycle * 2) { this.reset(); return; }
    if (!(moved > 0 && ms > 0 && rate > 0)) return;
    const speed = moved * 1000 / ms;
    const t = Math.min(1, Math.max(0, (speed - p.slowSpeed) / (p.fastSpeed - p.slowSpeed)));
    const scale = (p.short + (p.long - p.short) * t) * (vertical ? p.depth : 1) / rate;
    const half = p.cycle / 2, next = this.distance + moved / scale;
    if (next >= (this.distance < half ? half : p.cycle)) {
      this.landed = Math.floor(next / half) % 2 ? 1 : -1;
      this.overrun = (next % half) * scale;
    }
    this.distance = next % p.cycle;
  }
}
