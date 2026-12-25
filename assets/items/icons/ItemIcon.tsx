/** 一般網址與單檔版同步顯示，分包版下載期間或失敗時沿用墨線圖。 */
import { SurfaceImage } from './SurfaceImage.tsx';
import { useEffect, useState } from 'react';
import type { Item } from '../../../src/content/schema.ts';
import { urlNow, urlOf } from '../../../src/ui/bundle.ts';
import { iconOf, slotIcon } from '../../../src/ui/item-art.ts';

export function ItemIcon({ item, alt = '', className }: { item: Item; alt?: string; className?: string }) {
  const src = iconOf(item);
  const ink = slotIcon(item.kind === 'gear' ? item.slot : item.kind === 'tool' ? item.use : item.kind);
  const [loaded, setLoaded] = useState<{ src: string; url: string }>();
  useEffect(() => {
    if (urlNow(src)) return;
    let live = true;
    void urlOf(src).then(url => {
      if (live) setLoaded({ src, url });
    }, () => { /* 下次進入時重新下載 */ });
    return () => { live = false; };
  }, [src]);
  const url = urlNow(src) ?? (loaded?.src === src ? loaded.url : ink);
  if (item.kind === 'gear' && url !== ink) {
    return <SurfaceImage key={item.id} id={item.id} className={className ?? ''} src={url} alt={alt} fallback={ink} />;
  }
  return <img className={className} src={url} alt={alt}
    onError={e => { if (e.currentTarget.src !== ink) e.currentTarget.src = ink; }} />;
}
