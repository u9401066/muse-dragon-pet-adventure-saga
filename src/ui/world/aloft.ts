/** 地名和名牌往上讓開別的東西：任務的「？」、菜圃、畫面下面的按鈕。不碰畫面，兩張地圖共用 */
import type { Patch } from './link.ts';

/** 名牌讓開「？」和菜圃，最多往上這麼多（畫面像素，一張名牌再多一點）。再高就離開頭頂，像是別的東西的名字 */
const NEAR = 30;
/** 讓得比這個還多（畫面像素），那個地方已經在按鈕後面了，名字跟著淡掉 */
const FAR = 56;

/** 名牌貼近左右邊時先往內靠。人物中心離開畫面就收起，避免錯指另一個人。 */
export function tagCenter(x:number, width:number, left:number, span:number):number|null {
  const edge = width / 2 + 8;
  if (x < left || x > left + span || span < edge * 2) return null;
  return Math.max(left + edge, Math.min(x, left + span - edge));
}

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
/** 頭上的名牌移多少、多濃。marks：記號和菜圃；under：畫面下面的按鈕。讓不開記號和菜圃的，不飛上去，留在頭上淡掉，走開一步就回來 */
export function perch(name: Patch, marks: readonly Patch[], under: readonly Patch[]): { lift: number; alpha: number } {
  const own = under.length ? aloft(name, under) : 0, lift = marks.length ? aloft(name, [...marks, ...under]) : own;
  return lift - own > NEAR ? { lift: own, alpha: 0 } : { lift, alpha: fading(own) };
}
