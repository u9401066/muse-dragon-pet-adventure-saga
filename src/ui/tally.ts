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
const right = (s: SaveData): number => Object.values(s.progress.subjects).reduce((n, p) => n + p.correct, 0);

/** 每做一個動作叫一次，自己認得是不是答題。同一本書裡再答一次不算：看過解說了。現場出的題，同一種技能、同一個難度合起來算 */
export function tally(before: SaveData, a: GameAction, { save, refused }: Result): void {
  if (refused || (a.type !== 'answer' && a.type !== 'hand' && a.type !== 'dictate') || (a.type === 'answer' && a.strike)) return;
  if (before.progress.seen[a.id] || before.progress.wrongBook.includes(a.id)) return;
  const all = tallied(), id = kinOf(a.id), [n, ok] = all[id] ?? [0, 0];
  all[id] = [n + 1, ok + (right(save) > right(before) ? 1 : 0)];
  // 太多時，先放掉每次都答對的
  const ids = Object.keys(all);
  if (ids.length > MOST) delete all[ids.find((k) => k !== id && all[k]![0] === all[k]![1]) ?? ids[0]!];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* 沒地方記就算了，不影響答題 */ }
}
/** 答對率最低的在前面。只答過一次的不可靠，往中間拉：錯三次的排在錯一次的前面 */
export const hardest = (all: Tally, most = 30): { id: string; n: number; ok: number }[] =>
  Object.entries(all).filter(([, [n, ok]]) => ok < n).map(([id, [n, ok]]) => ({ id, n, ok })).sort((a, b) => (a.ok + 1) / (a.n + 2) - (b.ok + 1) / (b.n + 2) || b.n - a.n).slice(0, most);
