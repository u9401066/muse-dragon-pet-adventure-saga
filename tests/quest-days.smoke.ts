/**
 * 任務列寫的「第幾天」和日期，要和故事一樣。〈第六支路標不見了〉寫過「雨下到第九天了」，故事裡只有八天，0.7.4 才改。
 * 寫了「第幾天」的都登記在 data/quest-days.tsv：任務、第幾段（或簡介）、任務寫的、故事在哪一頁、那一頁的原句。
 * 原句不必也寫「第幾天」：寫「昨天、明天、隔天」算差一天；兩頁兩句用「｜」分開，寫日期的照日期算差幾天。
 * 「雨下了九天、住了三個晚上、十一年前」這種多久的，故事任何一頁寫過一樣久就算對，不必登記；故事裡找不到一樣的才要登記，兩句以上就加起來。
 * 數字寫國字或 9、９ 都認得。只有一天、一年的不查，那多半是隨口說的。
 */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

interface Page { text?: string; entry?: string; questions?: { prompt?: string; choices?: string[]; explanation?: string }[] }
interface Script { questId?: string; story?: string; note?: string; beats?: { at: string; objective: string }[]; nodes?: Record<string, Page> }
const read = (path: string): Script => JSON.parse(readFileSync(`src/content/${path}`, 'utf-8')) as Script;
/** 任務（主線第一幕寫在地圖那一份）和它的故事 */
const all = new Map([...['quests/*.json', 'maps/*.json'].flatMap((g) => [...new Glob(g).scanSync('src/content')])].map(read).filter((d) => d.beats).map((d) => [d.questId ?? d.story!, { ...d, nodes: d.nodes ?? read(`story/${d.story!}.json`).nodes! }] as const));
const page = (id: string, at: string): string => { const n = all.get(id)?.nodes[at]; return n ? `${n.text ?? ''}\n${n.entry ?? ''}` : ''; };
/** 登記的原句也可以在那一頁的題目裡 */
const whole = (id: string, at: string): string => [page(id, at), ...(all.get(id)?.nodes[at]?.questions ?? []).flatMap((q) => [q.prompt, ...(q.choices ?? []), q.explanation])].join('\n');

const N = '(?:[一二三四五六七八九十]+|[0-9０-９]+) ?', DAY = new RegExp(`第 ?(${N})(?:天|日|夜|晚|個晚上|個夜晚|個早上|個字)`), DATE = new RegExp(`(${N})月(${N})日`), LONG = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** 多久：前面有「第、初、月」的是哪一天，不是多久 */
const SPAN = /(?<![第初月一二兩三四五六七八九十百0-9０-９]|第 )([一二兩三四五六七八九十百]+|[0-9０-９]+) ?(天|夜|晚|個晚上|個夜晚|個早上|個月|年(?!級)|週|個?(?:星期|禮拜)(?![一二三四五六日天]))/g;
/** 十二 → 12，兩百 → 200，９ → 9 */
const count = (text: string): number => { const s = text.trim().replace('兩', '二').normalize('NFKC'); if (/^\d/.test(s)) return Number(s); if (s.includes('百')) { const [most, rest] = s.split('百') as [string, string]; return count(most) * 100 + (rest ? count(rest) : 0); } const [ten, one] = s.includes('十') ? s.split('十') as [string, string] : ['', s], digit = (c: string) => ' 一二三四五六七八九'.indexOf(c); return (s.includes('十') ? (ten ? digit(ten) : 1) * 10 : 0) + (one ? digit(one) : 0); };
/** 這段話裡寫了哪幾種多久：九天、九個晚上都是 9 天，兩個星期是 14 天 */
const spans = (text: string): { said: string; n: number; unit: string }[] => [...text.matchAll(SPAN)].map((m) => { const week = /週|星期|禮拜/.test(m[2]!), n = count(m[1]!) * (week ? 7 : 1); return { said: m[0], n, unit: /年|月/.exec(m[2]!)?.[0] ?? '天' }; });
const dateOf = (s: string): number | undefined => { const m = DATE.exec(s); return m ? LONG.slice(0, count(m[1]!) - 1).reduce((a, b) => a + b, 0) + count(m[2]!) : undefined; };
/** 故事的原句合起來是第幾天 */
function told(quotes: readonly string[], asked: string): number | undefined {
  const dates = quotes.map(dateOf);
  if (quotes.length === 2 && dates.every((d) => d !== undefined)) return (dates[1]! - dates[0]! + 365) % 365 + 1;
  const days = quotes.map((q) => { const m = DAY.exec(q); return m ? count(m[1]!) : /昨天|明天|隔天/.test(q) ? 2 : undefined; });
  if (days.every((d) => d !== undefined)) return days.reduce<number>((sum, d) => sum + d! - 1, 1);
  const [long] = spans(asked);
  if (long) { const sum = quotes.flatMap(spans).filter((x) => x.unit === long.unit).reduce((n, x) => n + x.n, 0); return sum || undefined; }
  // 只有一個日期：過年第幾天就是一月幾日，不然就是事情開始的那一天
  return quotes.length === 1 && dates[0] ? /過年|新年/.test(asked) ? count(DATE.exec(quotes[0]!)![2]!) : 1 : undefined;
}
const rows = readFileSync('data/quest-days.tsv', 'utf-8').trim().split('\n').slice(1).map((l) => l.split('\t') as [id: string, part: string, said: string, pages: string, quotes: string]);
const line = (id: string, part: string): string => (part === '簡介' ? all.get(id)?.note : all.get(id)?.beats![Number(part) - 1]?.objective) ?? '';

