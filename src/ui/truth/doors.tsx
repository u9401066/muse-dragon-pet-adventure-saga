/** 「真的有這種事」的門口：整頁和小註的來源都是按了才下載（docs/truth.md） */
import { lazy, Suspense, useState } from 'react';
import { again } from '../../../assets/runtime/steady.ts';
import type Book from './Book.tsx';

/** 誰在看：child 只看得到讀過的，parent 看得到全部 */
export type Reader = 'child' | 'parent';
let Pages: typeof Book | null = null;
export const openTruth = async (): Promise<void> => { Pages ??= (await again(() => import('./Book.tsx'))).default; };
export const Truth = (props: Parameters<typeof Book>[0]) => Pages && <Pages {...props} />;

const List = lazy(() => again(() => import('./Sources.tsx')).then((m) => ({ default: m.Sources })));
/** 小註底下的「這是真的嗎？」 */
export function AskReal({ urls }: { urls: readonly string[] }) {
  const [on, set] = useState(false);
  return <div className="askreal"><button type="button" className="quiet small" aria-expanded={on} onClick={() => set(!on)}>這是真的嗎？</button>
    {on && <Suspense fallback={<span role="status">正在找…</span>}><List list={urls.map((url) => ({ url }))} lead="這張小註寫的是真的世界的事，是從下面這些地方查來的。" /></Suspense>}</div>;
}
