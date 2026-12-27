/**
 * 讀錯一次以後，「再讀一次文章」直接翻到哪一段（docs/reading.md）。只指到段落。
 * 解說引用的句子和原文相同，就用那一句找；找不到，挑字最像的一段。這兩種才可以說「答案在這一段附近」。
 * 只有題目引用的句子對得到時，那裡常常只是出處，答案在別段，所以 by 是 asked，畫面不可以說答案在這裡。都不像就不指。
 */
interface Asked { prompt: string; choices: readonly string[]; answer: number; explanation: string }
/** at：第幾段，從 0 起算 */
export interface Spot { at: number; by: 'answer' | 'asked' }

/** 標點、空白和大小寫不同也算同一句 */
const bare = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const QUOTE = /「([^「」]+)」|『([^『』]+)』|“([^”]+)”|"([^"]+)"/g;
/** 引號裡的字；中間用刪節號省略的，拆成前後兩句 */
const quotes = (s: string): string[] => [...s.matchAll(QUOTE)].flatMap((m) => (m[1] ?? m[2] ?? m[3] ?? m[4]!).split(/…+|\.{3}/)).map(bare);
/** 五個字以上的引用一定算；三、四個字的，要整篇只有一段出現才算，太短的到處都有 */
const LONG = 5, SHORT = 3;
/** 字最像的一段，至少要有這麼多成的字對得上 */
const ALIKE = 0.3;
/** 解說引用的那一段幾乎沒有答案的字（不到 FAINT），別段卻有一半以上（CLEAR），就不能只聽引用的 */
const FAINT = 0.2, CLEAR = 0.5;

const pairs = (s: string): Set<string> => new Set(Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2)));
/** 這些字有幾成在這一段裡 */
const share = (of: ReadonlySet<string>, para: string): number => { const mine = pairs(para); return of.size ? [...of].filter((x) => mine.has(x)).length / of.size : 0; };

/** 沒有把握就是 undefined */
export function spotOf(text: string, { prompt, choices, answer, explanation }: Asked): Spot | undefined {
  const raw = text.split('\n\n'), paras = raw.map(bare), right = choices[answer]!;
  if (paras.length < 2) return undefined;
  // 引用好幾句時，看哪一段對得上最多字；一樣多就取前面的
  const best = (score: readonly number[]): number | undefined => { const most = Math.max(...score); return most > 0 ? score.indexOf(most) : undefined; };
  const quoted = (from: string): number | undefined => {
    const said = quotes(from).filter((s) => s.length >= LONG || (s.length >= SHORT && paras.filter((p) => p.includes(s)).length === 1));
    return best(paras.map((p) => said.reduce((n, s) => n + (p.includes(s) ? s.length : 0), 0)));
  };
  const why = quoted(explanation);
  if (why !== undefined) {
    // 信開頭的「費茲爵士：」剛好是答案的字，卻不是答案在的地方
    const has = paras.map((p, i) => (/^.{1,12}[：:]$/.test(raw[i]!) ? 0 : share(pairs(bare(right)), p))), other = best(has);
    if (other === undefined || has[why]! >= FAINT || has[other]! < CLEAR) return { at: why, by: 'answer' };
    // 兩段緊接著，從前面那一段看起，兩段都看得到；隔得遠就不指
    return Math.abs(other - why) === 1 ? { at: Math.min(other, why), by: 'answer' } : undefined;
  }
  // 題目引用的句子只是出處，不算進「像不像」
  const clue = new Set([...pairs(bare(`${prompt.replace(QUOTE, ' ')}${right}`)), ...pairs(bare(explanation))]), like = paras.map((p) => share(clue, p));
  if (Math.max(...like) >= ALIKE) return { at: best(like)!, by: 'answer' };
  const said = quoted(prompt);
  return said === undefined ? undefined : { at: said, by: 'asked' };
}
