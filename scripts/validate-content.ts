#!/usr/bin/env bun
/** 題庫/劇本 JSON schema 驗證（pre-commit 只驗變更檔，ARCHITECTURE「內容管線」） */
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { storyWeatherFileSchema, storyWeatherSaidSchema, firstFightSchema, mendFileSchema, folkFileSchema, streetSchema, clueFileSchema, plotFileSchema, stoneFileSchema, habitFileSchema, ponderFileSchema, narrationFileSchema, findFileSchema, roadTraceFileSchema, waysideFileSchema, foeFileSchema, haggleFileSchema, heardFileSchema, heartFileSchema, itemFileSchema, kingdomSchema, questionFileSchema, questSchema, traceFileSchema, roadTaleSchema, readingSchema, setFileSchema, shapeSchema, shopFileSchema, stationFileSchema, storyChapterSchema, terrainSchema, zoneSchema } from '../src/content/schema.ts';
import { siteFileSchema, truthFileSchema } from '../src/content/truth.ts';
import { hauntFileSchema, originFileSchema } from '../src/content/haunts.ts';
import { overheardFileSchema } from '../src/content/overheard.ts';
import { planFileSchema } from '../src/content/plan.ts';

let failed = false;
/** 手稿圖的標示位置：每則 2–5 個 [左右, 上下] 百分比 */
const markFileSchema = z.record(z.array(z.tuple([z.number().min(0).max(100), z.number().min(0).max(100)])).min(2).max(5));
/** 電子小說：手寫的章名，與自動排出來的目錄（docs/ebook.md） */
const partFileSchema = z.object({ volumes: z.array(z.object({ volume: z.number().int().min(3).max(7), terms: z.record(z.enum(['home', 'first', 'winter', 'second', 'summer']), z.string().min(2).max(24)) }).strict()).length(5) }).strict();
const sectionSchema = z.object({ title: z.string().min(1), sub: z.string().min(1), leaves: z.array(z.object({ id: z.string().min(1), title: z.string().min(1), pack: z.string().min(1), ending: z.string().min(1), turns: z.array(z.string()) }).strict()).min(1) }).strict();
const novelFileSchema = z.array(z.object({ volume: z.number().int().min(3).max(7), title: z.string(), main: z.array(sectionSchema).min(4), side: z.array(sectionSchema) }).strict()).length(5);
// 聯絡道由離線路線規劃器產生，須有兩個相異端點。每段至少有一點距離才能內切轉彎。
const crossroadsSchema = z.array(z.object({
  id: z.string().min(1), name: z.string().min(1),
  knots: z.array(z.tuple([z.number().min(0).max(1200), z.number().min(0).max(1680)])).min(2)
    .refine(pts => pts.every(([x,y],i) => !i || x !== pts[i-1]![0] || y !== pts[i-1]![1]), '相鄰路點不能重疊'),
}).strict()).min(1).refine(rows => new Set(rows.map(row => row.id)).size === rows.length, '聯絡道代號重複');
// 哪一段故事打開哪一條路，空的就是全部一開始就開。故事和路的代號對不對，由 tests/openings.smoke.ts 查
const openingsSchema = z.record(z.object({ story: z.string().min(1), when: z.enum(['during', 'after']), volume: z.number().int().min(3).max(7) }).strict());
// 路重鋪以後舊存檔怎麼搬，一次重鋪一筆（src/engine/resettle.ts）。每一截不是整截送走，就是換到新線上
const lineSchema = z.array(z.tuple([z.number().min(0).max(1200), z.number().min(0).max(1680)])).min(2);
const movesSchema = z.array(z.object({ net: z.string().min(1).max(80), stretches: z.array(z.object({ was: lineSchema, to: z.tuple([z.number(), z.number()]).optional(), now: lineSchema.optional() }).strict().refine((s) => !s.to !== !s.now, 'to 和 now 要寫一個，也只能寫一個')).min(1) }).strict())
  .refine((rows) => new Set(rows.map((r) => r.net)).size === rows.length, '路網代號重複');
