/** 文章中的釋詞只解釋上下文。只有核過義項的詞，才另列共用的詞義。 */
export type Term = { word: string; meaning: string };
export const keyOf = (s: string) => s.trim().normalize('NFC').toLowerCase();
export const englishWord = (s: string) => /^[a-z]+(?:[ ’'-]+[a-z]+)*$/i.test(s);
export function termsIn(terms: readonly Term[]) {
  const byWord = new Map(terms.map(t => [keyOf(t.word), t]));
  if (byWord.has('pair') && !byWord.has('pairs')) byWord.set('pairs', byWord.get('pair')!);
  const words = [...byWord.keys()].filter(Boolean).sort((a, b) => b.length - a.length).map(w => {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return englishWord(w) ? `\\b${escaped}\\b` : escaped;
  });
  const re = words.length ? new RegExp(`(${words.join('|')})`, 'iu') : null;
  return (text: string) => (re ? text.split(re) : [text]).map((part, i) => ({ part, term: i % 2 ? byWord.get(keyOf(part)) : undefined }));
}

export function references(word: string, book: string) {
  const q = encodeURIComponent(word);
  if (englishWord(word)) return [{ url: 'https://www.merriam-webster.com/dictionary/' + q, name: '查韋氏英語辭典' }];
  const entry = (short: boolean) => ({
    url: 'https://dict.' + (short ? 'concised' : 'revised') + '.moe.edu.tw/search.jsp?word=' + q,
    name: short ? '教育部《國語辭典簡編本》' : '教育部《重編國語辭典修訂本》',
  });
  return book.includes('簡') ? [entry(true), entry(false)] : book.includes('重') ? [entry(false)] : [entry(true), entry(false)];
}
