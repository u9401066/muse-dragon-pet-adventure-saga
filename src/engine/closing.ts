/** 三個都能結束的地方（docs/ending-program.md 第 4、5 項）。先選哪一樣、讀完哪幾條，都從走過的岔路推算，存檔不另外記。龍巢也用這一份 */
import type { SaveData } from '../save/types.ts';

export type Road = 'recopy' | 'unbind' | 'margin';
/** 桌子在哪一幕、哪一格；pick 是拿起來以後的第一格，close 是讀完可以闔書的那一頁 */
export const TABLE = { quest: 'm7-nine-oclock', at: 'z01', coda: 'm7-pick-up-the-pen',
  roads: { recopy: { pick: 'r01', close: 'y08', back: 'z08' }, unbind: { pick: 'u01', close: 'y18', back: 'z18' }, margin: { pick: 'w01', close: null, back: null } } } as const;
const ROADS = Object.keys(TABLE.roads) as Road[];
type P = Pick<SaveData['progress'], 'story'>;

/** 走過的岔路裡，依序拿起了哪幾樣 */
const picks = (p: P): Road[] => (p.story[TABLE.quest]?.turns ?? []).flatMap((t) => ROADS.filter((r) => t.startsWith(`${TABLE.roads[r].pick}/`)));
/** 停在「把書闔上」那一頁：這本書算讀完了，不再催他回桌邊 */
export const shutOn = (p: P): Road | undefined => { const s = p.story[TABLE.quest]; return s && !s.ending ? ROADS.find((r) => s.at !== null && s.at === TABLE.roads[r].close) : undefined; };
/** 先選了哪一樣、確實讀完哪幾條。沒有紀錄就是不知道，不猜 */
export function closings(p: P): { first: Road | undefined; read: Road[]; /** 一百年後那一幕讀完了 */ coda: boolean } {
  const s = p.story[TABLE.quest], all = picks(p), last = all.at(-1), coda = !!p.story[TABLE.coda]?.ending;
  const ended = (r: Road, latest: boolean) => { const { close, back } = TABLE.roads[r]; return close === null ? coda : !latest || !s?.at || ([close, back, TABLE.at] as string[]).includes(s.at); };
  return { first: all[0], coda, read: ROADS.filter((r) => all.some((x, i) => x === r && ended(r, i === all.length - 1 && x === last))) };
}
/** 回桌邊時從哪一格開始：上次重讀到一半，就接著那裡 */
export const tableAt = (p: P): string => p.story[TABLE.quest]?.at ?? TABLE.at;
