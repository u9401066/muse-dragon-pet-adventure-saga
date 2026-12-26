/** Smoke：知識題產生器。答案由這裡另寫的檢查器，只看題目文字和知識卡重新判斷，不使用出題程式的內部資料 */
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { knowledge, knowledgeSchema, type Card, type Kind, type Knowledge } from '../src/content/knowledge.ts';
import { questionSchema, type Question } from '../src/content/schema.ts';
import { loreScience, loreSocial } from '../src/engine/loregen.ts';

const SEEDS = 300;
const LIMIT: Record<number, number> = { 3: 60, 4: 100, 5: 100, 6: 110, 7: 120 };
const root = `${import.meta.dir}/..`;
const spread = (i: number): number => (i * 3331 + 17) % 1_000_000;
const sides = { science: loreScience, social: loreSocial };
const fileOf = (q: Question): Knowledge => { const [, subject, grade] = /^(science|social)-g(\d)-/.exec(q.id)!; return knowledge.find((k) => k.subject === subject && k.grade === Number(grade))!; };

// ── 檢查器：讀題 → 每個選項對不對 ───────────────

type Verdict = { right: (choice: string) => boolean; wrong: (choice: string) => boolean; point: string };

const lost = (q: Question, k: Knowledge): Verdict => {
  const { cards } = k.lost, all = cards.flatMap((c) => c.signs.map((s) => ({ ...s, owner: c.name })));
  const inPrompt = all.filter((s) => q.prompt.includes(s.text)), sign = (t: string) => all.find((s) => s.text === t)!;
  /** 少了這件知識，這件怪事會不會（或可能）發生 */
  const maybe = (name: string, s: (typeof all)[number]) => s.owner === name || s.also.includes(name);
  const about = /^如果「(.+?)」消失了，其他都不變，下面哪一件怪事(會|「不會」)發生？$/.exec(q.prompt);
  if (about) {
    const [, x, ask] = about as unknown as [string, string, string], yes = (t: string) => sign(t).owner === x, no = (t: string) => !maybe(x, sign(t));
    return { right: ask === '會' ? yes : no, wrong: ask === '會' ? no : yes, point: `${x}${ask}${q.choices![q.answer as number]}` };
  }
  if (q.prompt.endsWith('也是因為少了同一個東西？')) {
    const [a] = inPrompt; expect(inPrompt).toHaveLength(1);
    const why = [a!.owner, ...a!.also], causes = (t: string) => [sign(t).owner, ...sign(t).also];
    return { right: (t) => sign(t).owner === a!.owner && t !== a!.text, wrong: (t) => !causes(t).some((c) => why.includes(c)), point: [a!.text, q.choices![q.answer as number]].sort().join() };
  }
  expect(q.prompt.endsWith(k.lost.ask)).toBe(true);
  const still = cards.find((c) => c.still && q.prompt.includes(`不過，${c.still.text}。`));
  expect(inPrompt).toHaveLength(still ? 1 : 2);
  const fits = (n: string) => inPrompt.every((s) => maybe(n, s)) && n !== still?.name;
  return { right: (n) => inPrompt.every((s) => s.owner === n) && fits(n) && !still?.still?.needs.includes(n), wrong: (n) => cards.some((c) => c.name === n) && !fits(n), point: [...inPrompt.map((s) => s.text).sort(), still?.name].join() };
};

