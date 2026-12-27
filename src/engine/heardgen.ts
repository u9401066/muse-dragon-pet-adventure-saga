/**
 * 「聽過的海語會回來」：孩子讀過的劇本裡，挑過的英文句子變成題目（docs/practice.md）。純函式。
 * 句子、挖空的字與另外三個字都是人工逐句看過的清單（src/content/heard），這裡只負責挑句條件、組題與還原題號。
 * 清單抄了原句並記下出處；劇本的英文改掉之後，那一句就自動停用。
 */
import type { HeardLine, HeardWord, Question } from '../content/schema.ts';
import type { Difficulty } from './battle.ts';
import { arrange, rng, type Rng } from './mathgen-core.ts';

/** 1 填空、2 看海語選意思、3 看中文選海語、4 聽一句選意思、5 排字 */
export type HeardKind = 1 | 2 | 3 | 4 | 5;
const LEVEL: Readonly<Record<HeardKind, Difficulty>> = { 1: 1, 2: 2, 3: 2, 4: 2, 5: 3 };
const KINDS: Readonly<Record<Difficulty, readonly HeardKind[]>> = { 1: [1], 2: [2, 3, 4], 3: [5] };
/** 題目記在哪個單元、哪幾條課綱（data/curriculum.json）。要加一個年級：這裡加一行，再放 src/content/heard/g<年級>.json */
const FILED: Readonly<Record<number, { unitId: string; codes: readonly string[] }>> = {
  3: { unitId: 'english-II-basics', codes: ['Ac-II-3', 'B-II-1'] },
  4: { unitId: 'english-II-sentences', codes: ['Ac-II-3', 'B-II-1'] },
  5: { unitId: 'english-III-dialogue', codes: ['Ac-III-4', 'D-III-3'] },
  6: { unitId: 'english-III-dialogue', codes: ['Ac-III-4', 'D-III-3'] },
  7: { unitId: 'english-IV-grammar', codes: ['Ac-IV-4', 'Ad-IV-1'] },
};

/** 句子裡可以出現的名字，都是孩子在同一份劇本裡已經認識的人 */
const PEOPLE = new Set(['Teacher', 'Dad', 'Sylvie', 'Finn', 'Martha', 'Tilly', 'Hank', 'Harold', 'Jamie', 'Dorn', 'Garo', 'Luca', 'Arno', 'Gowen', 'Suna', 'Thomas', 'Tully', 'Hagen',
  'Mom', 'Nico', 'Las', 'Barken', 'Nora', 'Edd', 'Mori', 'Torben', 'Mira', 'Glenn', 'Elaine', 'Rhodes', 'Maree', 'Cyrus', 'Locke', 'Sean', 'Joanna', 'Elsa', 'Leah', 'Rose', 'Tina', 'Linnie']);
