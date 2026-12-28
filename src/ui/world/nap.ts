/** 有東西蓋著地圖時（對話、手札、行囊、書頁）不再重畫，畫面停在最後一格，手機少發熱；拿開就從那一格接著走 */

/** 面板打開以後再動這麼久才停：鏡頭站定、人物轉過身 */
export const SETTLE = 700;
interface Loop { readonly running: boolean; sleep(): void; wake(): void; resetDelta(): void }

export class Nap {
  private covered = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private until = 0;
  /** busy：正在戰鬥，任何時候都不可以停 */
  constructor(private readonly loop: Loop, private readonly busy: () => boolean, private readonly settle = SETTLE) {}
  cover(on: boolean): void { if (on !== this.covered) { this.covered = on; this.stir(); } }
  /** 動一下再停：蓋著的時候場景換了、有人復名了、畫布改了大小，也要畫出來。ms 是至少再動多久，換天氣要慢慢變完才停 */
  stir(ms = this.settle): void {
    clearTimeout(this.timer);
    const until = this.until = Math.max(this.until, performance.now() + ms);
    // 停了多久都不補算，日夜和腳步才不會跳
    if (!this.loop.running) { this.loop.resetDelta(); this.loop.wake(); }
    if (this.covered) this.timer = setTimeout(() => { if (this.covered && !this.busy()) this.loop.sleep(); }, until - performance.now());
  }
}
