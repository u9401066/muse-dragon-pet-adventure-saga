/** 同一個人共用同一張臉。劇情保留半身立繪，閒聊、旅伴和商店用小圖。 */
import { useState } from 'react';
import { avatarOf, portraitOf } from './art.ts';

export function Face({ code, name, expr, large = false }: {
  code: string; name: string; expr?: string | undefined; large?: boolean;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const portrait = portraitOf(code, expr), avatar = avatarOf(code);
  const src = [portrait, avatar].find(url => url && !failed.includes(url));
  // 圖還沒到齊或離線缺檔時，顯示姓名首字，避免借到別人的臉。
  const full = large && src && src === portrait;
  const style = full ? `portrait ${code}` : 'face';
  return <span className={style} role="img" aria-label={name}>
    {src ? <img src={src} alt="" className={!full && src === portrait ? 'bust' : undefined}
      onError={() => setFailed(old => [...old, src])} /> : [...name][0]}
  </span>;
}
