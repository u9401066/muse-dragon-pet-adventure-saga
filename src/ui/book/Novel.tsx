/** 電子小說的門口：閱讀器和目錄按了才下載，不讓沒有要看的人等 */
import type Reader from './Reader.tsx';
import { again } from '../../../assets/runtime/steady.ts';
import { readAll } from '../../engine/novel.ts';
import type { SaveData } from '../../save/types.ts';
import type { Slot } from '../Title.tsx';
import './book.css';

let Pages: typeof Reader | null = null;
export const openNovel = async (): Promise<void> => { Pages ??= (await again(() => import('./Reader.tsx'))).default; };
/** 讀完全書的存檔。有好幾本就用最近的那一本 */
export const finishedOf = (slots: readonly Slot[] | null): SaveData | null =>
  (slots ?? []).flatMap((s) => (s && 'save' in s && readAll(s.save.progress) ? [s.save] : [])).sort((a, b) => b.sync.updatedAt.localeCompare(a.sync.updatedAt))[0] ?? null;
export const Novel = (props: Parameters<typeof Reader>[0]) => Pages && <Pages {...props} />;