const bare = (w: string): string => w.replace(/[.,!?]/g, '').replace(/'s$/, '');
const words = (en: string): string[] => en.slice(0, -1).split(' ');
const whole = (w: string): RegExp => new RegExp(`(^|[^\\w-])${w}(?![\\w-])`);
/** 把句子裡整個的字換掉（連字號算同一個字） */
const swap = (en: string, w: string, to: string): string => en.replace(whole(w), (_, before: string) => before + to);

/** 一句可以拿來出題的條件：一個完整的句子、3–12 個字、沒有引號和刪節號、沒有陌生的名字；中文不長，也是一句 */
export function quotable(en: string, zh: string): boolean {
  const list = en.split(' ');
  return /^[A-Z][^.!?"“”…:;]*[.!?]$/.test(en) && list.length >= 3 && list.length <= 12
    && list.slice(1).every((w) => !/^[A-Z]/.test(w) || /^I('\w+)?[,.!?]?$/.test(w) || PEOPLE.has(bare(w)))
    && zh.length <= 32 && /^[^。！？]+[。！？]$/.test(zh) && !/[A-Za-z]/.test(zh);
}
/** 這個字在這一句裡要換成的中文；多半就是字義本身 */
const inLine = ([, gloss, said]: HeardWord): string => said ?? gloss;
/** 清單自己有沒有寫錯：挖空的字剛好出現一次、中文裡找得到、四個字和四個意思都不同、排錯的字序都真的不一樣 */
export function flaws(l: HeardLine): string[] {
  const four = [l.w, ...l.x], n = words(l.en).length, bad: string[] = [];
  if (!quotable(l.en, l.zh)) bad.push('句子不合條件');
  if (l.en.split(whole(l.w[0])).length !== 3) bad.push('挖空的字要剛好出現一次');
  if (!l.zh.includes(inLine(l.w))) bad.push('中文裡找不到這個字的意思');
  if (new Set(four.map(([en]) => en.toLowerCase())).size < 4 || new Set(four.map(([, zh]) => zh)).size < 4 || new Set(four.map(inLine)).size < 4) bad.push('四個字有重複');
  if (l.o && new Set([l.en, ...l.o.map((o) => ordered(l.en, o))]).size < 4) bad.push('排字的四種排法有重複');
  if (l.o?.some((o) => [...o.slice(2)].map((c) => parseInt(c, 36)).sort((a, b) => a - b).join() !== Array.from({ length: n }, (_, i) => i).join())) bad.push('字序沒有剛好用完每一個字');
  return bad;
}
/** 劇本那一格現在的英文裡還有這一句，才拿來出題 */
export const alive = (l: HeardLine, en: string | undefined): boolean => !!en?.includes(l.en);

/** 換掉一個字的英文句子與中文意思 */
const swapEn = (l: HeardLine, to: HeardWord): string => swap(l.en, l.w[0], to[0]);
const swapZh = (l: HeardLine, to: HeardWord): string => l.zh.split(inLine(l.w)).join(inLine(to));
/** 照字序排出來的句子；換到前面的字改大寫，讓開頭的大小寫不會洩漏答案 */
function ordered(en: string, code: string): string {
  const list = words(en), out = [...code.slice(2)].map((c) => { const i = parseInt(c, 36), w = list[i] ?? ''; return i === 0 && !PEOPLE.has(bare(w)) && !/^I\b/.test(w) ? w.toLowerCase() : w; }).join(' ');
  return out[0]!.toUpperCase() + out.slice(1) + en.at(-1);
}
/** 排錯的字序為什麼不對。第一碼是哪一種錯，第二碼是放錯的那個字 */
function misplaced(en: string, code: string): string {
  const list = words(en).map((w, i) => (i === 0 && !PEOPLE.has(bare(w)) && !/^I\b/.test(w) ? w.toLowerCase() : w)), i = parseInt(code[1]!, 36), w = list[i]!, next = list[i + 1] ?? '', prev = list[i - 1] ?? '';
  switch (code[0]) {
    case 'v': return `先說做什麼，${w} 要放在 ${next} 前面`;
    case 's': return `先說是誰，再說做什麼，${w} 要放在 ${prev} 後面`;
    case 'n': case 'b': return `${w} 要放在 ${prev} 後面`;
    case 'q': return `問句裡 ${w} 要放在 ${next} 前面`;
    default: return `${w} 要放在 ${next} 前面`;
  }
}

/** 誰在哪一份劇本裡說的 */
export interface Told { /** 旁白是 null */ who: string | null; title: string }
const source = (t: Told): string => (t.who === null ? `這句海語，你在〈${t.title}〉裡讀過。` : `這句海語，是${t.who}在〈${t.title}〉裡說的。`);
const gloss = (l: HeardLine): string => `${l.w[0]} 是「${l.w[1]}」。${l.x.map(([en, zh]) => `${en} 是「${zh}」`).join('，')}。`;

const ID = /^english-g(\d)-gen-heard-([123])-(\d{3,6})$/;
export const heardId = (grade: number, l: HeardLine, kind: HeardKind): string => `english-g${grade}-gen-heard-${LEVEL[kind]}-${`${l.n * 10 + kind}`.padStart(3, '0')}`;
/** 由題號看出是清單的第幾句、哪一種問法；不是這種題目回傳 undefined */
export function heardRef(id: string): { grade: number; n: number; kind: HeardKind } | undefined {
  const m = ID.exec(id), seed = Number(m?.[3]), kind = (seed % 10) as HeardKind;
  return m && FILED[Number(m[1])] && LEVEL[kind] === Number(m[2]) ? { grade: Number(m[1]), n: Math.floor(seed / 10), kind } : undefined;
}
/** 同一句、同一種問法，永遠是同一題 */
export function heardQuestion(grade: number, l: HeardLine, kind: HeardKind, told: Told): Question | undefined {
  const filed = FILED[grade], id = heardId(grade, l, kind), full = `整句是「${l.en}」，意思是「${l.zh}」`;
  if (!filed || (kind === 5 && !l.o)) return undefined;
  const d = kind === 1 ? { q: `「${l.zh}」\n海語怎麼說？少了一個字：\n${swap(l.en, l.w[0], '___')}`, a: l.w[0], w: l.x.map(([en]) => en), s: gloss(l) + full }
    : kind === 3 ? { q: `「${l.zh}」\n這句話，用海語要怎麼說？`, a: l.en, w: l.x.map((x) => swapEn(l, x)), s: gloss(l) + full }
    : kind === 5 ? { q: `「${l.zh}」\n這句海語的字散開了。哪一句排對了？`, a: l.en, w: l.o!.map((o) => ordered(l.en, o)), s: `排好是「${l.en}」。${l.o!.map((o) => misplaced(l.en, o)).filter((s, i, all) => all.indexOf(s) === i).join('；')}。` }
    : { q: `${l.en}\n這句海語是什麼意思？`, a: l.zh, w: l.x.map((x) => swapZh(l, x)), s: gloss(l) + full };
  const r: Rng = rng(id), set = arrange(d, grade, r);
  if (!set) return undefined;
  return { id, unitId: filed.unitId, type: 'choice', prompt: d.q, choices: set.choices, answer: set.answer, explanation: `${d.s}${source(told)}`, difficulty: LEVEL[kind], status: 'published', author: 'heardgen', sourceNote: `出自劇本 ${l.at}`, zhuyin: false, curriculumCodes: [...filed.codes] };
}
/** 從讀過的句子裡，每個難度各出 each 題；句子夠多時，同一批不會重複問同一句 */
export function heardBatch(grade: number, lines: readonly HeardLine[], told: (l: HeardLine) => Told, each: number, rnd: () => number, levels: readonly Difficulty[] = [1, 2, 3]): Question[] {
  const used = new Set<number>(), order = lines.map((l) => ({ l, at: rnd() })).sort((a, b) => a.at - b.at).map(({ l }) => l);
  // 排字的句子比較少，先挑
  return [...levels].sort((a, b) => b - a).flatMap((d) => {
    const fit = order.filter((l) => d !== 3 || l.o), pick = [...fit.filter((l) => !used.has(l.n)), ...fit.filter((l) => used.has(l.n))].slice(0, each);
    return pick.flatMap((l) => { used.add(l.n); const kinds = KINDS[d], q = heardQuestion(grade, l, kinds[Math.floor(rnd() * kinds.length)]!, told(l)); return q ? [q] : []; });
  });
}
