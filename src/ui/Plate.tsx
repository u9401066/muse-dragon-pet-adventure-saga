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
  return url ? <img className="plate" src={url} alt="" /> : <div className="plate wait" aria-hidden="true" />;
}
