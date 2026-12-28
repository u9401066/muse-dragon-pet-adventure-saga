/** 失名者住哪裡（haunts.json）、像真的什麼（foe-notes.json）的資料格式。自己一檔，才不會跟著 schema.ts 進到一開始就下載的主程式 */
import { z } from 'zod';

/** 棲地代號，名字和怎麼判斷見 engine/roam/habitat.ts */
export const PLACES = ['1', '2', '3', '4', '5', '6', '7', '7b', '8', '8b', '8c', '9', '9b', '9c', '10', '11', '12', '13', '14', '15', '16'] as const;
const place = z.enum(PLACES), id = z.string().regex(/^[a-z-]+$/);
/** 水面上只住會游泳和會飄的；別種排在湖面、航線等於永遠不出現 */
const WATER: readonly string[] = ['9b', '15'];
const roamerSchema = z.object({
  id, /** 幾年級起 */ from: z.number().int().min(3).max(7),
  /** 住哪裡、各占多少份量 */ haunts: z.record(place, z.number().int().min(1).max(3)).refine((h) => Object.keys(h).length > 0, '至少要住一個地方'),
  time: z.enum(['day', 'night', 'any']), /** 走、跳、飄、游（水裡岸上都行）、挪 */ gait: z.enum(['walk', 'hop', 'float', 'swim', 'heave']),
  /** 這些地方只住背風那一側 */ lee: z.array(place).optional(),
  /** 這種天氣先躲著 */ shy: z.array(z.enum(['rain', 'wind'])).optional(),
  /** 指方向、給數字的，不排在隔壁 */ sign: z.literal(true).optional(),
  /** 開局種：故事裡還沒見過也會出現 */ open: z.literal(true).optional(),
  /** 只在野外遇見，故事裡沒有；第一次喚回照正式的復名 */ born: z.literal(true).optional(),
  /** 圖和 foes.json 還沒到，程式先略過 */ wait: z.literal('等圖').optional(),
}).strict().superRefine((r, ctx) => {
  const bad = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${r.id}：${message}` });
  for (const p of r.lee ?? []) if (!r.haunts[p]) bad(`沒有住 ${p}，不必寫背風`);
  if (WATER.some((p) => r.haunts[p as (typeof PLACES)[number]]) && r.gait !== 'swim' && r.gait !== 'float') bad('住在水面上的要會游泳或會飄');
});
const once = (ids: readonly string[]) => new Set(ids).size === ids.length;
export const hauntFileSchema = z.object({
  roamers: z.array(roamerSchema).min(1).refine((l) => once(l.map((r) => r.id)), '代號不可重複'),
  /** 一起住的：前面那一隻走過來，後面那一隻跟在旁邊看 */ pairs: z.array(z.object({ lead: id, mate: id }).strict()),
}).strict().superRefine((f, ctx) => {
  for (const { lead, mate } of f.pairs) for (const who of [lead, mate]) if (!f.roamers.some((r) => r.id === who)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `一起住的 ${who} 不在名單裡` });
});
export type Roamer = z.infer<typeof roamerSchema>;

/** 圖鑑裡「牠像真的什麼」 */
const originSchema = z.object({
  id, root: z.enum(['傳說', '真東西', '自己想的']), note: z.string().min(80).max(260),
  sources: z.array(z.object({ /** 來源叫什麼 */ from: z.string().min(2).max(40), url: z.string().url().startsWith('http'), lang: z.enum(['英文', '日文', '法文', '義大利文']).optional() }).strict()).min(1).max(5),
}).strict().superRefine((o, ctx) => {
  if (o.root === '自己想的' && !/^這一種(石人)?是我們自己想的/.test(o.note)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${o.id}：自己想的，第一句就要說` });
  if (!once(o.sources.map((s) => s.url))) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${o.id}：來源重複` });
});
export const originFileSchema = z.object({ origins: z.array(originSchema).min(1).refine((l) => once(l.map((o) => o.id)), '代號不可重複') }).strict();
export type Origin = z.infer<typeof originSchema>;
