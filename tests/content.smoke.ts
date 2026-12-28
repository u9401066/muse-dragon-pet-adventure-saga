/** Smoke：題庫 JSON 可載入並通過 Zod schema（只驗範例檔，增量原則） */
import { SCENE } from '../src/ui/art-list.ts';
import { voiceLines } from '../scripts/list-voice.ts';
import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { timeLimit } from '../src/engine/foe.ts';
import { gradeSchema, haggleFileSchema, itemFileSchema, publishedQuestions, questionFileSchema, setFileSchema, shopFileSchema, storyChapterSchema } from '../src/content/schema.ts';

describe('smoke：題庫載入', () => {
  test('三年級數學題庫通過 schema 且有 published 題', () => {
    const data: unknown = JSON.parse(readFileSync('data/questions/math-grade3.json', 'utf-8'));
    const file = questionFileSchema.parse(data);
    expect(file.subject).toBe('math');
    expect(file.grade).toBe(3);
    expect(publishedQuestions(file).length).toBeGreaterThan(0);
  });
});

describe('smoke：劇本章節', () => {
  for (const file of readdirSync('src/content/story').filter((f) => f.endsWith('.json'))) {
    const load = () => JSON.parse(readFileSync(`src/content/story/${file}`, 'utf-8'));

    test(`${file} 通過 schema，每條路都走得到結局`, () => {
      const { nodes, startNode } = storyChapterSchema.parse(load());
      const walk = (id: string, seen: string[]): void => {
        expect(seen).not.toContain(id); // 繞圈＝死路
        const node = nodes[id]!;
        if (node.type === 'ending') return;
        const next =
          node.type === 'choice' ? node.options.map((o) => o.next)
          : node.type === 'branch' ? [node.then, node.else]
          : [node.next];
        next.forEach((n) => walk(n, [...seen, id]));
      };
      walk(startNode, []);
    });

    test(`${file} 斷鏈節點會被攔截`, () => {
      const broken = load();
      broken.startNode = 'missing';
      expect(storyChapterSchema.safeParse(broken).success).toBe(false);
    });
  }
});

describe('edge：適用年級 2–7', () => {
  test('1 年級與 8 年級被拒、2 與 7 可用', () => {
    expect([1, 2, 7, 8].map((g) => gradeSchema.safeParse(g).success)).toEqual([false, true, true, false]);
  });
});

