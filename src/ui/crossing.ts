/** 換地圖一次只走一趟。備料要一點時間，這段時間按鈕都還按得到：
 * 再按同一個地方，沿用同一趟；改去別的地方，前一趟作廢，備好了也不換場。畫面在 world/index.ts */

/** 先備好內容與圖再繼續（useNotice.ts） */
type Ready = (job: () => Promise<unknown>, then: () => void, abandon?: () => void, signal?: AbortSignal) => void;
/** 這一趟還算不算數 */
export type Live = () => boolean;

export class Crossing {
  private trip: AbortController | null = null;
  /** 正在備料的那一趟要去哪裡 */
  private to: string | null = null;
  private quit: () => void = () => {};
  /** drop：前一趟備到一半的東西收掉，遮幕掀開 */
  constructor(private drop: () => void) {}
  /** 不去了：遇敵、回封面，或是改去別的地方 */
  cancel(): void {
    const old = this.trip;
    this.trip = null;
    old?.abort(); // 出錯後查版本或等重試時，to 已清空，提示也要收掉。
    if (this.to === null) return;
    this.to = null; this.quit(); this.drop();
  }
  go(to: string, ready: Ready, prepare: (live: Live) => Promise<unknown>, then: () => void): void {
    if (this.to === to) return;
    this.cancel();
    const mine = this.trip = new AbortController();
    const live = () => mine === this.trip;
    ready(() => {
      this.to = to;
      // 作廢的那一趟馬上算完，等待的紙條才不會一直掛著
      const over = new Promise<void>((ok) => { this.quit = ok; });
      return Promise.race([over, prepare(live).catch((e: unknown) => {
        if (!live()) return;
        this.to = null;
        throw e;
      })]);
    }, () => {
      if (!live()) return;
      this.to = null;
      then();
    }, () => { if (live()) this.cancel(); }, mine.signal);
  }
}

/** 出發那一刻的樣子 */
export interface Stand { spot: string; zone: unknown; book: unknown; page: unknown }
/** 備料的時候遇敵、打開了別的面板或換了存檔，就留在原地 */
export const unmoved = (was: Stand, now: Stand): boolean =>
  now.spot === was.spot && now.zone === was.zone && now.book === was.book && (!now.page || now.page === was.page);
