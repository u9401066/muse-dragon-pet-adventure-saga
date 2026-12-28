/** 地名和名牌往上讓開別的東西：任務的「？」、菜圃、畫面下面的按鈕。不碰畫面，兩張地圖共用 */
import type { Patch } from './link.ts';

/** 讓得比這個還多（畫面像素），那個地方已經在按鈕後面了，名字跟著淡掉 */
const FAR = 56;

/** 要往上移多少才不疊到。讓開一個又碰到下一個就再讓；不會往下，下面是人和屋頂 */
export function aloft(name: Patch, others: Iterable<Patch>, gap = 3): number {
  const beside = [...others].filter((o) => o.left < name.right + gap && o.right > name.left - gap), tall = name.bottom - name.top;
  let top = name.top;
  for (let i = 0; i < beside.length; i++) {
    const hit = beside.find((o) => o.top < top + tall + gap && o.bottom + gap > top);
    if (!hit) break;
    top = hit.top - gap - tall;
  }
  return name.top - top;
}
/** 躲按鈕躲得太遠就淡掉：1 是照常，0 是看不見 */
export const fading = (lift: number): number => 1 - Math.max(0, Math.min(1, (lift - FAR) / 24));