describe('smoke：題庫整體', () => {
  const files = readdirSync('data/questions').map((f) =>
    questionFileSchema.parse(JSON.parse(readFileSync(`data/questions/${f}`, 'utf-8'))),
  );

  test('題目 id 跨檔不重複', () => {
    const ids = files.flatMap((f) => f.questions.map((q) => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('unitId 存在於課綱，且年級相符', () => {
    const curriculum = JSON.parse(readFileSync('data/curriculum.json', 'utf-8')) as {
      subjects: { id: string; units: { id: string; grades: number[] }[] }[];
    };
    const bad = files.flatMap((f) => {
      const units = curriculum.subjects.find((s) => s.id === f.subject)?.units ?? [];
      return f.questions
        .filter((q) => !units.some((u) => u.id === q.unitId && u.grades.includes(f.grade)))
        .map((q) => `${q.id} → ${q.unitId}`);
    });
    expect(bad).toEqual([]);
  });
});

describe('smoke：英語短文、對話與告示', () => {
  const words = (s: string) => s.match(/[A-Za-z][A-Za-z']*/g)?.length ?? 0;
  /** 題幹英文字數上限；每分鐘最多要讀幾個字才來得及作答（含選項與思考） */
  const LIMIT: Record<number, [prompt: number, perMinute: number]> = { 3: [30, 35], 4: [45, 40], 5: [80, 45], 6: [80, 55] };
  for (const [grade, [most, pace]] of Object.entries(LIMIT)) test(`${grade} 年級：題幹夠短、選項不重複、每個位置都有正解，標準限時讀得完`, () => {
    const { questions } = questionFileSchema.parse(JSON.parse(readFileSync(`data/questions/english-grade${grade}-reading.json`, 'utf-8')));
    const spots = [0, 0, 0, 0];
    for (const q of questions) {
      const choices = q.choices!, seconds = timeLimit(q.difficulty, q.prompt.length + choices.join('').length, Number(grade))!;
      spots[q.answer as number]!++;
      expect(new Set(choices).size, q.id).toBe(4);
      expect(words(q.prompt), q.id).toBeLessThanOrEqual(most);
      expect((words(q.prompt) + words(choices.join(' '))) / seconds * 60, q.id).toBeLessThanOrEqual(pace);
    }
    expect(Math.min(...spots)).toBeGreaterThanOrEqual(questions.length / 5);
    const longest = questions.filter((q) => q.choices!.every((c, i) => i === q.answer || c.length < q.choices![q.answer as number]!.length));
    expect(longest.length / questions.length).toBeLessThan(0.35);
  });
});

describe('smoke：商品', () => {
  const load = (f: string): unknown => JSON.parse(readFileSync(`src/content/${f}.json`, 'utf-8'));
  const goods = () => readdirSync('src/content/goods').filter((f) => f.endsWith('.json')).flatMap((f) => itemFileSchema.parse(load(`goods/${f.slice(0, -5)}`)).items.map((i) => ({ ...i, file: f.slice(0, -5) })));
  test('依總表製作的物品，部位、能力、定價與套裝都和 docs/item-plan.tsv 相同', () => {
    const [, ...lines] = readFileSync('docs/item-plan.tsv', 'utf-8').trimEnd().split('\n'), plan = new Map(lines.map((l) => { const c = l.split('\t'); return [c[0]!, c] as const; }));
    expect(plan.size).toBe(lines.length);
    const made = goods(), sets = setFileSchema.parse(load('sets')).sets.map((s) => s.id);
    expect(new Set(made.map((i) => i.plan)).size).toBe(made.length);
    for (const i of made) {
      const [no, , , kind, slot, from, perk, amount, price, set] = plan.get(i.plan ?? '') ?? [];
      expect([i.id, no?.slice(0, 4)]).toEqual([i.id, i.file]);
      expect([i.id, i.kind, i.price]).toEqual([i.id, kind as typeof i.kind, price ? Number(price) : null]);
      if (i.kind !== 'gear') continue;
      expect([i.id, i.slot, i.perk.kind, i.perk.amount, i.set ?? '', !!i.curse]).toEqual([i.id, slot as typeof i.slot, perk as typeof i.perk.kind, Number(amount), set ?? '', from === '詛咒']);
      if (i.set) expect(sets).toContain(i.set);
    }
  });
  test('格式正確；登記的圖都在；商店、箱子、結局提到的物品都存在', () => {
    const items = [...itemFileSchema.parse(load('items')).items, ...itemFileSchema.parse(load('gear')).items, ...goods()], ids = items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    const price = new Map(items.map((i) => [i.id, i.price]));
    for (const s of shopFileSchema.parse(load('shops')).shops) for (const id of s.stock) expect([id, typeof price.get(id)]).toEqual([id, 'number']);
    for (const f of readdirSync('src/content/maps').filter((x) => x.endsWith('.json'))) for (const o of (load(`maps/${f.slice(0, -5)}`) as { objects?: { loot?: { items?: string[] } }[] }).objects ?? []) for (const id of o.loot?.items ?? []) expect(ids).toContain(id);
    for (const f of readdirSync('src/content/story').filter((x) => x.endsWith('.json'))) for (const n of Object.values(storyChapterSchema.parse(load(`story/${f.slice(0, -5)}`)).nodes)) if (n.type === 'ending') for (const r of n.rewards ?? []) if (r.kind === 'item') expect(ids).toContain(r.id);
    haggleFileSchema.parse(load('haggles'));
    // 議價的題目和按鈕都寫著芬恩，別人的攤子不能議價；看店的人要有中文名字
    for (const s of shopFileSchema.parse(load('shops')).shops) { expect([s.id, s.haggle]).toEqual([s.id, s.who === '芬恩']); expect(s.who).toMatch(/^[\u4e00-\u9fff]+$/); }
    expect(items.filter((i) => i.art && !existsSync(`assets/${i.art}`)).map((i) => i.id)).toEqual([]);
  });
});

test('錄音清單與劇本一致（bun run voice）', () => expect(readFileSync('docs/voice-lines.tsv', 'utf-8')).toBe(voiceLines()));

test('插圖清單列出的節點都在劇本裡，小說頁沒有漏掉', () => {
  const list = readFileSync(`${import.meta.dir}/../docs/scene-list.md`, 'utf8');
  const wanted = new Set([...list.matchAll(/^\| `((?:ch|q|m|w|s[0-9]-)[a-z0-9-]+--[a-z0-9]+)`/gm)].map((m) => m[1]!));
  const nodes = new Map<string, string>();
  for (const dir of ['story', 'quests', 'roads']) for (const f of readdirSync(`${import.meta.dir}/../src/content/${dir}`).filter((x) => x.endsWith('.json'))) {
    const script = JSON.parse(readFileSync(`${import.meta.dir}/../src/content/${dir}/${f}`, 'utf8')) as { nodes: Record<string, { type: string }> };
    for (const [id, n] of Object.entries(script.nodes)) nodes.set(`${f.replace('.json', '')}--${id}`, n.type);
  }
  expect([...wanted].filter((k) => !nodes.has(k))).toEqual([]);
  expect([...nodes].filter(([k, type]) => type === 'tale' && !wanted.has(k)).map(([k]) => k)).toEqual([]);
});

test('小站已交的插圖要在場景清單找得到', () => {
  const files = readdirSync(`${import.meta.dir}/../assets/scenes`).filter((f) => /^s[0-9]-.*--.*\.webp$/.test(f));
  expect(files.filter((f) => !SCENE[f.slice(0, -5)])).toEqual([]);
});
