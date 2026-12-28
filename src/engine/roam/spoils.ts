/** 野外和練習給多少：兩邊的題算同一個數字，愈多愈少，但永遠不是零。故事、課業、委託的題不算進來 */
import { TUNE } from './tune.ts';

/** 今天在野外和練習的紀錄，存檔的 daily.wild。換日整份換成 fresh() */
export interface Wild {
  /** 答對幾題 */ right: number;
  /** 野外贏的，加上練習第二次起，幾場 */ wins: number;
  /** 野外連輸幾場，贏一場歸零 */ lost: number;
  /** 選了「先找小一點的練」，到贏一場為止 */ easy: boolean;
  /** 選了「先別讓牠們過來」，到自己走進下一座城鎮為止 */ calm: boolean;
}
export const fresh = (): Wild => ({ right: 0, wins: 0, lost: 0, easy: false, calm: false });

/** 答對一題。base 是平常那一題給的經驗；分數照原本的作法往下取整，至少 1 點。tired：剛進到第二段，希爾薇說一次 */
export function answered(wild: Wild, base: number): { wild: Wild; xp: number; coins: number; tired: boolean } {
  const right = wild.right + 1, tier = TUNE.xp.find((t) => right <= t.upTo)!;
  return { wild: { ...wild, right }, xp: Math.max(1, Math.floor(base * tier.share)), coins: tier.coins, tired: right === TUNE.xp[0]!.upTo + 1 };
}
/** 贏一場，回傳給多少氣息。練習那一種今天的第一次照原本的練習獎勵，不要叫這個 */
export function won(wild: Wild, from: 'road' | 'practice'): { wild: Wild; air: number } {
  const wins = wild.wins + 1, air = TUNE.air.find((t) => wins <= t.upTo)!.give;
  return { wild: from === 'road' ? { ...wild, wins, lost: 0, easy: false } : { ...wild, wins }, air };
}
/** 野外輸一場。練習輸了不算 */
export const lost = (wild: Wild): Wild => ({ ...wild, lost: wild.lost + 1 });
/** 自己走進一座城鎮：「先別讓牠們過來」到這裡為止 */
export const inTown = (wild: Wild): Wild => (wild.calm ? { ...wild, calm: false } : wild);