/** 任務的簡介和每一段 */
const parts = [...all].flatMap(([id, d]) => [['簡介', d.note ?? ''] as const, ...d.beats!.map((b, i) => [`${i + 1}`, b.objective] as const)].map(([part, text]) => ({ id, part, text, story: spans(Object.keys(d.nodes).map((at) => page(id, at)).join('\n')) })));
test('任務寫的第幾天、一共多久，都和故事一樣；故事裡找不到的要登記', () => {
  const long = parts.flatMap((p) => spans(p.text).filter((x) => x.n > 1).map((x) => ({ ...p, ...x })));
  expect(long.length).toBeGreaterThan(100);
  const wrote = [...parts.flatMap(({ id, part, text }) => [...text.matchAll(new RegExp(DAY, 'g'))].filter((m) => !m[0].endsWith('字')).map((m) => `${id} ${part} ${m[0]}`)), ...long.filter((x) => !x.story.some((y) => y.n === x.n && y.unit === x.unit)).map((x) => `${x.id} ${x.part} ${x.said}`)];
  expect(wrote.length).toBeGreaterThan(40);
  // 左邊是沒登記的，要補一行；右邊是任務已經改掉、表裡還留著的
  const listed = rows.map(([id, part, said]) => `${id} ${part} ${said}`);
  expect([wrote.filter((w) => !listed.includes(w)), listed.filter((l) => !wrote.includes(l))]).toEqual([[], []]);
  const bad = rows.flatMap(([id, part, said, pages, quotes]) => {
    const parts = quotes.split('｜'), refs = pages.split(' ');
    const lost = parts.filter((q, i) => { const ref = refs[i] ?? '', [quest, at] = ref.includes('/') ? ref.split('/') as [string, string] : [id, ref]; return !(/^第\d+段$/.test(ref) ? line(id, ref.slice(1, -1)) : whole(quest, at)).includes(q); });
    if (lost.length || refs.length !== parts.length) return [`${id} ${part}：故事裡找不到「${lost.join('」「')}」`];
    const day = DAY.exec(said), want = day ? count(day[1]!) : spans(said)[0]!.n, got = told(parts, day ? line(id, part) : said);
    return want === got ? [] : [`${id} ${part}：任務寫${said}，故事是${day ? '第 ' : ' '}${got ?? '？'}（${quotes}）`];
  });
  expect(bad).toEqual([]);
});
test('任務寫的日期，和故事那一頁的日期一樣', () => {
  const both = [...all].flatMap(([id, d]) => d.beats!.flatMap((b, i) => { const mine = DATE.exec(b.objective)?.[0], story = [...(page(id, b.at).matchAll(new RegExp(DATE, 'g')))].map((m) => m[0]); return mine && story.length ? [{ id: `${id} ${i + 1}`, mine, story }] : []; }));
  expect(both.length).toBeGreaterThan(100);
  expect(both.filter((x) => !x.story.includes(x.mine))).toEqual([]);
});
test('edge：天數怎麼算', () => {
  expect(['九', '十', '十二', '二十', '二十一', '兩', '一百二十', '9', '１２', '9 '].map(count)).toEqual([9, 10, 12, 20, 21, 2, 120, 9, 12, 9]);
  expect(['第9天', '第 ９ 天', '第九個夜晚'].map((t) => count(DAY.exec(t)?.[1] ?? '0'))).toEqual([9, 9, 9]);
  const long = (t: string) => spans(t).map((x) => `${x.n}${x.unit}`);
  expect([long('雨下了九天'), long('下了 9 天雨'), long('三天三夜沒睡'), long('兩個星期'), long('十一年前，住了兩個月')]).toEqual([['9天'], ['9天'], ['3天', '3天'], ['14天'], ['11年', '2月']]);
  expect(['第十二天', '初九晚上', '九月五日', '三年級', '六個星期三的湯', '那幾天'].flatMap(long)).toEqual([]);
  expect([told(['一年以後就該拿掉的，慢了十年'], '十一年'), told(['第二天輪到妳了吧'], '兩天'), told(['三個月'], '兩天')]).toEqual([11, 2, undefined]);
  expect([told(['雨下到第八天'], ''), told(['昨天'], ''), told(['六月三十日', '七月二日'], ''), told(['十二月三十一日', '一月一日'], ''), told(['第三天', '第二天早上'], ''), told(['一月二日'], '過年第二天'), told(['九月五日'], ''), told(['後來'], '')]).toEqual([8, 2, 3, 2, 4, 2, 1, undefined]);
});
