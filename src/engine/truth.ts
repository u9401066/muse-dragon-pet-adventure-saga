/** 「真的有這種事」：哪幾條看得到、網站叫什麼名字（docs/truth.md）。純函式，資料由畫面傳進來，才不會跟著首頁一起下載 */
import type { Truth } from '../content/schema.ts';

type Told = { story: Readonly<Record<string, { ending: string | null }>> };
/** 讀到了沒有。沒讀到的只說還有幾條，連標題都不給 */
export const open = (t: Pick<Truth, 'after'>, p: Told | null): boolean => !!p?.story[t.after]?.ending;
export function shelf(all: readonly Truth[], p: Told | null, everything: boolean): { grade: number; list: Truth[]; left: number }[] {
  return [3, 4, 5, 6, 7].map((grade) => {
    const mine = all.filter((t) => t.grade === grade), list = everything ? mine : mine.filter((t) => open(t, p));
    return { grade, list, left: mine.length - list.length };
  });
}

export type Sites = Readonly<Record<string, Readonly<Record<string, string>>>>;
export interface Site { name: string; host: string; /** 不是中文的網站才寫 */ lang?: string }
/** 網域 → 看得懂的名字。子網域沒有登記，就一層一層往上找 */
export function siteOf(url: string, sites: Sites): Site | null {
  const host = new URL(url).hostname.replace(/^www\./, '');
  for (let h = host; h.includes('.'); h = h.slice(h.indexOf('.') + 1))
    for (const [lang, names] of Object.entries(sites)) { const name = names[h]; if (name) return { name, host, ...(lang !== '中文' && { lang }) }; }
  return null;
}
