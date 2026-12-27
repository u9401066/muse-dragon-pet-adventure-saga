/** 減少動態：預設跟著手機的設定，也可以在遊戲裡一律減少。和安心顯示一樣是這臺裝置的偏好，不寫進存檔 */
const KEY = 'muse-rpg-still-v1';
const read = (): boolean => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
let less = read();
const mark = () => { if (typeof document !== 'undefined') document.documentElement.toggleAttribute('data-still', less); };
mark();

/** 遊戲裡有沒有選「一律減少」 */
export const always = (): boolean => less;
/** 現在要不要減少動態。網頁、地圖、長路與戰鬥都問這裡 */
export const still = (): boolean => less || (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
/** 頁面自己捲動時要不要滑過去 */
export const glide = (): ScrollBehavior => (still() ? 'auto' : 'smooth');
export function setStill(on: boolean): boolean {
  less = on; mark();
  try { localStorage.setItem(KEY, on ? '1' : '0'); return true; } catch { return false; }
}
