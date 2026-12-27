/** 讀完文章答一題：錯幾次就翻開解說、哪一次要記下來（docs/reading.md「答錯以後」） */

/** 答錯幾次就翻開解說，不讓孩子一個一個按到對 */
const TRIES = 2;
/** picked：照先後選過的選項 */
export function tried(picked: readonly number[], answer: number) {
  const missed = picked.filter((i) => i !== answer).length, right = picked.includes(answer);
  // 照著提示回去讀，第二次才對，也是答對
  return { missed, right, done: right || missed >= TRIES };
}
/**
 * 這一次要不要記。只有第一次選的列入學習紀錄（first）。
 * alone：從「寫錯的題」翻回來再答，第二次才答對，就只把那一條劃掉（strike），不再記一次。
 */
export const logged = (before: readonly number[], pick: number, answer: number, alone: boolean): 'first' | 'strike' | null =>
  before.length === 0 ? 'first' : alone && pick === answer ? 'strike' : null;