const kind = (q: Question, d: Kind): Verdict => {
  const card = (n: string): Card => d.cards.find((c) => c.name === n)!, attrs = Object.entries(d.attrs), byName = (by: string) => attrs.find(([, a]) => a.by === by)![0];
  const known = (c: Card | undefined, a: string): string | null => (c && c.attrs[a] !== '不確定' ? c.attrs[a]! : null), answer = q.choices![q.answer as number]!;
  const odd = /^看「(.+)」來分，下面哪一個和另外三個不同類？$/.exec(q.prompt);
  if (odd) {
    const a = byName(odd[1]!), of = (n: string) => known(card(n), a), same = (n: string) => q.choices!.filter((c) => of(c) === of(n)).length;
    return { right: (n) => of(n) !== null && same(n) === 1, wrong: (n) => of(n) !== null && same(n) === 3, point: a + answer };
  }
  const sort = /^甲組：(.+)、(.+)。乙組：(.+)、(.+)。這是看什麼來分的？$/.exec(q.prompt);
  if (sort) {
    const [p, p2, r, r2] = sort.slice(1).map((n) => card(n)) as [Card, Card, Card, Card];
    const splits = (by: string) => { const [w, x, y, z] = [p, p2, r, r2].map((c) => known(c, byName(by))); return w !== null && y !== null && w === x && y === z && w !== y; };
    return { right: splits, wrong: (by) => [p, p2, r, r2].every((c) => known(c, byName(by)) !== null) && !splits(by), point: [[p.name, p2.name].sort().join(), [r.name, r2.name].sort().join()].sort().join('|') };
  }
  const pair = /^「(.+)」配「(.+)」。照同樣的關係，「(.+)」要配什麼？$/.exec(q.prompt);
  if (pair) {
    // 甲配乙只能有一種讀法
    const as = attrs.filter(([a]) => known(card(pair[1]!), a) === pair[2]).map(([a]) => a); expect(as).toHaveLength(1);
    const a = as[0]!, v = known(card(pair[3]!), a); expect(v).not.toBeNull();
    return { right: (c) => c === v, wrong: (c) => c !== v && c in d.attrs[a]!.say, point: pair[1]! + pair[3]! + a };
  }
  if (!q.prompt.startsWith(`${d.open}，`)) {
    const [a, x] = attrs.flatMap(([a, t]) => d.cards.filter((c) => t.fill?.replace('{名}', c.name) === q.prompt).map((c) => [a, c] as const))[0]!, v = known(x, a); expect(v).not.toBeNull();
    return { right: (c) => c === v, wrong: (c) => c !== v && c in d.attrs[a]!.say, point: a + x.name };
  }
  expect(q.prompt.endsWith(d.ask)).toBe(true);
  const parts = q.prompt.slice(d.open.length + 1, -d.ask.length - 1).split('，');
  const read = parts.map((t) => {
    for (const [a, s] of attrs) for (const v of Object.keys(s.say)) {
      if (s.say[v] === t) return { a, ok: (w: string) => w === v };
      if (s.not?.replace('{值}', v) === t) return { a, ok: (w: string) => w !== v };
    }
    throw new Error(`讀不懂的線索：${t}`);
  });
  const broken = (n: string): number[] => read.flatMap((c, i) => { const v = known(card(n), c.a); expect(v).not.toBeNull(); return c.ok(v!) ? [] : [i]; });
  const three = q.choices!.filter((_, i) => i !== q.answer).map(broken);
  // 線索不可以全是「不是什麼」；進階題每個錯誤選項剛好違反一條，三條各排除一個
  expect(parts.length === 1 || parts.some((t) => !/不|沒有/.test(t))).toBe(true);
  if (q.difficulty === 3) expect(three.map((b) => b.join()).sort()).toEqual(['0', '1', '2']);
  // 每條線索單獨看都不夠
  if (parts.length > 1) for (const i of parts.keys()) expect(three.every((b) => b.includes(i))).toBe(false);
  return { right: (n) => broken(n).length === 0, wrong: (n) => broken(n).length > 0, point: [...parts].sort().join() + answer };
};

const chain = (q: Question, d: Knowledge['chains'][number]): Verdict => {
  const find = (t: string) => { for (const [n, v] of Object.entries(d.nodes)) { if (v.more === t) return [n, 1] as const; if (v.less === t) return [n, -1] as const; } throw new Error(`找不到：${t}`); };
  const leads = (a: string, b: string): boolean => { const [x, s] = find(a), [y, e] = find(b), l = d.links.find((v) => v.from === x && v.to === y); expect(l).toBeDefined(); return s * (l!.same ? 1 : -1) === e; };
  const ahead = /^(.+)，其他條件都不變。接下來最可能怎樣？$/.exec(q.prompt)?.[1], after = /^後來，(.+)，其他條件都沒有變。下面哪一個說明，前後都說得通？$/.exec(q.prompt)?.[1];
  const ok = (c: string): boolean => {
    if (ahead) { const [m, e] = c.split('，') as [string, string]; return leads(ahead, m) && leads(m, e); }
    const [, s, m] = /^因為(.+)，所以(.+)$/.exec(c)!; return leads(s!, m!) && leads(m!, after!);
  };
  return { right: ok, wrong: (c) => !ok(c), point: q.prompt + q.choices![q.answer as number] };
};

