/** 「聽過的海語會回來」：清單、劇本、題目三邊對得起來（docs/practice.md） */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import curriculum from '../data/curriculum.json';
import { packsOf } from '../scripts/list-content.ts';
import { questionSchema, silent, type HeardLine, type Question } from '../src/content/schema.ts';
import { files } from '../src/content/heard/index.ts';
import { alive, flaws, heardId, heardQuestion, heardRef, quotable, type HeardKind } from '../src/engine/heardgen.ts';
import { foes, heardQuestions, lookup, practiceQuestions, questionsFor, recalled, scripts, toHear } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

const lists = files as unknown as { grade: number; lines: HeardLine[] }[], KINDS: HeardKind[] = [1, 2, 3, 4, 5];
type Node = { type: string; en?: string; text?: string; speaker?: string };
const GRADES = [3, 4, 5, 6, 7];
const nodes = new Map<string, Node>(), titles = new Map<string, string>(), story: Record<string, { ending: string | null }> = {}, english: string[] = [], quiet = new Set<string>();
for (const s of scripts as unknown as { chapterId?: string; questId?: string; taleId?: string; title: string; hush?: boolean; nodes: Record<string, Node> }[]) {
  const id = (s.chapterId ?? s.questId ?? s.taleId)!;
  titles.set(id, s.title); story[id] = { ending: 'x' };
  if (Object.values(s.nodes).some((n) => n.en)) english.push(id);
  for (const [n, node] of Object.entries(s.nodes)) { nodes.set(`${id}/${n}`, node); if (silent(s.hush, node)) quiet.add(`${id}/${n}`); }
}
/** 劇本改過的句子會自己停用，不算錯；太多就該補新的 */
const live = lists.map(({ grade, lines }) => ({ grade, lines: lines.filter((l) => alive(l, nodes.get(l.at)?.en)) }));
const stale = lists.flatMap(({ lines }) => lines.filter((l) => !alive(l, nodes.get(l.at)?.en)).map((l) => l.at));
if (stale.length > 0) console.warn(`劇本改過、已停用的海語：${stale.join('、')}`);

