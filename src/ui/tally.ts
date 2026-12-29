/**
 * 每一題第一次答，對了幾次（docs/difficulty.md 第 7 節）：用來找出太難、或答案標錯的題。
 * 存檔推不出來：答錯的題補對以後就從錯題本拿掉，看不出當初錯過。所以另外記在這臺裝置，不進存檔、匯出檔和家長報告，也不上傳；只有檢查面板（Peek.tsx）看得到。
 */
import { kinOf } from '../engine/study.ts';
import type { GameAction, Result } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';

/** 最多記幾種題，大約 150 KB；存檔也放在同一個地方，不可以把它擠滿 */
export const KEY = 'dragon-tally', MOST = 3000;
/** 第一次答的次數、其中答對幾次 */
export type Tally = Record<string, [n: number, ok: number]>;
export function tallied(): Tally {
  try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, r]) => Array.isArray(r) && r.length === 2 && r.every(Number.isInteger))) as Tally : {}; } catch { return {}; }
}
/** 每一本書第一次就答錯過哪些題。到「寫錯的題」答對劃掉以後，存檔裡就沒有痕跡，再遇到會被當成第一次。答對的題存檔的 seen 記得，現場出的題不會再遇到同一題，都不必寫 */
export const MISSED = 'dragon-tally-missed', BOOKS = 4, PER_BOOK = 1000;
type Missed = Record<string, string[]>;
const missed = (): Missed => {
  try { const v: unknown = JSON.parse(localStorage.getItem(MISSED) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, r]) => Array.isArray(r))) as Missed : {}; } catch { return {}; }
};
/** 記一題，這本書排到最後；太多時先放掉最久沒用的書、最早錯的題 */
function miss(book: string, id: string): void {
  const { [book]: mine = [], ...rest } = missed(), all = [...Object.entries(rest), [book, [...mine, id].slice(-PER_BOOK)] as const].slice(-BOOKS);
  try { localStorage.setItem(MISSED, JSON.stringify(Object.fromEntries(all))); } catch { /* 沒地方記就算了 */ }
}
/** 書從架上拿掉了 */
export function forgetMissed(book: string): void {
  const { [book]: gone, ...rest } = missed();
  if (gone) try { localStorage.setItem(MISSED, JSON.stringify(rest)); } catch { /* 留著也沒關係 */ }
}
const right = (s: SaveData): number => Object.values(s.progress.subjects).reduce((n, p) => n + p.correct, 0);

/** 每做一個動作叫一次，自己認得是不是答題。同一本書裡再答一次不算：看過解說了。現場出的題，同一種技能、同一個難度合起來算 */
export function tally(before: SaveData, a: GameAction, { save, refused }: Result): void {
  if (refused || (a.type !== 'answer' && a.type !== 'hand' && a.type !== 'dictate') || (a.type === 'answer' && a.strike)) return;
  const { book } = before.sync;
  if (before.progress.seen[a.id] || before.progress.wrongBook.includes(a.id) || (book && missed()[book]?.includes(a.id))) return;
  const all = tallied(), id = kinOf(a.id), [n, ok] = all[id] ?? [0, 0], hit = right(save) > right(before);
  all[id] = [n + 1, ok + (hit ? 1 : 0)];
  if (!hit && book && id === a.id) miss(book, a.id);
  // 太多時，先放掉每次都答對的
  const ids = Object.keys(all);
  if (ids.length > MOST) delete all[ids.find((k) => k !== id && all[k]![0] === all[k]![1]) ?? ids[0]!];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* 沒地方記就算了，不影響答題 */ }
}
/** 答對率最低的在前面。只答過一次的不可靠，往中間拉：錯三次的排在錯一次的前面 */
export const hardest = (all: Tally, most = 30): { id: string; n: number; ok: number }[] =>
  Object.entries(all).filter(([, [n, ok]]) => ok < n).map(([id, [n, ok]]) => ({ id, n, ok })).sort((a, b) => (a.ok + 1) / (a.n + 2) - (b.ok + 1) / (b.n + 2) || b.n - a.n).slice(0, most);
