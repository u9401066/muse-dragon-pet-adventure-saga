/** 每秒畫幾格（FPS）。平常不顯示；網址加 ?debug=1，或在設定頁點版號五下才出現。複製回報時一定帶著。只記在這臺裝置，不進存檔 */
import { useSyncExternalStore } from 'react';

const KEY = 'show-fps', TAPS = 5, SOON = 1500;
const asked = (): boolean => { try { return new URLSearchParams(location.search).has('debug') || localStorage.getItem(KEY) === '1'; } catch { return false; } };
let shown = asked(), latest = 0, taps = 0, before = -Infinity;
const heard = new Set<() => void>();
export const gauge = {
  get shown() { return shown; },
  /** 最近一次量到的 FPS；還沒進地圖是 0 */
  get fps() { return latest; },
  note: (fps: number) => { latest = Math.round(fps); },
  /** 回報裡的那一行 */
  line: () => (latest ? `FPS：${latest}` : 'FPS：還沒量到'),
  /** 點一下版號。連點五下就切換，停太久從頭數；有切換才回傳 true */
  tap(now: number): boolean {
    taps = now - before <= SOON ? taps + 1 : 1; before = now;
    if (taps < TAPS) return false;
    taps = 0; shown = !shown;
    try { if (shown) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* 記不住，這次開著照樣有效 */ }
    heard.forEach((f) => f());
    return true;
  },
};
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
export const useGauge = (): boolean => useSyncExternalStore(listen, () => shown, () => shown);
