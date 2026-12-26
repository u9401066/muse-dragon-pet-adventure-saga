/** 自然和社會的動手題：排出步驟或先後、兩欄配對。內容是人工確認過的資料表與知識卡 */
import { knowledge } from '../content/knowledge.ts';
import { paired, ranked, type HandMake, type HandSkill } from './hands-core.ts';
import { EVENTS5, PAIRS3, PAIRS5, STEPS3, STEPS5, VAGUE, VILLAGE3, type Pairs } from './hands-lines.ts';

type Lore = 'science' | 'social';

/** 每次取相連的 size 步 */
const steps = (rows: readonly string[], size: number): HandMake => {
  const pool = rows.map((row) => { const [unitId, ask, list, why] = row.split('|') as [string, string, string, string]; return { unitId, ask, list: list.split('/'), why }; }).filter((x) => x.list.length >= size);
  return (r) => { const x = r.of(pool), from = r.n(0, x.list.length - size); return ranked(r, x.ask, x.list.slice(from, from + size), x.why, { unitId: x.unitId }); };
};
const history = (size: number): HandMake => (r) => {
  const set = r.mix(EVENTS5).slice(0, size).sort().map((row) => row.split('|') as [string, string, string]);
  return ranked(r, '臺灣歷史上的這幾件事，從最早排到最晚。', set.map(([, , what]) => what), set.map(([, when, what]) => `${when}：${what}`).join('。') + '。', { unitId: 'social-III-history', note: set.map(([, when]) => when) });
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

const skills = (subject: Lore, grade: 3 | 5, home: string): HandSkill[] => {
  const rows = (grade === 3 ? STEPS3 : STEPS5)[subject], groups = (grade === 3 ? PAIRS3 : PAIRS5)[subject], extra = subject === 'social' ? (grade === 3 ? [village] : [history(4)]) : [];
  return [
    { id: 'order', unitId: home, name: '排出先後', make: { 1: [steps(rows, 3)], 2: [steps(rows, 4), ...extra], 3: [steps(rows, 5), ...(extra.length && grade === 5 ? [history(5)] : [])] } },
    { id: 'match', unitId: home, name: '兩欄配對', make: { 1: [pairs(groups, 3)], 2: [pairs(groups, 4)], 3: [cards(subject, grade)] } },
  ];
};
export const SCIENCE3 = skills('science', 3, 'science-II-matter'), SCIENCE5 = skills('science', 5, 'science-III-life');
export const SOCIAL3 = skills('social', 3, 'social-II-community'), SOCIAL5 = skills('social', 5, 'social-III-taiwan-geo');
