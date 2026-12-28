/**
 * 任務列寫的「第幾天」和日期，要和故事一樣。〈第六支路標不見了〉寫過「雨下到第九天了」，故事裡只有八天，0.7.4 才改。
 * 寫了「第幾天」的都登記在 data/quest-days.tsv：任務、第幾段（或簡介）、任務寫的、故事在哪一頁、那一頁的原句。
 * 原句不必也寫「第幾天」：寫「昨天、明天、隔天」算差一天；兩頁兩句用「｜」分開，寫日期的照日期算差幾天。
 */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

interface Page { text?: string; entry?: string }
interface Script { questId?: string; story?: string; note?: string; beats?: { at: string; objective: string }[]; nodes?: Record<string, Page> }
const read = (path: string): Script => JSON.parse(readFileSync(`src/content/${path}`, 'utf-8')) as Script;
/** 任務（主線第一幕寫在地圖那一份）和它的故事 */
const all = new Map([...['quests/*.json', 'maps/*.json'].flatMap((g) => [...new Glob(g).scanSync('src/content')])].map(read).filter((d) => d.beats).map((d) => [d.questId ?? d.story!, { ...d, nodes: d.nodes ?? read(`story/${d.story!}.json`).nodes! }] as const));
const page = (id: string, at: string): string => { const n = all.get(id)?.nodes[at]; return n ? `${n.text ?? ''}\n${n.entry ?? ''}` : ''; };

const N = '[一二三四五六七八九十]+', DAY = new RegExp(`第(${N})(?:天|日|夜|晚|個晚上|個早上|個字)`), DATE = new RegExp(`(${N})月(${N})日`), LONG = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** 十二 → 12 */
const count = (s: string): number => { const [ten, one] = s.includes('十') ? s.split('十') as [string, string] : ['', s], digit = (c: string) => ' 一二三四五六七八九'.indexOf(c); return (s.includes('十') ? (ten ? digit(ten) : 1) * 10 : 0) + (one ? digit(one) : 0); };
const dateOf = (s: string): number | undefined => { const m = DATE.exec(s); return m ? LONG.slice(0, count(m[1]!) - 1).reduce((a, b) => a + b, 0) + count(m[2]!) : undefined; };
/** 故事的原句合起來是第幾天 */
function told(quotes: readonly string[], asked: string): number | undefined {
  const dates = quotes.map(dateOf);
  if (quotes.length === 2 && dates.every((d) => d !== undefined)) return (dates[1]! - dates[0]! + 365) % 365 + 1;
  const days = quotes.map((q) => { const m = DAY.exec(q); return m ? count(m[1]!) : /昨天|明天|隔天/.test(q) ? 2 : undefined; });
  if (days.every((d) => d !== undefined)) return days.reduce<number>((sum, d) => sum + d! - 1, 1);
  // 只有一個日期：過年第幾天就是一月幾日，不然就是事情開始的那一天
  return quotes.length === 1 && dates[0] ? /過年|新年/.test(asked) ? count(DATE.exec(quotes[0]!)![2]!) : 1 : undefined;
}
const rows = readFileSync('data/quest-days.tsv', 'utf-8').trim().split('\n').slice(1).map((l) => l.split('\t') as [id: string, part: string, said: string, pages: string, quotes: string]);
const line = (id: string, part: string): string => (part === '簡介' ? all.get(id)?.note : all.get(id)?.beats![Number(part) - 1]?.objective) ?? '';

test('任務寫的第幾天，都登記過，也和故事同一天', () => {
  const wrote = [...all].flatMap(([id, d]) => [['簡介', d.note ?? ''] as const, ...d.beats!.map((b, i) => [`${i + 1}`, b.objective] as const)].flatMap(([part, text]) => [...text.matchAll(new RegExp(DAY, 'g'))].filter((m) => !m[0].endsWith('字')).map((m) => `${id} ${part} ${m[0]}`)));
  expect(wrote.length).toBeGreaterThan(40);
  // 左邊是沒登記的，要補一行；右邊是任務已經改掉、表裡還留著的
  const listed = rows.map(([id, part, said]) => `${id} ${part} ${said}`);
  expect([wrote.filter((w) => !listed.includes(w)), listed.filter((l) => !wrote.includes(l))]).toEqual([[], []]);
  const bad = rows.flatMap(([id, part, said, pages, quotes]) => {
    const parts = quotes.split('｜'), refs = pages.split(' ');
    const lost = parts.filter((q, i) => { const ref = refs[i] ?? '', [quest, at] = ref.includes('/') ? ref.split('/') as [string, string] : [id, ref]; return !(/^第\d+段$/.test(ref) ? line(id, ref.slice(1, -1)) : page(quest, at)).includes(q); });
    if (lost.length || refs.length !== parts.length) return [`${id} ${part}：故事裡找不到「${lost.join('」「')}」`];
    const want = count(DAY.exec(said)![1]!), got = told(parts, line(id, part));
    return want === got ? [] : [`${id} ${part}：任務寫${said}，故事是第 ${got ?? '？'} 天（${quotes}）`];
  });
  expect(bad).toEqual([]);
});
test('任務寫的日期，和故事那一頁的日期一樣', () => {
  const both = [...all].flatMap(([id, d]) => d.beats!.flatMap((b, i) => { const mine = DATE.exec(b.objective)?.[0], story = [...(page(id, b.at).matchAll(new RegExp(DATE, 'g')))].map((m) => m[0]); return mine && story.length ? [{ id: `${id} ${i + 1}`, mine, story }] : []; }));
  expect(both.length).toBeGreaterThan(100);
  expect(both.filter((x) => !x.story.includes(x.mine))).toEqual([]);
});
test('edge：天數怎麼算', () => {
  expect(['九', '十', '十二', '二十', '二十一'].map(count)).toEqual([9, 10, 12, 20, 21]);
  expect([told(['雨下到第八天'], ''), told(['昨天'], ''), told(['六月三十日', '七月二日'], ''), told(['十二月三十一日', '一月一日'], ''), told(['第三天', '第二天早上'], ''), told(['一月二日'], '過年第二天'), told(['九月五日'], ''), told(['後來'], '')]).toEqual([8, 2, 3, 2, 4, 2, 1, undefined]);
});
