/** Smoke：題庫 JSON 可載入並通過 Zod schema（只驗範例檔，增量原則） */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { publishedQuestions, questionFileSchema } from '../src/content/schema.ts';

describe('smoke：題庫載入', () => {
  test('三年級數學題庫通過 schema 且有 published 題', () => {
    const data: unknown = JSON.parse(readFileSync('data/questions/math-grade3.json', 'utf-8'));
    const file = questionFileSchema.parse(data);
    expect(file.subject).toBe('math');
    expect(file.grade).toBe(3);
    expect(publishedQuestions(file).length).toBeGreaterThan(0);
  });
});
