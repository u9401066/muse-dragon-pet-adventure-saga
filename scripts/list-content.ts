#!/usr/bin/env bun
/** 重新產生各類內容的載入清單：bun run content。新增或刪除 JSON 後執行一次 */
import { readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '..');
export const LISTS = ['readings', 'story', 'quests', 'maps'] as const;
export const indexOf = (dir: (typeof LISTS)[number]): string => {
  const files = readdirSync(`${root}/src/content/${dir}`).filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).sort();
  const name = (f: string) => f.replace('.json', '').replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  return `/** 自動產生，請勿手改：bun run content */\n${files.map((f) => `import ${name(f)} from './${f}';\n`).join('')}export const files: readonly unknown[] = [\n${files.map((f) => `  ${name(f)},\n`).join('')}];\n`;
};
if (import.meta.main) for (const d of LISTS) writeFileSync(`${root}/src/content/${d}/index.ts`, indexOf(d));
