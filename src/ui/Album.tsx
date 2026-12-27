/** 插圖回顧的翻頁：一次一張，圖下面是那時候書上寫的話 */
import { type ReactNode, useState } from 'react';
import { Plate } from './Plate.tsx';
import type { Shot } from './shots.ts';

export function Album({ shots, titleOf }: { shots: readonly Shot[]; /** 好幾件事放在一起翻的時候，寫出是哪一件 */ titleOf?: (id: string) => string }) {
  const [at, turn] = useState(0), s = shots[Math.min(at, shots.length - 1)];
  if (!s) return null;
  const key = (to: number, text: string): ReactNode => <button type="button" className="quiet small" disabled={to < 0 || to >= shots.length} onClick={() => turn(to)}>{text}</button>;
  return <figure className="album">
    <Plate src={s.src} />
    {(titleOf || s.words) && <figcaption>{titleOf && <b>{titleOf(s.id)}</b>}{s.words}</figcaption>}
    {shots.length > 1 && <div className="turn">{key(at - 1, '上一張')}<span aria-live="polite">{at + 1}／{shots.length}</span>{key(at + 1, '下一張')}</div>}
  </figure>;
}
