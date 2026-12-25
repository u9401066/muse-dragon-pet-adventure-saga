/** 同一個人共用同一張臉。劇情保留半身立繪，閒聊、旅伴和商店用小圖。 */
import { useEffect, useState } from 'react';
import { urlNow, urlOf } from './bundle.ts';
import { avatarOf, portraitOf } from './art.ts';

export function Face({ code, name, expr, large = false }: {
  code: string; name: string; expr?: string | undefined; large?: boolean;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const portrait = portraitOf(code, expr), avatar = avatarOf(code);
  const src = [portrait, avatar].find(url => url && !failed.includes(url));
  // 圖包下載期間若切換說話者，不讓前一個人的臉留在畫面上。
  const [, refresh] = useState(0);
  const url = src && urlNow(src);
  useEffect(() => {
    if (!src || url) return;
    let live = true;
    urlOf(src).then(() => { if (live) refresh(n => n + 1); },
      () => { if (live) setFailed(old => [...old, src]); });
    return () => { live = false; };
  }, [src, url]);
  // 圖還沒到齊或離線缺檔時，顯示姓名首字，避免借到別人的臉。
  const full = large && url && src === portrait;
  const style = full ? `portrait ${code}` : 'face';
  return <span className={style} role="img" aria-label={name}>
    {src && url ? <img key={src} src={url} alt="" className={!full && src === portrait ? 'bust' : undefined}
      onError={() => setFailed(old => [...old, src])} /> : [...name][0]}
  </span>;
}
