/** 「真的有這種事」的門口：整頁和小註的來源都是按了才下載（docs/truth.md） */
import { type RefObject, useEffect, useRef, useState } from 'react';
import { again } from '../../../assets/runtime/steady.ts';
import { fetched } from '../fetched.tsx';
import type Book from './Book.tsx';

/** 誰在看：child 只看得到讀過的，parent 看得到全部 */
export type Reader = 'child' | 'parent';
let Pages: typeof Book | null = null;
export const openTruth = async (): Promise<void> => { Pages ??= (await again(() => import('./Book.tsx'))).default; };
export const Truth = (props: Parameters<typeof Book>[0]) => Pages && <Pages {...props} />;

type Asked = { urls: readonly string[]; box: RefObject<HTMLElement | null> };
/** 清單下載好、排出來了，才把整塊捲進畫面 */
function Arrived({ at }: { at: RefObject<HTMLElement | null> }) { useEffect(() => { at.current?.scrollIntoView({ block: 'nearest' }); }, [at]); return null; }
const List = fetched(() => import('./Sources.tsx').then(({ Sources }) => ({ urls, box }: Asked) => <>
  <Sources list={urls.map((url) => ({ url }))} lead="這張小註寫的是真的世界的事，是從下面這些地方查來的。" /><Arrived at={box} /></>), '正在找…');
/** 小註底下的「這是真的嗎？」 */
export function AskReal({ urls }: { urls: readonly string[] }) {
  const [on, set] = useState(false), box = useRef<HTMLDivElement>(null);
  return <div className="askreal" ref={box}><button type="button" className="quiet small" aria-expanded={on} onClick={() => set(!on)}>這是真的嗎？</button>
    {on && <List urls={urls} box={box} />}</div>;
}

/** 辭典與小註共用離站確認。打開完整查詢後才需要外站清單。 */
export const References = fetched(() => import('./Sources.tsx').then(m => m.Sources), '正在找…');
