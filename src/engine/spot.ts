/**
 * 答案在文章的哪一段附近：讀錯一次以後，「再讀一次文章」直接翻到那裡（docs/reading.md）。
 * 解說裡引用的句子和原文相同，就用那一句找；找不到，挑字最像的一段；都不像就不指。只指到段落。
 */
interface Asked { prompt: string; choices: readonly string[]; answer: number; explanation: string }

/** 標點、空白和大小寫不同也算同一句 */
const bare = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** 引號裡的字；中間用刪節號省略的，拆成前後兩句 */
const quotes = (s: string): string[] => [...s.matchAll(/「([^「」]+)」|『([^『』]+)』|“([^”]+)”|"([^"]+)"/g)].flatMap((m) => (m[1] ?? m[2] ?? m[3] ?? m[4]!).split(/…+|\.{3}/)).map(bare);
/** 五個字以上的引用一定算；三、四個字的，要整篇只有一段出現才算，太短的到處都有 */
const LONG = 5, SHORT = 3;
/** 字最像的一段，至少要有這麼多成的字對得上 */
const ALIKE = 0.3;

const pairs = (s: string): Set<string> => new Set(Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2)));

/** 第幾段，從 0 起算；沒有把握就是 undefined */
export function spotOf(text: string, { prompt, choices, answer, explanation }: Asked): number | undefined {
  const paras = text.split('\n\n').map(bare);
  if (paras.length < 2) return undefined;
  // 引用好幾句時，看哪一段對得上最多字；一樣多就取前面的
  const best = (score: readonly number[]): number | undefined => { const most = Math.max(...score); return most > 0 ? score.indexOf(most) : undefined; };
  const quoted = (from: string): number | undefined => {
    const said = quotes(from).filter((s) => s.length >= LONG || (s.length >= SHORT && paras.filter((p) => p.includes(s)).length === 1));
    return best(paras.map((p) => said.reduce((n, s) => n + (p.includes(s) ? s.length : 0), 0)));
  };
  const found = quoted(explanation) ?? quoted(prompt);
  if (found !== undefined) return found;
  const clue = pairs(bare(`${prompt}${choices[answer]}`)), why = pairs(bare(explanation));
  const all = new Set([...clue, ...why]), like = paras.map((p) => { const mine = pairs(p); return [...all].filter((x) => mine.has(x)).length / all.size; });
  return Math.max(...like) >= ALIKE ? best(like) : undefined;
}