// 照資料鋪的路網，由 scripts/lay-roads.ts 產生（src/engine/laid.ts）；空的就照底圖算。走不走得通由 lay-roads --check 驗
const spotSchema = z.tuple([z.number().min(0).max(1200), z.number().min(0).max(1680)]), spanList = z.array(z.tuple([z.number().int().min(0), z.number().int().min(1)])), roadId = z.string().regex(/^[a-z0-9-]+$/);
const laidSchema = z.object({}).strict().or(z.object({
  roads: z.array(z.object({ id: roadId, name: z.string().min(1), pts: lineSchema, thin: spanList.optional(), trail: spanList.optional(), bare: spanList.optional() }).strict()).min(6), ways: z.array(z.array(z.tuple([z.number().int(), z.number().int(), z.number().int()])).min(1)).length(5), shore: z.number().int().min(5),
  spots: z.array(z.object({ mouth: spotSchema, at: spotSchema }).strict()).length(50), bridges: z.array(z.object({ id: roadId, at: spotSchema, material: z.enum(['stone', 'wood']) }).strict()), culverts: z.array(z.object({ at: spotSchema, angle: z.number() }).strict()),
  old: z.array(z.object({ id: roadId, name: z.string().min(1), pts: lineSchema }).strict()), barriers: z.array(z.object({ name: z.string().min(1), at: spotSchema, angle: z.number(), until: roadId.optional() }).strict()),
  stations: z.record(spotSchema), marks: z.record(z.object({ at: spotSchema, art: spotSchema.optional() }).strict()),
}).strict().refine((l) => [...l.roads, ...l.old].length === new Set([...l.roads, ...l.old].map((r) => r.id)).size && l.bridges.length === new Set(l.bridges.map((b) => b.id)).size, '路或橋的代號重複'));
// 岩壁格由 scripts/crag-grid.ts 產生：每列是 [y, 起點, 長度, 起點, 長度…]，段落由左到右、不重疊、不出界。
const cragSchema = z.object({ size: z.tuple([z.literal(1201), z.literal(1681)]), rows: z.array(z.array(z.number().int().min(0)).min(3)).min(1) }).strict()
  .refine(({ size: [w, h], rows }) => rows.every((r, k) => { let end = 0; return r.length % 2 === 1 && r[0]! < h && (!k || r[0]! > rows[k - 1]![0]!) && r.every((x, i) => { if (!i || i % 2 === 0) return true; const ok = x >= end && r[i + 1]! > 0 && x + r[i + 1]! <= w; end = x + r[i + 1]!; return ok; }); }), '岩壁的段落重疊、倒著排或超出全圖');
for (const path of process.argv.slice(2)) {
  const data: unknown = JSON.parse(readFileSync(path, 'utf-8'));
  const has = (key: string) => typeof data === 'object' && data !== null && key in data;
  const schema = path.endsWith('content/words-index.json') ? z.record(z.string().min(1), z.enum(['簡重','簡','重','英','']))
    : path.endsWith('content/words-senses.json') ? z.record(z.string().min(1), z.object({ book: z.enum(['簡','重']), no: z.string().min(1), sense: z.string().min(1) }).strict())
    : path.endsWith('maps/kingdom-crossroads.json') ? crossroadsSchema : path.endsWith('maps/kingdom-crags.json') ? cragSchema
    : path.endsWith('maps/kingdom-openings.json') ? openingsSchema : path.endsWith('maps/kingdom-moves.json') ? movesSchema : path.endsWith('maps/kingdom-laid.json') ? laidSchema
    : path.endsWith('content/story-weather.json') ? storyWeatherFileSchema : path.endsWith('content/story-weather-said.json') ? storyWeatherSaidSchema : path.endsWith('content/first-fight.json') ? firstFightSchema : path.endsWith('assets/notes/marks.json') ? markFileSchema : path.endsWith('content/novel.json') ? novelFileSchema : path.endsWith('content/plan.json') ? planFileSchema : has('roamers') ? hauntFileSchema : has('origins') ? originFileSchema : has('truths') ? truthFileSchema : has('sites') ? siteFileSchema : has('volumes') ? partFileSchema : has('mends') ? mendFileSchema : has('overheard') ? overheardFileSchema : has('crops') ? plotFileSchema : has('stones') ? stoneFileSchema : has('habits') ? habitFileSchema : has('threads') ? clueFileSchema : has('ponders') ? ponderFileSchema : has('acts') ? narrationFileSchema : has('lines') ? heardFileSchema : has('questId') ? questSchema : has('taleId') ? roadTaleSchema : has('chapterId') ? storyChapterSchema : has('readingId') ? readingSchema : has('regions') ? kingdomSchema
    : has('houses') ? streetSchema
    : has('greet') ? folkFileSchema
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
