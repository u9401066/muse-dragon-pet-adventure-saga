/** Smoke：題庫 JSON 可載入並通過 Zod schema（只驗範例檔，增量原則） */
import { voiceLines } from '../scripts/list-voice.ts';
import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gradeSchema, haggleFileSchema, itemFileSchema, publishedQuestions, questionFileSchema, shopFileSchema, storyChapterSchema } from '../src/content/schema.ts';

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

describe('smoke：商品', () => {
  const load = (f: string): unknown => JSON.parse(readFileSync(`src/content/${f}.json`, 'utf-8'));
  test('格式正確；登記的圖都在；商店、箱子、結局提到的物品都存在', () => {
    const items = [...itemFileSchema.parse(load('items')).items, ...itemFileSchema.parse(load('gear')).items], ids = items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    const price = new Map(items.map((i) => [i.id, i.price]));
    for (const s of shopFileSchema.parse(load('shops')).shops) for (const id of s.stock) expect([id, typeof price.get(id)]).toEqual([id, 'number']);
    for (const f of readdirSync('src/content/maps').filter((x) => x.endsWith('.json'))) for (const o of (load(`maps/${f.slice(0, -5)}`) as { objects?: { loot?: { items?: string[] } }[] }).objects ?? []) for (const id of o.loot?.items ?? []) expect(ids).toContain(id);
    for (const f of readdirSync('src/content/story').filter((x) => x.endsWith('.json'))) for (const n of Object.values(storyChapterSchema.parse(load(`story/${f.slice(0, -5)}`)).nodes)) if (n.type === 'ending') for (const r of n.rewards ?? []) if (r.kind === 'item') expect(ids).toContain(r.id);
    haggleFileSchema.parse(load('haggles'));
    expect(items.filter((i) => i.art && !existsSync(`assets/${i.art}`)).map((i) => i.id)).toEqual([]);
  });
});

test('錄音清單與劇本一致（bun run voice）', () => expect(readFileSync('docs/voice-lines.tsv', 'utf-8')).toBe(voiceLines()));
