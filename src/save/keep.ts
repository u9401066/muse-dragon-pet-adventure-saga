/** 舊存檔留哪幾份：純規則，不碰瀏覽器（存放在 src/ui/vault.ts，說明在 docs/save-vault.md） */
import type { DragonStage } from './types.ts';

export interface Kept { /** 哪一本 */ book: string; /** 那天最後一次存檔的時間 */ at: string; level: number; stage: DragonStage; /** 那時候還沒遇見小龍；以前留的沒有記 */ unmet?: boolean; place: string; /** packSave 的文字 */ text: string }

/** 每一本留最近玩過的幾天 */
export const DAYS = 5;
/** 刪掉的書再留多久 */
export const REST = 30;

const day = (at: string) => new Date(Date.parse(at) + 8 * 3_600_000).toISOString().slice(0, 10);
/** 同一本、同一天只留一份，後面的蓋掉前面的 */
export const keyOf = (k: Pick<Kept, 'book' | 'at'>): string => `${k.book}/${day(k.at)}`;

/** 放得太久的：同一本第六天以前的，還有三十天沒動過的書。at 比現在還晚（時鐘調過）也當成新的 */
export function stale(all: readonly Pick<Kept, 'book' | 'at'>[], now: Date, live: readonly string[] = []): string[] {
  const books = new Map<string, Pick<Kept, 'book' | 'at'>[]>();
  for (const k of all) books.set(k.book, [...books.get(k.book) ?? [], k]);
  return [...books].flatMap(([book, list]) => {
    const sorted = [...list].sort((a, b) => b.at.localeCompare(a.at));
    const gone = !live.includes(book) && now.getTime() - Date.parse(sorted[0]!.at) > REST * 86_400_000;
    return sorted.slice(gone ? 0 : DAYS).map(keyOf);
  });
}
