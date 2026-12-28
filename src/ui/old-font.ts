/** 古字的字型還沒到、或下載不到時，手機會拿一般的字代替，篆書空格就把答案印出來了。所以先確定字型在，再畫 */
import { useEffect, useState } from 'react';

export type Ready = 'wait' | 'ok' | 'none';
/** family：game.css 裡的字型名，不需要等就給 null；text：要畫的字。沒有字型清單可以問的地方照畫 */
export function useOldFont(family: string | null, text: string): Ready {
  const fonts = family && typeof document !== 'undefined' ? document.fonts as FontFaceSet | undefined : undefined, face = `20px "${family}"`;
  const [ready, set] = useState<Ready>(() => (!fonts || fonts.check(face, text) ? 'ok' : 'wait'));
  useEffect(() => {
    if (!fonts) return set('ok');
    let on = true;
    fonts.load(face, text).then((found) => { if (on) set(found.length ? 'ok' : 'none'); }, () => { if (on) set('none'); });
    return () => { on = false; };
  }, [family, text]);
  return ready;
}
