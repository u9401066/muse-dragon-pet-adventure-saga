import { media } from './media.ts';
import { roadImages } from './road.ts';

// 不將場景或材質存進歷史紀錄；只在開啟資源統計時掛上當前畫面的讀取函式。
let kingdom: (() => unknown) | undefined;
export function trackKingdom(read: () => unknown) {
  if (typeof window === 'undefined' || !new URLSearchParams(window.location.search).has('assetStats')) return;
  kingdom = read;
  return () => { if (kingdom === read) kingdom = undefined; };
}

/** 只有驗收用網址才打開統計，留在裝置上，不上傳也不碰存檔。 */
export function watchMedia(fps: number) {
  if (typeof window === 'undefined' || !new URLSearchParams(window.location.search).has('assetStats')) return;
  const monitor = window as Window & { museAssetStats?: () => unknown };
  monitor.museAssetStats = () => ({ fps, ...media.snapshot(), lastRoad: roadImages.snapshot(), kingdom: kingdom?.() });
  return () => { delete monitor.museAssetStats; };
}

/** 手機驗收可從 console 查近 900 幀。只在查詢時排序，隱藏分頁的時間不計。 */
export function frameSummary(values: Float64Array) {
  const a = values.filter(ms => ms > 0).sort();
  const at = (q: number) => Math.round((a[Math.ceil(q * a.length) - 1] ?? 0) * 10) / 10;
  return { samples: a.length, p95ms: at(.95), p99ms: at(.99), worstMs: at(1),
    // 留半毫秒給瀏覽器時間戳的量化誤差，正常兩幀 (33.33 ms) 不算超時。
    over33ms: a.reduce((n, ms) => n + Number(ms > 33.5), 0),
    over50ms: a.reduce((n, ms) => n + Number(ms > 50.5), 0),
    over100ms: a.reduce((n, ms) => n + Number(ms > 100.5), 0) };
}

export function watchFrames() {
  const asked = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
  // debug 是檢查面板（src/ui/Peek.tsx），也要看畫格
  if (!asked?.has('frameStats') && !asked?.has('debug')) return;
  const monitor = window as Window & { museFrameStats?: (reset?: boolean) => ReturnType<typeof frameSummary> };
  const samples = new Float64Array(900);
  let last: number | null = null, next = 0, id = 0;
  const visibility = () => { last = null; };
  const tick = (now: number) => {
    if (!document.hidden) {
      if (last !== null) samples[next++ % samples.length] = now - last;
      last = now;
    }
    id = requestAnimationFrame(tick);
  };
  monitor.museFrameStats = reset => {
    const stats = frameSummary(samples);
    if (reset) { samples.fill(0); last = null; next = 0; }
    return stats;
  };
  document.addEventListener('visibilitychange', visibility);
  id = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(id);
    document.removeEventListener('visibilitychange', visibility);
    delete monitor.museFrameStats;
  };
}
