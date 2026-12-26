/** 自然和社會的動手題：排出步驟或先後、兩欄配對。內容是人工確認過的資料表與知識卡 */
import { knowledge } from '../content/knowledge.ts';
import { paired, ranked, type HandMake, type HandSkill } from './hands-core.ts';
import { EVENTS5, PAIRS3, PAIRS5, STEPS3, STEPS5, VAGUE, VILLAGE3, type Pairs } from './hands-lines.ts';
import { EVENTS6, EVENTS7, PAIRS4, PAIRS6, PAIRS7, STEPS4, STEPS6, STEPS7 } from './hands-tables467.ts';

type Lore = 'science' | 'social';

/** 每次取相連的 size 步 */
const steps = (rows: readonly string[], size: number): HandMake => {
  const pool = rows.map((row) => { const [unitId, ask, list, why] = row.split('|') as [string, string, string, string]; return { unitId, ask, list: list.split('/'), why }; }).filter((x) => x.list.length >= size);
  return (r) => { const x = r.of(pool), from = r.n(0, x.list.length - size); return ranked(r, x.ask, x.list.slice(from, from + size), x.why, { unitId: x.unitId }); };
};
const history = (events: readonly string[], size: number, unitId: string, about = '臺灣歷史上'): HandMake => (r) => {
  const set = r.mix(events).slice(0, size).sort().map((row) => row.split('|') as [string, string, string]);
  return ranked(r, `${about}的這幾件事，從最早排到最晚。`, set.map(([, , what]) => what), set.map(([, when, what]) => `${when}：${what}`).join('。') + '。', { unitId, note: set.map(([, when]) => when) });
};
/** 「幾年前」數字越大越早 */
const village: HandMake = (r) => {
  const what = r.mix(VILLAGE3).slice(0, 4), years = [...new Set(Array.from({ length: 12 }, () => r.n(2, 30) * 5))].slice(0, 4).sort((a, b) => b - a);
  return years.length < 4 ? null : ranked(r, '這是一個小村子的大事，從最早排到最晚。', what.map((x, i) => `${years[i]} 年前，${x}`), '「幾年前」的數字越大，事情就發生得越早。', { unitId: 'social-II-community' });
};

const pairs = (groups: readonly Pairs[], size: number): HandMake => {
  const pool = groups.map((g) => ({ ...g, rows: g.rows.map((row) => { const [right, lefts] = row.split('=') as [string, string]; return { right, lefts: lefts.split(',') }; }) })).filter((g) => g.rows.length >= size);
  return (r) => { const g = r.of(pool); return paired(r, g.ask, r.mix(g.rows).slice(0, size).map((x) => [r.of(x.lefts), x.right] as const), g.note, g.unitId); };
};
/** 知識卡的名稱配說明 */
const cards = (subject: Lore, grade: number): HandMake => {
  const all = knowledge.find((k) => k.subject === subject && k.grade === grade)!.lost.cards.filter((c) => !VAGUE.has(c.name) && !c.why.includes(c.name));
  return (r) => { const four = r.mix(all).slice(0, 4); return paired(r, '每一句話說的是哪一個？把名稱和說明配起來。', four.map((c) => [c.name, c.why] as const), '先讀說明，找出最特別的一句，再想它的名稱。', r.of(four).unitId); };
};

/** 「民國前」的數字越大越早，「民國」的數字越大越晚 */
const republic: HandMake = (r) => {
  const before = [...new Set([r.n(1, 60), r.n(1, 60)])].map((n) => -n), after = [...new Set([r.n(1, 114), r.n(1, 114), r.n(1, 114)])], years = [...before, ...after].slice(0, 4).sort((a, b) => a - b), what = r.mix(VILLAGE3);
  return years.length < 4 ? null : ranked(r, '家鄉的大事，從最早排到最晚。', years.map((y, i) => `${y < 0 ? `民國前 ${-y}` : `民國 ${y}`} 年，${what[i]}`), '民國前的數字越大，離現在越遠；民國的數字越大，離現在越近。', { unitId: 'social-II-hometown' });
};
/** 西元前、西元、世紀放在一起排；任兩個年代都不重疊 */
const era = (size: number): HandMake => (r) => {
  const set: { from: number; to: number; text: string }[] = [];
  while (set.length < size) {
    const old = set.length < 2, century = r.n(0, 1) === 1, n = century ? r.n(1, old ? 9 : 19) : r.n(1, old ? 900 : 1990);
    const [from, to] = century ? (old ? [-n * 100, -(n - 1) * 100 - 1] : [(n - 1) * 100 + 1, n * 100]) : [old ? -n : n, old ? -n : n];
    if (set.every((x) => to < x.from || from > x.to)) set.push({ from, to, text: `西元${old ? '前' : ''} ${n} ${century ? '世紀' : '年'}` });
  }
  return ranked(r, '把這些年代從最早排到最晚。', set.sort((a, b) => a.from - b.from).map((x) => x.text), '西元前的數字越大越早，西元後的數字越大越晚。西元 3 世紀是 201 年到 300 年。', { unitId: 'social-IV-history' });
};

type Tables = readonly [steps: Readonly<Record<Lore, readonly string[]>>, groups: Readonly<Record<Lore, readonly Pairs[]>>, more: readonly [two: readonly HandMake[], three: readonly HandMake[]]];
/** more：社會科第二、第三個程度多出的先後題 */
const BY: Readonly<Record<number, Tables>> = {
  3: [STEPS3, PAIRS3, [[village], []]],
  4: [STEPS4, PAIRS4, [[republic], []]],
  5: [STEPS5, PAIRS5, [[history(EVENTS5, 4, 'social-III-history')], [history(EVENTS5, 5, 'social-III-history')]]],
  6: [STEPS6, PAIRS6, [[history(EVENTS6, 4, 'social-III-history', '臺灣和世界上')], [history(EVENTS6, 5, 'social-III-history', '臺灣和世界上')]]],
  7: [STEPS7, PAIRS7, [[history(EVENTS7, 4, 'social-IV-history'), era(4)], [history(EVENTS7, 5, 'social-IV-history'), era(5)]]],
};
const skills = (subject: Lore, grade: number, home: string): HandSkill[] => {
  const [table, groups, more] = BY[grade]!, rows = table[subject], [two, three] = subject === 'social' ? more : [[], []];
  return [
    { id: 'order', unitId: home, name: '排出先後', make: { 1: [steps(rows, 3)], 2: [steps(rows, 4), ...two], 3: [steps(rows, 5), ...three] } },
    { id: 'match', unitId: home, name: '兩欄配對', make: { 1: [pairs(groups[subject], 3)], 2: [pairs(groups[subject], 4)], 3: [cards(subject, grade)] } },
  ];
};
export const SCIENCE: Readonly<Record<number, readonly HandSkill[]>> = { 3: skills('science', 3, 'science-II-matter'), 4: skills('science', 4, 'science-II-animals'), 5: skills('science', 5, 'science-III-life'), 6: skills('science', 6, 'science-III-earth'), 7: skills('science', 7, 'science-IV-cell') };
export const SOCIAL: Readonly<Record<number, readonly HandSkill[]>> = { 3: skills('social', 3, 'social-II-community'), 4: skills('social', 4, 'social-II-hometown'), 5: skills('social', 5, 'social-III-taiwan-geo'), 6: skills('social', 6, 'social-6-world'), 7: skills('social', 7, 'social-IV-geography') };
