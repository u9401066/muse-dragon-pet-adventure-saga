import { paintPause } from './paintPause.ts';

/** 換場前的繪圖與上傳，一次最多連續做這麼久。一格是 16 毫秒，留一半給走路與畫面 */
export const BUDGET = 7;
/** 手機慢到一格都要好幾十毫秒時，一次做長一點，免得大半時間都在等畫面；但不超過這麼久 */
export const MOST = 32;

/**
 * 把一串小工作分成好幾次做完：做滿 budget 毫秒就讓出主執行緒，舊畫面照常動。
 * 讓出去多久，下一次就做差不多久（介於 budget 與 MOST），慢的手機不會因為分段而多等一倍。
 * 每做一項都先問 live：換了目的地就停手，不留半成品的工作在背後跑。回傳有沒有做完。
 * 讓出用的是 paintPause，不等下一格，所以分頁切到背景也做得完。
 */
export async function inSlices(work: Iterator<unknown>, live: () => boolean = () => true,
  { budget = BUDGET, pause = paintPause, clock = () => performance.now() } = {}): Promise<boolean> {
  let start = clock(), room = budget;
  while (live()) {
    if (work.next().done) return true;
    const now = clock();
    if (now - start < room) continue;
    await pause();
    start = clock(); room = Math.max(budget, Math.min(MOST, start - now));
  }
  return false;
}

let dot: CanvasRenderingContext2D | null | undefined;
/** 瀏覽器會先把筆畫記著，等到投影或上傳貼圖那一刻才一口氣畫完。先抄一個像素，讓它現在就畫；不讀回，也不改原畫布 */
export function flush(sheet: CanvasImageSource): void {
  if (dot === undefined) {
    const el = document.createElement('canvas'); el.width = el.height = 1;
    dot = el.getContext('2d');
  }
  if (!dot) return;
  dot.drawImage(sheet, 0, 0, 1, 1, 0, 0, 1, 1);
  dot.clearRect(0, 0, 1, 1);
}
