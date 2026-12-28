/**
 * 野外一碰到就換成題目，手指常常還在點地圖。第一下只用來開始，不算作答。
 * 前一下點的是地圖，不是按鈕，全遊戲的防連點（steady-tap.ts）管不到這裡。
 */

/** 畫面換上來以後，這麼久以內點到的都不算（毫秒） */
export const SETTLE = 600;
/** 兩下隔不到這麼久，就是還在亂點；剛開始以後的第二下也不算 */
export const RUSH = 400;
/** 一直亂點也不會等超過這麼久，免得孩子以為壞掉了 */
export const LONGEST = 2500;

/** wait 不算；start 看好了，開始；pass 照平常。shown：畫面換上來的時間 */
export function firstTap(shown: number): (at: number) => 'wait' | 'start' | 'pass' {
  let last = -Infinity, begun: number | null = null;
  return (at) => {
    const rush = at - last < RUSH;
    last = at;
    if (begun !== null) return at - begun < RUSH ? 'wait' : 'pass';
    if (at - shown < SETTLE || (rush && at - shown < LONGEST)) return 'wait';
    begun = at;
    return 'start';
  };
}
