/** 「這題怪怪的」：只記題號和日期，存在這臺裝置上，不進存檔也不上傳。家長在學習紀錄裡可以整份複製 */
const KEY = 'dragon-odd-questions', MOST = 200;
export interface Odd { id: string; at: string }
export function oddOnes(): Odd[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is Odd => typeof x?.id === 'string' && typeof x?.at === 'string') : []; } catch { return []; }
}
const put = (list: Odd[]): boolean => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MOST))); return true; } catch { return false; } };
/** 記一題；存不進去回傳 false */
export const markOdd = (id: string, at: string): boolean => put([...oddOnes().filter((x) => x.id !== id), { id, at }]);
export const clearOdd = (): boolean => put([]);