const BANNED = /單元|年級|學科|英文|英語|單字|文法|这|们|为|说|个|台湾|湿|污|着|裏|爲|NaN|undefined|null/;
const letters = (text: string): string => text.toLowerCase().split(/[^a-z'-]+/).filter(Boolean).sort().join(' ');
/** 出處由清單的節點自己查，不用畫面那一套 */
const asked = (grade: number, l: HeardLine, k: HeardKind): Question => { const n = nodes.get(l.at)!; return heardQuestion(grade, l, k, { who: n.type === 'line' ? n.speaker! : null, title: titles.get(l.at.split('/')[0]!)! })!; };
const every = live.flatMap(({ grade, lines }) => lines.flatMap((l) => KINDS.filter((k) => k !== 5 || l.o).map((k) => ({ grade, l, k, q: asked(grade, l, k) }))));

describe('清單', () => {
  test('三年級到國一各至少兩百句，分散在四十份以上的劇本（不到四十份就每一份都有），沒有哪一份超過一成', () => {
    expect(lists.map((x) => x.grade).sort()).toEqual(GRADES);
    for (const { grade, lines } of live) {
      const from = lines.map((l) => l.at.split('/')[0]!), most = Math.max(...[...new Set(from)].map((id) => from.filter((x) => x === id).length));
      expect([grade, lines.length >= 200, new Set(from).size >= Math.min(40, english.filter((id) => new RegExp(`^(ch-g|[a-z]+)${grade}-`).test(id)).length), most <= lines.length * 0.1]).toEqual([grade, true, true, true]);
    }
  });
  test('編號與句子不重複，每一句都合乎挑句條件', () => {
    for (const { lines } of lists) {
      expect(new Set(lines.map((l) => l.n)).size).toBe(lines.length);
      expect(new Set(lines.map((l) => l.en)).size).toBe(lines.length);
      expect(lines.flatMap((l) => flaws(l).map((f) => `${l.at} ${f}`))).toEqual([]);
    }
  });
  test('中文和劇本那一格說的一樣；標了 own 的是照英文直接翻的', () => {
    const bare = (s: string) => s.replace(/[「」『』]/g, '').replace(/^……/, '');
    expect(live.flatMap(({ lines }) => lines.filter((l) => !l.own && !bare(nodes.get(l.at)!.text!).includes(bare(l.zh).replace(/[。！？]$/, ''))).map((l) => `${l.at} ${l.zh}`))).toEqual([]);
  });
  test('劇本裡不念出聲的句子不拿來考', () => {
    expect(lists.flatMap(({ lines }) => lines.filter((l) => quiet.has(l.at)).map((l) => l.at))).toEqual([]);
  });
  test('挑句條件擋得住太短、太長、兩句、陌生名字與引號', () => {
    expect(quotable('Where are my scissors?', '我的剪刀在哪裡？')).toBe(true);
    for (const en of ['Come on!', 'Look. It is a boat.', 'We sailed to Zanzibar today.', 'He said "stop" to me.', 'It was… very cold.', 'where is my hat?', 'I went to the shop and then to the sea and then back home again.']) expect([en, quotable(en, '這是一句話。')]).toEqual([en, false]);
    expect(quotable('Where are my scissors?', '我的剪刀呢？我找不到。')).toBe(false);
  });
});

describe('題目', () => {
  test('每一句的每一種問法：格式對、四個不同選項、恰好一個正解', () => {
    const bad: string[] = [];
    for (const { grade, l, k, q } of every) {
      const c = q.choices!, right = c[q.answer as number]!, all = [q.prompt, ...c, q.explanation].join('\n');
      if (!questionSchema.safeParse(q).success) bad.push(`${q.id} 格式不合`);
      if (c.length !== 4 || new Set(c.map((x) => x.toLowerCase())).size !== 4) bad.push(`${q.id} 選項重複`);
      if (BANNED.test(all.replaceAll(l.zh, '').replaceAll(`〈${titles.get(l.at.split('/')[0]!)}〉`, ''))) bad.push(`${q.id} 用詞不對：${BANNED.exec(all)}`);
      if (/ {2}|。。|\.。/.test(all)) bad.push(`${q.id} 標點不對`);
      if (!q.explanation.includes(l.en)) bad.push(`${q.id} 解說沒有引用原句`);
      const fits = k === 1 ? c.filter((x) => q.prompt.split('\n').at(-1)!.replace('___', x) === l.en) : k === 3 || k === 5 ? c.filter((x) => x === l.en) : c.filter((x) => x === l.zh);
      if (fits.length !== 1 || fits[0] !== right) bad.push(`${q.id} 正解不是恰好一個`);
      if (k === 5 && c.some((x) => letters(x) !== letters(l.en))) bad.push(`${q.id} 排字多了或少了字`);
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
  test('正解的位置分散；排字的答案不會因為大小寫露出來', () => {
    for (const k of KINDS) { const of = every.filter((e) => e.k === k), at = [0, 1, 2, 3].map((i) => of.filter((e) => e.q.answer === i).length); expect([k, Math.min(...at) > of.length * 0.15]).toEqual([k, true]); }
    for (const e of every.filter((x) => x.k === 5)) for (const c of e.q.choices!) expect([c, /^[A-Z]/.test(c) && !/ (The|It|He|She|We|You|My|Your|This|That|Is|Are|Do|What|Where)\b/.test(c)]).toEqual([c, true]);
  });
  test('記在哪個單元、哪幾條課綱，都是課綱資料裡那個年級真的有的', () => {
    for (const { grade, lines } of live) {
      const q = asked(grade, lines[0]!, 1), stage = grade <= 4 ? 'II' : grade <= 6 ? 'III' : 'IV';
      const unit = curriculum.subjects.find((s) => s.id === 'english')!.units.find((u) => u.id === q.unitId);
      expect([grade, unit?.stage, (unit?.grades as number[] | undefined)?.includes(grade), q.curriculumCodes!.every((c) => c.includes(`-${stage}-`))]).toEqual([grade, stage, true, true]);
    }
  });
  test('答完說得出是誰在哪一份劇本裡說的', () => {
    for (const { l, q } of every) { const [id] = l.at.split('/') as [string], said = nodes.get(l.at)!.type === 'line'; expect([l.at, lookup(q.id)!.explanation.endsWith(said ? `在〈${titles.get(id)}〉裡說的。` : `你在〈${titles.get(id)}〉裡讀過。`)]).toEqual([l.at, true]); }
  });
  test('題號能找回同一題；不是這種題號就找不到', () => {
    for (const { grade, l, k, q } of every) { expect(heardRef(q.id)).toEqual({ grade, n: l.n, kind: k }); const e = lookup(q.id); expect([e?.subject, e?.prompt, e?.right]).toEqual(['english', q.prompt, q.choices![q.answer as number]]); }
    for (const id of ['english-g3-gen-heard-1-013', 'english-g3-gen-heard-1-010', 'english-g3-gen-heard-2-99992', 'english-g2-gen-heard-1-011', 'english-g9-gen-heard-1-011', 'english-g3-gen-be-1-007']) expect([id, heardRef(id) && lookup(id)]).toEqual([id, undefined]);
  });
  test('「聽一句」有要念的那一句，別的問法沒有；沒有聲音時題目本身就讀得懂', () => {
    for (const { l, k, q } of every) { expect(toHear(q.id)?.en).toBe(k === 4 ? l.en : undefined); if (k === 4) expect(q.prompt).toContain(l.en); }
  });
});

describe('什麼時候出', () => {
  const speaks = (level: number) => foes.find((f) => f.level === level && questionsFor(f, {}).some((q) => q.id.startsWith('english')));
  /** 國一還沒有出英語題的對手，先借六年級的，改成國一的程度 */
  const foe = (level: number) => speaks(level) ?? { ...speaks(6)!, level };
  test('還沒讀過、讀到一半都不出；讀完一份就只出那一份', () => {
    for (const g of GRADES) {
      const id = live.find((x) => x.grade === g)!.lines[0]!.at.split('/')[0]!;
      expect(heardQuestions(g, {}, 5)).toEqual([]);
      expect(heardQuestions(g, { [id]: { ending: null } }, 5)).toEqual([]);
      const some = heardQuestions(g, { [id]: { ending: 'x' } }, 5);
      expect(some.length).toBeGreaterThan(0);
      for (const q of some) expect([q.id, q.sourceNote?.includes(`${id}/`)]).toEqual([q.id, true]);
    }
  });
  test('抽很多次：題號不重複，三種難度都有，句子夠多時同一批不重複問', () => {
    for (const g of GRADES) for (let i = 0; i < 60; i++) {
      const qs = heardQuestions(g, story, 6);
      expect(qs.length).toBe(18);
      expect(new Set(qs.map((q) => heardRef(q.id)!.n)).size).toBe(18);
      expect([1, 2, 3].map((d) => qs.filter((q) => q.difficulty === d).length)).toEqual([6, 6, 6]);
    }
  });
  test('喚名戰與學科練習：讀過才混進來，沒讀過就是原本的題目，答錯的找得回來', () => {
    const heard = (qs: { id: string }[]) => qs.filter((q) => heardRef(q.id)).length;
    for (const g of GRADES) {
      const f = foe(g), wrong = heardQuestions(g, story, 1)[0]!.id;
      expect([heard(questionsFor(f, {})), heard(questionsFor(f, {}, [], story)) > 0, questionsFor(f, {}).length > 20]).toEqual([0, true, true]);
      expect(questionsFor(f, {}, [wrong], story).some((q) => q.id === wrong)).toBe(true);
      expect([recalled(f, {}).length, heard(recalled(f, story)) > 0]).toEqual([0, true]);
      expect([heard(practiceQuestions('english', g, null, 'heard', {})), practiceQuestions('english', g, null, 'heard', {}).length > 10, heard(practiceQuestions('english', g, null, 'bank', story))]).toEqual([0, true, 0]);
      const only = practiceQuestions('english', g, null, 'heard', story);
      expect([only.length, heard(only)]).toEqual([30, 30]);
    }
    expect(heard(practiceQuestions('math', 3, null, 'all', story))).toBe(0);
  });
  test('劇本的英文改掉、那一格不見了，那一句就停用，不會出錯', () => {
    const l = live[0]!.lines[0]!, node = nodes.get(l.at)!, en = node.en, id = heardId(3, l, 1), only = { [l.at.split('/')[0]!]: { ending: 'x' } }, asks = () => heardQuestions(3, only, 50).some((q) => q.sourceNote?.endsWith(l.at));
    expect([!!lookup(id), asks()]).toEqual([true, true]);
    node.en = 'Something else.';
    try { expect([lookup(id), asks()]).toEqual([undefined, false]); expect(questionsFor(foe(3), {}, [id], story).some((q) => q.id === id)).toBe(false); } finally { node.en = en!; }
    expect(alive(l, undefined)).toBe(false);
  });
});

test('每一句都跟著它的劇本下載，剛好放一次，不跟著首頁下載', () => {
  type Held = { chapterId?: string; questId?: string; taleId?: string };
  const packs = Object.entries(packsOf()).map(([id, p]) => ({ id, held: new Set(([...p.stories, ...p.quests, ...p.tales] as Held[]).map((s) => s.chapterId ?? s.questId ?? s.taleId!)), heard: p.heard as { grade: number; lines: { n: number; at: string }[] }[] }));
  const put = packs.flatMap((p) => p.heard.flatMap((h) => h.lines.map((l) => `${h.grade}/${l.n}`)));
  expect(new Set(put).size).toBe(put.length);
  expect(put.length).toBe(GRADES.reduce((n, g) => n + (JSON.parse(readFileSync(`src/content/heard/g${g}.json`, 'utf-8')) as { lines: unknown[] }).lines.length, 0));
  expect(packs.flatMap((p) => p.heard.flatMap((h) => h.lines.filter((l) => !p.held.has(l.at.split('/')[0]!)).map((l) => `${p.id} ${l.at}`)))).toEqual([]);
  for (const f of ['src/ui/content.ts', 'src/engine/heardgen.ts', 'src/ui/Practice.tsx', 'src/ui/BattlePanel.tsx', 'src/ui/battle/useQuestions.ts']) expect([f, /from '[^']*content\/heard/.test(readFileSync(f, 'utf-8'))]).toEqual([f, false]);
});

test('海語字卡：每一句都找得回字卡；讀完的故事才收進手札，同一個字只收一次；設定分三階', async () => {
  const { wordAt, wordsMet } = await import('../src/ui/content.ts'), { cardFor } = await import('../src/ui/SeaCard.tsx');
  const all = GRADES.flatMap((g) => (JSON.parse(readFileSync(`src/content/heard/g${g}.json`, 'utf-8')) as { lines: { at: string; en: string; w: string[] }[] }).lines);
  const lost = all.filter((l) => !wordAt(l.at)).map((l) => l.at);
  expect(lost.length / all.length).toBeLessThan(0.03);
  expect(wordsMet({})).toEqual([]);
  const at = 'ch-g0-last-line/a03', met = wordsMet({ 'ch-g0-last-line': { ending: 'first-page' } });
  expect(met.map((w) => w.word)).toContain('book');
  expect(new Set(met.map((w) => w.word.toLowerCase())).size).toBe(met.length);
  expect(cardFor(at, 'few', 'zh')?.gloss).toBe('書');
  expect([cardFor(at, 'off', 'zh'), cardFor(at, 'few', 'both')]).toEqual([undefined, undefined]);
});
