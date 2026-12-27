/** 故事讀到哪裡：記下進度、從上次停下的地方接著讀，一卷讀完就翻到下一卷。畫面在 Telling.tsx */
import { useEffect, useState } from 'react';
import { placeOf } from '../engine/retell.ts';
import { playable } from '../engine/trigger.ts';
import type { Aims } from './aims.ts';
import { quests, scriptOf } from './content.ts';
import type { Overlay } from './flow.ts';
import { bankOf, needPacks, zonePacks } from './packs.ts';
import type { Notice } from './useNotice.ts';
import type { Shelf } from './useShelf.ts';

type Grade = 3 | 4 | 5 | 6 | 7;
type Reader = { shelf: Shelf; notice: Notice; aims: Aims | null; free: boolean; /** 大地圖上站在哪裡 */ place: string | undefined; show: (o: Overlay | null) => void };

export function useStory({ shelf: { book, act, refresh }, notice: { ready, hush }, aims, free, place, show }: Reader) {
  /** 剛在哪一站聽完一則 */
  const [heard, setHeard] = useState<string | null>(null);
  /** again：走完以後再走的那一次，和現在的結果分開記 */
  const stand = (id: string, again?: true) => { const s = book.current!.save.progress.story[id]; return (again ? s?.again : s) ?? { beat: 0, at: null, ending: null }; };
  const keep = (id: string, next: string | null, beat?: number, turns?: readonly string[], again?: true) =>
    act({ type: 'story', chapter: id, beat: beat ?? stand(id, again).beat, at: next, turns, again });
  /** 從上次停下的地方接著走這份劇本的目前一段。走完的不會再演，除非指定要翻到哪一格 */
  const resume = (id: string, at?: string, again?: true): Overlay | null => {
    const s = stand(id, again), spot = placeOf(scriptOf(id), s, at ?? s.at);
    if (!again && at === undefined && !playable(s as { beat: number; at: string | null; ending?: string | null })) return null;
    // 段數照存檔原來的數記，進度才接得下去
    return spot && { kind: 'story', script: id, beat: s.beat, ...spot, again };
  };
  /** 從手札再走一次：一段接一段讀下去，不必走回原來的地方 */
  const rerun = (id: string) => ready(() => needPacks(zonePacks(quests.find((q) => q.questId === id)!.zone)), () => {
    if (!book.current!.save.progress.story[id]?.again) keep(id, null, 0, [], true);
    show(resume(id, undefined, true));
  });
  /** 翻到下一卷：先把那一份題庫與書庫拿來，慢了也不擋故事 */
  const regrade = (g: Grade) => { act({ type: 'grade', grade: g }); void needPacks([bankOf(g)]).then(refresh, (e: unknown) => console.warn('題庫稍後再下載', e)); };

  const unread = aims?.unread, turnPage = aims?.turn;
  // 一卷讀完，翻到下一卷：對手和文章都跟著難一點。設定裡隨時改得回來
  useEffect(() => { if (free && !unread && turnPage) regrade(turnPage as Grade); }, [free, unread, turnPage]);
  useEffect(() => { if (free && unread) { hush(); show({ kind: 'part', part: unread }); } }, [free, unread]);
  // 剛聽完一則，先離開這一站，下次再來才會遇到回訪的故事
  useEffect(() => { if (heard && place !== heard) setHeard(null); }, [heard, place]);
  return { heard, setHeard, stand, keep, resume, rerun, regrade };
}
export type Story = ReturnType<typeof useStory>;