const judge = (q: Question): Verdict => {
  const k = fileOf(q), skill = /-gen-([a-z]+)-/.exec(q.id)![1]!, plain = { ...q, prompt: q.prompt };
  if (skill === 'lorelost' || skill === 'loreif') return lost(plain, k);
  const d = k.kinds.find((x) => x.id === skill), c = k.chains.find((x) => x.id === skill);
  return d ? kind(plain, d) : chain(plain, c!);
};

// ── 出題 ─────────────────────────────────

const units = JSON.parse(readFileSync(`${root}/data/curriculum.json`, 'utf8')) as { subjects: { id: string; units: { id: string; grades: number[] }[] }[] };
const map = JSON.parse(readFileSync(`${root}/data/curriculum-map.json`, 'utf8')) as { code: string; subject: string; grade: number }[];
const MAP = { science: '自然科學', social: '社會' };

for (const subject of ['science', 'social'] as const) for (const grade of [3, 4, 5, 6, 7] as const) for (const { id, difficulties } of sides[subject].skills(grade)) for (const d of difficulties) {
  test(`${subject} ${grade} 年級 ${id} ${d} 級`, () => {
    const side = sides[subject], seat = [0, 0, 0, 0], points = new Set<string>();
    for (let i = 0; i < SEEDS; i++) {
      const q = side.question(grade, id, d, spread(i)), v = judge(q), answer = q.choices![q.answer as number]!;
      questionSchema.parse(q);
      if (new Set(q.choices).size !== 4 || !v.right(answer) || !q.choices!.every((c, n) => n === q.answer || (v.wrong(c) && !v.right(c)))) throw new Error(`答案有問題：${q.id} ${q.prompt} ${q.choices!.join('／')}`);
      expect(q.prompt.length).toBeLessThanOrEqual(LIMIT[grade]!);
      expect(q.explanation.length).toBeLessThanOrEqual(125);
      expect(`${q.prompt}${q.choices!.join('')}${q.explanation}`).not.toMatch(/不確定|undefined|\{|。。|，，|單元|年級|學科|課綱/);
      expect(side.byId(q.id)).toEqual(q);
      expect(units.subjects.find((s) => s.id === subject)!.units.some((u) => u.id === q.unitId && u.grades.includes(grade))).toBe(true);
      expect(q.curriculumCodes!.every((c) => map.some((e) => e.code === c && e.subject === MAP[subject] && e.grade === grade))).toBe(true);
      const card = id === 'lorelost' || id === 'loreif' ? fileOf(q).lost.cards.find((c) => q.explanation.endsWith(`${c.name}回來以後，${c.back}。`)) : undefined;
      if (id === 'lorelost' || id === 'loreif') { expect(card).toBeDefined(); expect(q.unitId).toBe(card!.unitId); expect(q.curriculumCodes).toEqual(card!.codes); }
      seat[q.answer as number]!++; points.add(v.point);
    }
    for (const n of seat) expect(n).toBeGreaterThan(SEEDS / 4 - 35);
    // 因果題總共只有四十多條路，抽完全部種子才算
    for (let i = SEEDS; points.size < 40 && i < 3000; i++) points.add(judge(side.question(grade, id, d, spread(i))).point);
    expect(points.size).toBeGreaterThanOrEqual(40);
  });
}

test('消失的知識：題目不說出答案，解析講得出哪件怪事排除了它', () => {
  for (const [subject, side] of Object.entries(sides)) for (const grade of [3, 4, 5, 6, 7] as const) for (const d of [1, 2, 3] as const) for (let i = 0; i < SEEDS; i++) {
    const q = side.question(grade, 'lorelost', d, i), x = q.choices![q.answer as number]!;
    if (q.prompt.endsWith('同一個東西？')) { expect(q.explanation).toContain('兩件都是少了'); continue; }
    expect(q.prompt).not.toContain(x);
    const named = q.choices!.filter((c, n) => n !== q.answer && q.explanation.includes(c));
    expect([subject, q.id, named.length > 0]).toEqual([subject, q.id, true]);
    // 解析說「少的是甲，乙事就不會發生」，資料裡乙事就真的不能怪甲
    const says = /如果少的是(.+?)，「(.+?)」這件怪事就不會發生/.exec(q.explanation);
    if (says) expect(knowledge.flatMap((k) => k.lost.cards.flatMap((c) => c.signs)).find((s) => s.text === says[2])!.also).not.toContain(says[1]!);
  }
});

describe('知識卡', () => {
  const raw = (f: string) => readFileSync(`${root}/data/knowledge/${f}`, 'utf8'), files = readdirSync(`${root}/data/knowledge`);
  test('十份都合格，代號對得上小註和路邊故事', () => {
    expect(files.sort()).toEqual(['science', 'social'].flatMap((s) => [3, 4, 5, 6, 7].map((g) => `${s}-g${g}.json`)));
    const notes = readFileSync(`${root}/docs/taiwan-notes.md`, 'utf8'), tales = new Set(readdirSync(`${root}/src/content/roads`).map((f) => f.replace('.json', '')));
    for (const f of files) {
      const k = knowledgeSchema.parse(JSON.parse(raw(f)));
      expect(f).toBe(`${k.subject}-g${k.grade}.json`);
      for (const c of [...k.lost.cards, ...k.kinds.flatMap((d) => d.cards)]) {
        if (c.note) expect(notes).toContain(`#### ${c.note} `);
        if (c.story) expect(tales.has(c.story)).toBe(true);
      }
    }
  });
  test('四、六年級和國一的卡片不比三、五年級少', () => {
    const count = (f: string) => { const k = JSON.parse(raw(f)) as Knowledge; return k.lost.cards.length + k.kinds.reduce((n, d) => n + d.cards.length, 0); };
    for (const s of ['science', 'social']) {
      const least = Math.max(count(`${s}-g3.json`), count(`${s}-g5.json`));
      for (const g of [4, 6, 7]) expect(count(`${s}-g${g}.json`)).toBeGreaterThanOrEqual(least);
    }
  });
  test('用字照臺灣標準，不碰主線留的謎', () => {
    for (const f of files) expect(`${f} ${/[濕污裏爲麽羣着衆綫牀啓]|台灣|橋|渡口|燈語|求救|句點|們这说为国书/.exec(raw(f))?.[0] ?? ''}`).toBe(`${f} `);
  });
  test('寫錯的卡會被擋下來', () => {
    const base = () => JSON.parse(raw('science-g3.json')) as Knowledge;
    const broken: ((k: Knowledge) => void)[] = [
      (k) => { k.lost.cards[0]!.signs.length = 2; },
      (k) => { k.lost.cards[0]!.signs[0]!.also = ['沒有這張卡']; },
      (k) => { k.lost.cards[0]!.signs[0]!.text = `少了${k.lost.cards[0]!.name}`; },
      (k) => { k.kinds[0]!.cards[0]!.attrs = {}; },
      (k) => { const c = k.kinds[0]!.cards[0]!, a = Object.keys(c.attrs)[0]!; c.attrs[a] = '可能'; },
      (k) => { k.kinds[0]!.cards[1]!.name = k.kinds[0]!.cards[0]!.name; },
    ];
    expect(knowledgeSchema.safeParse(base()).success).toBe(true);
    for (const f of broken) { const k = base(); f(k); expect(knowledgeSchema.safeParse(k).success).toBe(false); }
  });
});

test('不認得的題號不亂出', () => {
  for (const id of ['', 'science-g3-gen-lorelost-1-1', 'science-g3-gen-lorenone-1-001', 'social-g8-gen-lorelost-1-001', 'science-g5-gen-lorechain-1-001']) for (const side of Object.values(sides)) expect(side.byId(id)).toBeUndefined();
  expect(loreSocial.byId(loreScience.question(3, 'lorelost', 1, 5).id)).toBeUndefined();
  for (const side of Object.values(sides)) for (const g of [3, 4, 5, 6, 7] as const) expect(side.skills(g).every((s) => s.id.startsWith('lore'))).toBe(true);
});
