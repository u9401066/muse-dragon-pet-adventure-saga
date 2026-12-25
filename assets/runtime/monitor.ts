import { media } from './media.ts';
import { roadImages } from './road.ts';

/** 只有驗收用網址才打開統計，留在裝置上，不上傳也不碰存檔。 */
export function watchMedia(fps: number) {
  if (typeof window === 'undefined' || !new URLSearchParams(window.location.search).has('assetStats')) return;
  const monitor = window as Window & { museAssetStats?: () => unknown };
  monitor.museAssetStats = () => ({ fps, ...media.snapshot(), lastRoad: roadImages.snapshot() });
  return () => { delete monitor.museAssetStats; };
}
