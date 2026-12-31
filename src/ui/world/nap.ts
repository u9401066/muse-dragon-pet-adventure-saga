/** 有東西蓋著地圖時（對話、手札、行囊、書頁）不再重畫，畫面停在最後一格，手機少發熱；拿開就從那一格接著走 */

/** 面板打開以後再動這麼久才停：鏡頭站定、人物轉過身 */
export const SETTLE = 700;
interface Loop { readonly running: boolean; sleep(): void; wake(): void; resetDelta(): void }

export class Nap {
  private covered = false;
  private hidden = false;
  private frozen = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private until = 0;
  /** busy：在前景戰鬥或預編著色器，不能因為面板蓋住就停 */
  constructor(private readonly loop: Loop, private readonly busy: () => boolean, private readonly settle = SETTLE) {}
  cover(on: boolean): void { if (on !== this.covered) { this.covered = on; this.stir(); } }
  /** 換場正在備料，切出去又回來也別喚醒舊地圖。 */
  freeze(): void { this.frozen = true; this.sleep(); }
  private sleep(): void { clearTimeout(this.timer); if (this.loop.running) this.loop.sleep(); }
  /** 背景不畫。回到前景補畫一格，面板還在的話等畫面站定再停。 */
  visibility(hidden: boolean): void {
    if (this.hidden === hidden) return;
    this.hidden = hidden;
    if (hidden) this.sleep();
    else if (!this.frozen) this.stir();
  }
  /** 動一下再停：蓋著的時候場景換了、有人復名了、畫布改了大小，也要畫出來。ms 是至少再動多久，換天氣要慢慢變完才停 */
  stir(ms = this.settle): void {
    this.frozen = false;
    clearTimeout(this.timer);
    const until = this.until = Math.max(this.until, performance.now() + ms);
    if (this.hidden) return;
    // 停了多久都不補算，日夜和腳步才不會跳
    if (!this.loop.running) { this.loop.resetDelta(); this.loop.wake(); }
    if (this.covered) this.timer = setTimeout(() => { if (this.covered && !this.busy()) this.sleep(); }, until - performance.now());
  }
}
