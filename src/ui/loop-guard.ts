/**
 * 遊戲迴圈的保護。Phaser 先畫完一格才排下一格，中途出一次錯就永遠停住，切出去再回來也救不回。
 * 包住 game.loop 的 callback：單次出錯跳過這一格；短時間一直出錯才放棄，交給出錯頁。不引用 Phaser，可以單獨測。
 */
import { noteMishap } from './mishaps.ts';

/** 三秒內錯了這麼多格，就是畫不下去了 */
const MOST = 20, WITHIN = 3000;
export interface Loop { callback: (time: number, delta: number) => void }

/** lost：只叫一次。之後不再畫，等孩子重新打開 */
export function guardLoop(loop: Loop, lost: () => void, clock: () => number = () => performance.now()): void {
  let draw = loop.callback, missed: number[] = [], over = false;
  const safe: Loop['callback'] = (time, delta) => {
    if (over) return;
    try { draw(time, delta); } catch (e) {
      const now = clock();
      missed = [...missed.filter((t) => now - t < WITHIN), now];
      if (missed.length === 1) console.error('有一格沒畫成，跳過去', e);
      noteMishap('地圖', e);
      if (missed.length >= MOST) { over = true; lost(); }
    }
  };
  // 遊戲可能晚一點才把真正的畫法放進來；不管先後，都從這裡經過
  Object.defineProperty(loop, 'callback', { configurable: true, get: () => safe, set: (next: Loop['callback']) => { draw = next; } });
}
