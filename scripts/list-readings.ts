#!/usr/bin/env bun
/** 重新產生書庫的載入清單：bun run readings。新增或刪除 src/content/readings/*.json 後要跑一次（tests/reading.smoke.ts 會檢查） */
import { readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const dir = resolve(import.meta.dir, '../src/content/readings');
export const listing = (): string => {
  const ids = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
  const name = (id: string) => id.replace('-', '_');
  return `/** 由 scripts/list-readings.ts 產生，請勿手改 */\n${ids.map((id) => `import ${name(id)} from './${id}.json';`).join('\n')}\n\nexport const files: unknown[] = [\n${ids.map((id) => `  ${name(id)},`).join('\n')}\n];\n`;
};
if (import.meta.main) { writeFileSync(`${dir}/index.ts`, listing()); console.log('已更新 src/content/readings/index.ts'); }
