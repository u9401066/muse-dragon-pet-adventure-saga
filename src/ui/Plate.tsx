/** 劇情插圖：分包版要等圖包下載，先留好位置，文字不會跳動 */
import { useEffect, useState } from 'react';
import { gentle } from '../../assets/gentle/mode.ts';
import { urlNow, urlOf } from './bundle.ts';

export function Plate({ src }: { src: string }) {
  // 安心顯示時，圖片來源一變就立刻卸下前一張，慢連線也不把上一頁的畫面閃給孩子看。
  return <PageImage key={gentle() ? src : ''} src={src} />;
}

function PageImage({ src }: { src: string }) {
  const [url, setUrl] = useState(() => urlNow(src)), [gone, setGone] = useState(false);
  useEffect(() => {
    let live = true;
    setGone(false); setUrl(urlNow(src));
    // 圖沒送到就不放，故事照樣能讀
    urlOf(src).then((u) => { if (live) setUrl(u); }, () => { if (live) setGone(true); });
    return () => { live = false; };
  }, [src]);
  if (gone) return null;
  // 塔門的刻痕只在布蘭認出這個字的那一頁出現，兩筆跟圖一起縮放。
  if (url && src.includes('m6-beside-the-gate--a13.')) {
    const strokes = 'M735 205 Q729 321 662 375 M725 270 Q744 337 785 355';
    return <span style={{ display: 'block', position: 'relative', marginBottom: 14 }}>
      <img className="plate" src={url} alt="雨水沖開墨，石碑上露出刻著的「人」字。" style={{ marginBottom: 0 }} />
      <svg viewBox="0 0 1080 720" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} fill="none" strokeLinecap="round">
        <path d={strokes} transform="translate(2 4)" stroke="#ffe6ba" strokeWidth="13" opacity=".5" />
        <path d={strokes} stroke="#251d19" strokeWidth="13" opacity=".88" />
      </svg>
    </span>;
  }
  return url ? <img className="plate" src={url} alt="" /> : <div className="plate wait" aria-hidden="true" />;
}
