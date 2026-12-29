/** 排版：劇本的字不動，只在印出來的時候處理。純函式 */

/** 燈語簿用小黑點隔開字，中間沒有空格。讓它在點和下一個字之間換行，字和點都不會從中間切開 */
export const dotted = (text: string): string => text.replace(/●(?=[A-Za-z])/g, '●\u200b');
/** 用一長排全形空格推到右邊的署名：回傳去掉空格的字。整句話不算，那是表格裡的一欄 */
export const signer = (line: string): string | undefined => /^　{8,}([^　。，？！][^。，？！]{0,17})$/.exec(line)?.[1];

/**
 * 引號一層套一層時，裡外輪流用「」和『』（docs/ebook.md「引號」）。
 */
const walk = (text: string, carry: boolean): string | null => {
  const open: string[] = [];
  let out = '', fresh = true;
  for (const c of text) {
    if (c === '「' || c === '『') {
      const last = open.at(-1);
      if (carry && fresh && last) out += last;
      else { const mark = last === '「' ? '『' : last === '『' ? '「' : c; open.push(mark); out += mark; }
    } else if (c === '」' || c === '』') {
      const mark = open.pop();
      if (!mark) return null;
      out += mark === '「' ? '」' : '』';
    } else out += c;
    fresh = c === '\n' || (fresh && /\s/.test(c));
  }
  return open.length ? null : out;
};
/**
 * 一個人連說好幾段，每段開頭會再寫一次上引號，最後一段才關：那不算多一層，先照這樣讀；
 * 讀不通才當成一段段各自開關。兩種都對不起來（故意寫到一半的字條）就照原樣，不要越改越亂。
 */
export const nested = (text: string): string => walk(text, true) ?? walk(text, false) ?? text;
