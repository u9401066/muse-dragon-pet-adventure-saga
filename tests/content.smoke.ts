/** Smoke：題庫 JSON 可載入並通過 Zod schema（只驗範例檔，增量原則） */
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { gradeSchema, publishedQuestions, questionFileSchema, storyChapterSchema } from '../src/content/schema.ts';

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
