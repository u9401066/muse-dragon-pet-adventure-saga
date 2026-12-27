/** 名字石（docs/word-stones.md）：同一個字刻過四次，把四片石頭從最早排到最晚。純函式，不碰畫面 */
import type { Stone, ZoneObject } from '../content/schema.ts';

export const STONE = 'word-stone';
export const pieced = (id: string): string => `stone:${id}`;
/** 四種寫法的名字，和看得出來的樣子，從最早到最晚 */
export const STYLES = {
  east: [['小篆', '線條一樣粗，彎彎的'], ['隸書', '又寬又扁，尾巴往上翹'], ['楷書', '方方正正，一筆一筆分開'], ['宋體', '橫的細，直的粗，有小三角']],
  sea: [['盧恩', '不是直的，就是斜的'], ['羽毛筆寫的字', '寬寬的，圓圓的'], ['黑體字母', '又窄又黑，擠在一起'], ['今天的字母', '清清楚楚，一個一個分開']],
} as const satisfies Record<Stone['line'], readonly (readonly [string, string])[]>;

export const stoneObject = (s: Stone): ZoneObject => ({ id: STONE, kind: 'clue', at: s.at, name: '名字石', sprite: 'trace-word-stone|detail-milestone', talk: ['石頭上刻著同一個字，刻了四次。'] });

/** 掉在地上的順序：每塊石頭固定一種，而且一定不是排好的 */
export function scattered(id: string): number[] {
  let seed = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const out = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { seed = (seed * 1103515245 + 12345) >>> 0; const j = (seed >>> 16) % (i + 1); [out[i], out[j]] = [out[j]!, out[i]!]; }
  // 排好的、倒過來排好的，都換掉兩片
  return Math.abs(out[0]! - out[1]!) === 1 && out.every((n, i) => i === 0 || n - out[i - 1]! === out[1]! - out[0]!) ? [out[1]!, out[0]!, out[2]!, out[3]!] : out;
}
/** 三個選項擺出來的順序；資料裡第一個是正確答案，不能照著擺 */
export const choicesOf = (s: Pick<Stone, 'id'>): number[] => scattered(s.id).filter((n) => n < 3);
/** 從最早數起，連續放對了幾片 */
export const settled = (placed: readonly number[]): number => { const n = placed.findIndex((p, i) => p !== i); return n < 0 ? placed.length : n; };
