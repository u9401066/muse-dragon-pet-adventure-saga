/**
 * 引號一層套一層時，裡外輪流用「」和『』（docs/ebook.md「引號」）。只在印出來的時候換，劇本的字不動。純函式。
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
