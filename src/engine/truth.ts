/** 「真的有這種事」：哪幾條看得到、網站叫什麼名字（docs/truth.md）。純函式，資料由畫面傳進來，才不會跟著首頁一起下載 */
import type { Truth } from '../content/truth.ts';
import { finished } from './library.ts';

interface Told { story: Readonly<Record<string, { ending: string | null }>>; seen: Readonly<Record<string, number>>; wrongBook: readonly string[]; flags: readonly string[] }
type Books = readonly Parameters<typeof finished>[0][];
/** after 寫的是書庫短文（r5-006）就回傳年級，其他的回傳 null */
export const bookGrade = (after: string): number | null => { const g = /^[a-z](\d)-\d+$/.exec(after)?.[1]; return g ? Number(g) : null; };
/** 讀到了沒有：劇本走完、短文讀完，或名字石排好（stone:book）。沒讀到的只說還有幾條，連標題都不給 */
export const open = ({ after }: Pick<Truth, 'after'>, p: Told | null, books: Books): boolean => {
  if (!p) return false;
  if (after.startsWith('stone:')) return p.flags.includes(after);
  if (bookGrade(after) === null) return !!p.story[after]?.ending;
  const book = books.find((b) => b.readingId === after);
  return !!book && finished(book, p);
};
/** 要先下載哪幾個年級的書庫，才知道短文讀完了沒有。沒翻開過的不必 */
export const booksFor = (all: readonly Truth[], p: Told): number[] => {
  const begun = [...Object.keys(p.seen), ...p.wrongBook];
  return [...new Set(all.flatMap(({ after }) => { const g = bookGrade(after); return g !== null && begun.some((id) => id.startsWith(`read-${after}-`)) ? [g] : []; }))];
};
export function shelf(all: readonly Truth[], p: Told | null, everything: boolean, books: Books): { grade: number; list: Truth[]; left: number }[] {
  return [3, 4, 5, 6, 7].map((grade) => {
    const mine = all.filter((t) => t.grade === grade), list = everything ? mine : mine.filter((t) => open(t, p, books));
    return { grade, list, left: mine.length - list.length };
  });
}

export type Sites = Readonly<Record<string, Readonly<Record<string, string>>>>;
export interface Site { name: string; host: string; /** 不是中文的網站才寫 */ lang?: string }
/** 網域 → 看得懂的名字。子網域沒有登記，就一層一層往上找。同一個網站有幾種語言時，登記到路徑（hko.gov.hk/en），愈長的愈先 */
export function siteOf(url: string, sites: Sites): Site | null {
  const { hostname, pathname } = new URL(url), host = hostname.replace(/^www\./, ''), parts = pathname.split('/').filter(Boolean);
  for (let h = host; h.includes('.'); h = h.slice(h.indexOf('.') + 1))
    for (let n = parts.length; n >= 0; n--) for (const [lang, names] of Object.entries(sites)) { const name = names[[h, ...parts.slice(0, n)].join('/')]; if (name) return { name, host, ...(lang !== '中文' && { lang }) }; }
  return null;
}
/** 網址裡看得出來的頁面名稱：維基的條目、臺語辭典查的字。維基中文條目的網址常常是簡體字，不拿來用 */
function pageOf(url: string): string | null {
  const { hostname, pathname, searchParams } = new URL(url);
  if (/^en\.wik\w+\.org$/.test(hostname)) return decodeURIComponent(pathname.replace(/^\/wiki\//, '')).replaceAll('_', ' ');
  return searchParams.get('tsha');
}
/** 同一份清單裡有兩個以上同一個名字的，後面補一小段才分得出來；只有一個的是空字串 */
export function tails(urls: readonly string[], sites: Sites): string[] {
  const called = urls.map((u) => { const s = siteOf(u, sites); return s ? `${s.name} ${s.lang}` : u; }), pages = urls.map(pageOf);
  return urls.map((_, i) => {
    const same = called.flatMap((c, j) => (c === called[i] ? [j] : []));
    if (same.length < 2) return '';
    const names = same.map((j) => pages[j]);
    return names.every(Boolean) && new Set(names).size === names.length ? pages[i]! : `之${'一二三四五六七八九十'[same.indexOf(i)]}`;
  });
}
