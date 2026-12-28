/** 測試自己撥的時鐘。Date、performance、setTimeout、Bun.sleep 全部停住，只有撥了才會往前走；機器再忙也一樣。檔案裡要有 afterAll 或 afterEach(start) */
import { jest } from 'bun:test';

/** 停住以前先留一個真的 */
const soon = setImmediate;
/** 讓 React 和已經到了的 Promise 把手上的事做完：不看時鐘，時間停住的時候也走得過去 */
export const settle = (): Promise<void> => new Promise<void>((ok) => { soon(() => ok()); });
export const stop = (): void => { jest.useFakeTimers({ now: Date.now() }); };
export const start = (): void => { jest.useRealTimers(); };
/** 一次撥過去：中途才排進來的計時，要等下一次撥 */
export const pass = async (ms: number): Promise<void> => { jest.advanceTimersByTime(ms); await settle(); };
/** 一小步一小步撥，每一步都讓後面的事接著排：好幾段等待接在一起時用 */
export const run = async (ms: number, step = 5): Promise<void> => { await settle(); for (let t = 0; t < ms; t += step) await pass(Math.min(step, ms - t)); };
/** 撥到這件事做完為止，回傳它的結果；撥了十分鐘還沒做完，就是卡住了。不要包在 expect(…).rejects 裡：它會占住程式，時鐘撥得很慢；改用 .catch(String) */
export async function through<T>(job: Promise<T>, step = 20): Promise<T> {
  let over = false;
  job.then(() => { over = true; }, () => { over = true; });
  await settle();
  for (let t = 0; !over && t < 600_000; t += step) await pass(step);
  if (!over) throw new Error('時鐘撥了十分鐘，還是沒有做完');
  return job;
}
