#!/usr/bin/env bun
/** 題庫/劇本 JSON schema 驗證（pre-commit 只驗變更檔，ARCHITECTURE「內容管線」） */
import { readFileSync } from 'node:fs';
import { questionFileSchema, storyChapterSchema } from '../src/content/schema.ts';

let failed = false;
for (const path of process.argv.slice(2)) {
  const data: unknown = JSON.parse(readFileSync(path, 'utf-8'));
  const isStory = typeof data === 'object' && data !== null && 'chapterId' in data;
  const result = isStory ? storyChapterSchema.safeParse(data) : questionFileSchema.safeParse(data);
  if (result.success) {
    console.log(`[validate] ${path} OK`);
  } else {
    failed = true;
    console.error(`[validate] ${path} 失敗：`);
    for (const issue of result.error.issues) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`);
    }
  }
}
process.exit(failed ? 1 : 0);
