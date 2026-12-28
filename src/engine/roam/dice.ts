/** 亂數由種子和「第幾個、哪一條路」算出來，不看先後，所以同一天同一個地方永遠一樣，也能重播 */
export type Key = string | number;
export type Dice = (...keys: Key[]) => number;

/** 種子由呼叫端給：存檔的編號＋今天的真實日期。每次回 0 以上、不到 1 的數 */
export function diceOf(seed: string): Dice {
  let base = 2166136261;
  for (let i = 0; i < seed.length; i++) base = Math.imul(base ^ seed.charCodeAt(i), 16777619);
  return (...keys) => {
    let h = base;
    for (const key of keys) {
      const s = `|${key}`;
      for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    }
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
}
/** 照份量抽一個。roll 是 0 到 1 */
export function pick<T>(list: readonly (readonly [T, number])[], roll: number): T | undefined {
  let left = roll * list.reduce((sum, [, n]) => sum + n, 0);
  for (const [item, n] of list) if ((left -= n) < 0) return item;
  return list.at(-1)?.[0];
}
