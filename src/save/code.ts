/** 書的代號：只存在這臺裝置的東西（想一想的字、舊存檔、上次存成檔案的日期）靠它認書 */
import type { SaveData } from './types.ts';

/** 新的代號。randomUUID 在沒有加密的網址上不能用 */
export const newCode = (): string => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** 這本書的代號。以前的存檔沒有記，就從第幾格、第幾次存、什麼時候存的算出來：還沒翻開時每次算都一樣，翻開時補上的也是這一個（book.ts）。比新的代號短，不會撞到 */
export const codeOf = (slot: number, { sync }: SaveData): string =>
  sync.book || [[slot + 1, 1], [sync.rev, 8], [Math.max(0, Date.parse(sync.updatedAt) || 0), 12]].map(([n, wide]) => n!.toString(16).padStart(wide!, '0')).join('');

/** 搬進來、拿回來的書：沒有代號，或架上已經有同一本，就換一個新的，兩本才不會混在一起 */
export const settleIn = (save: SaveData, shelf: readonly string[]): SaveData =>
  save.sync.book && !shelf.includes(save.sync.book) ? save : { ...save, sync: { ...save.sync, book: newCode() } };
