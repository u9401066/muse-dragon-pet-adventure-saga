/** 野外的對手多強，輸了去哪裡，營火旁有什麼幫忙 */
import type { Pt } from './land.ts';
import { TUNE } from './tune.ts';

export interface Haven { id: string; at: Pt; /** 去過了 */ visited: boolean; /** 有港，船靠得進來 */ port?: boolean }
export type Rest = { to: 'town'; id: string } | { to: 'camp'; /** 在甲板上點燈 */ deck: boolean };

/** 離去過的城鎮直線 30 單位（7.5 公里）以內就回城，更遠原地開營火。在船上只找有港的 */
export function restAt(at: Pt, towns: readonly Haven[], atSea = false): Rest {
  let best: Haven | null = null, d = TUNE.haven;
  for (const t of towns) {
    if (!t.visited || (atSea && !t.port)) continue;
    const e = Math.hypot(t.at[0] - at[0], t.at[1] - at[1]);
    if (e <= d) { best = t; d = e; }
  }
  return best ? { to: 'town', id: best.id } : { to: 'camp', deck: atSea };
}
/** 看懂一題、餘燼、請夥伴擋第一擊、沙漏放慢、先找小一點的練、今天先別讓牠們過來 */
export type Aid = 'review' | 'ember' | 'ally' | 'slow' | 'small' | 'truce';
/** 連輸幾場，營火旁多了什麼。都由孩子自己選，不偷偷變簡單。沒有答錯的題就沒有「看懂一題」 */
export const aids = (streak: number, missed: boolean): Aid[] => [
  ...(missed ? ['review' as const] : []), 'ember',
  ...(streak >= 2 ? (['ally', 'slow', 'small'] as const) : []),
  ...(streak >= 3 ? (['truce'] as const) : []),
];

export interface Fitted { level: number; hp: number; power: number; maxDifficulty: 1 | 2 | 3 }
/** 野外那一隻有多強：開打時複製一份改，不動 foes.json。named 只數故事和鎮上喚回的種類；easy 是孩子選了「小一點的」 */
export function fitted(foe: { level: number; hp: number; power: number }, grade: number, named: number, easy = false): Fitted {
  const { trained, usual, grown, small, least } = TUNE.might, old = named >= trained, cap = easy ? (old ? small : least) : old ? grown : usual;
  return { level: Math.min(foe.level, grade), hp: Math.min(foe.hp, cap.hp), power: Math.min(foe.power, cap.power), maxDifficulty: easy && !old ? 1 : old && !easy ? 3 : 2 };
}
