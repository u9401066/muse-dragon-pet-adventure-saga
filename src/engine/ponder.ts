/** 想一想：哪幾則可以翻開、該看哪一頁、幼龍現在會不會說話（docs/reflect.md）。孩子寫的字不經過這裡 */
import type { Ponder, PonderPage } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { absent } from './company.ts';

type Progress = Pick<SaveData['progress'], 'story' | 'flags'>;
export interface Pondering { id: string; thread: string; page: PonderPage }

const read = (x: Ponder, p: Progress) => x.from.every((id) => p.story[id]?.ending);
const pageOf = (x: Ponder, p: Progress) => x.pages.find((page) => !page.if || p.flags.includes(page.if))!;
/** 對應的故事都讀完才有，照傳進來的先後。沒有旗標的舊存檔看最後一頁 */
export const ponderings = (list: readonly Ponder[], p: Progress): Pondering[] =>
  list.filter((x) => read(x, p)).map((x) => ({ id: x.id, thread: x.thread, page: pageOf(x, p) }));

/** 給別卷並排、龍巢和 Muse 看的：只說讀過哪一件事、走的是哪一邊，不說孩子有沒有寫、寫了什麼 */
export interface ReadEvent { id: string; thread: string; grade: number; /** 走的那一邊的旗標；只有一種經過，或舊存檔沒有記，就是 null */ branch: string | null }
export const readEvents = (list: readonly Ponder[], p: Progress): ReadEvent[] =>
  list.filter((x) => read(x, p)).map((x) => ({ id: x.id, thread: x.thread, grade: x.grade, branch: pageOf(x, p).if ?? null }));

/** 尾聲：從第一句到讀完，主角是另一個孩子 */
const TAIL = 'm7-pick-up-the-pen';
/** 幼龍在身邊才開口：離隊的時候、尾聲換了主角的時候都不說話 */
export const dragonSpeaks = (p: Pick<Progress, 'story'>): boolean => !absent('dragon', p) && !(p.story[TAIL] && !p.story[TAIL].ending);
