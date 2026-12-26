#!/usr/bin/env bun
/** 題庫/劇本 JSON schema 驗證（pre-commit 只驗變更檔，ARCHITECTURE「內容管線」） */
import { readFileSync } from 'node:fs';
import { clueFileSchema, habitFileSchema, ponderFileSchema, narrationFileSchema, findFileSchema, roadTraceFileSchema, waysideFileSchema, foeFileSchema, haggleFileSchema, heardFileSchema, heartFileSchema, itemFileSchema, kingdomSchema, questionFileSchema, questSchema, traceFileSchema, roadTaleSchema, readingSchema, setFileSchema, shapeSchema, shopFileSchema, stationFileSchema, storyChapterSchema, terrainSchema, zoneSchema } from '../src/content/schema.ts';
import { overheardFileSchema } from '../src/content/overheard.ts';

let failed = false;
for (const path of process.argv.slice(2)) {
  const data: unknown = JSON.parse(readFileSync(path, 'utf-8'));
  const has = (key: string) => typeof data === 'object' && data !== null && key in data;
  const schema = has('overheard') ? overheardFileSchema : has('habits') ? habitFileSchema : has('threads') ? clueFileSchema : has('ponders') ? ponderFileSchema : has('acts') ? narrationFileSchema : has('lines') ? heardFileSchema : has('questId') ? questSchema : has('taleId') ? roadTaleSchema : has('chapterId') ? storyChapterSchema : has('readingId') ? readingSchema : has('regions') ? kingdomSchema
    : has('terrain') ? terrainSchema : has('lanes') ? shapeSchema : has('traces') ? (has('stages') ? traceFileSchema : roadTraceFileSchema) : has('stations') ? stationFileSchema : has('waysides') ? waysideFileSchema : has('rows') ? zoneSchema : has('placed') ? findFileSchema : has('foes') ? foeFileSchema : has('sets') ? setFileSchema : has('items') ? itemFileSchema : has('shops') ? shopFileSchema : has('hearts') ? heartFileSchema : has('haggles') ? haggleFileSchema : questionFileSchema;
  const result = schema.safeParse(data);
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
