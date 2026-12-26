/**
 * 孩子寫在「想一想」的字：只留在這臺裝置，一本書一份。
 * 不進 SaveData、不送動作、不印到 console；存檔、同步、學習紀錄都不可以引用這個檔案（tests/ponder.smoke.ts 會查）。
 */
export interface Thought { /** 寫下的時間 */ at: string; text: string }
interface Sheet { kept: Thought[]; /** 寫到一半的字 */ draft?: string }
type Sheets = Record<string, Sheet>;

export const LONGEST = 400;
const key = (book: string) => `dragon-book-thoughts-${book}`;
const load = (book: string): Sheets => { try { return JSON.parse((book && localStorage.getItem(key(book))) || '{}') as Sheets | null ?? {}; } catch { return {}; } };
/** 存不進去時回傳 false，畫面要老實說 */
const store = (book: string, all: Sheets): boolean => { try { if (!book) return false; localStorage.setItem(key(book), JSON.stringify(all)); return true; } catch { return false; } };

export const thoughts = {
  /** 照寫下的先後 */
  of: (book: string, id: string): Thought[] => load(book)[id]?.kept ?? [],
  draft: (book: string, id: string): string => load(book)[id]?.draft ?? '',
  /** 還沒按「寫好了」就離開，字也不會不見 */
  hold(book: string, id: string, text: string): void {
    const all = load(book);
    store(book, { ...all, [id]: { kept: all[id]?.kept ?? [], ...(text ? { draft: text } : {}) } });
  },
  /** 接在後面，從前寫的不動。空白的不留 */
  keep(book: string, id: string, text: string, now: Date = new Date()): boolean {
    const all = load(book), words = text.trim().slice(0, LONGEST), kept = all[id]?.kept ?? [];
    return words ? store(book, { ...all, [id]: { kept: [...kept, { at: now.toISOString(), text: words }] } }) : false;
  },
  /** 整本書刪掉時一起丟掉 */
  forget(book: string): void { try { if (book) localStorage.removeItem(key(book)); } catch { /* 本來就沒有 */ } },
};
