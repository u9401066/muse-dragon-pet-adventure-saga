/** 存檔驗證與遷移。舊版逐版升級；讀不懂的存檔一律保留原檔、不覆寫 */
import { z } from 'zod';
import met from '../content/foes.json' with { type: 'json' };
import { AIR_AT, AIR_XP, lightsOf } from '../engine/growth.ts';
import { BREATH, breathOf, BREATHS, looksFor } from '../engine/breath.ts';
import type { Foe } from '../content/schema.ts';
import { NAME_MAX, tidy, UNNAMED } from '../engine/names.ts';
import { newer } from './edition.ts';
import { reachFrom } from '../engine/reach.ts';
import { volumeFlag } from '../engine/quest.ts';
import { defaultSave, ENCOUNTER_RATES, SLOTS, SUBJECTS, PACES, SEA_STEPS, TALK_MODES, TEXT_SIZES, type SaveData, type Subject, type SubjectProgress } from './types.ts';

const count = z.number().int().nonnegative();
const worn = z.string().nullable();
const pct = z.number().min(0).max(100);
const point = z.tuple([z.number(), z.number()]);
const subject = z.object({ answered: count, correct: count, mastery: pct, /** 0：從前沒有記，讀進來時照成績換算 */ reach: z.number().min(0).max(7).default(0), unitsDone: z.array(z.string()) });
/** 野外和練習的每日紀錄。每一格都有預設值，以後再多一格，舊存檔照樣讀得進來 */
const wild = z.object({ right: count.default(0), wins: count.default(0), lost: count.default(0), easy: z.boolean().default(false), calm: z.boolean().default(false) });
const grade = z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7)]);

export const saveSchema: z.ZodType<SaveData, z.ZodTypeDef, unknown> = z.object({
  version: z.literal(3),
  player: z.object({ name: z.string().min(1), grade, coins: count, mapPos: z.object({ zone: z.string(), at: point, /** 後來才加的：沒有就是路重鋪以前存的 */ net: z.string().optional() }).nullable() }),
  dragon: z.object({
    name: z.string().min(1), named: z.boolean().default(false),
    stage: z.enum(['egg', 'hatchling', 'juvenile', 'young', 'adult', 'ancient']),
    look: z.string().default('silver'), breaths: z.array(z.enum(BREATHS)).default([]), essence: z.record(z.enum(BREATHS), count).default({}), hearts: z.record(z.enum(BREATHS), count).default({}), forms: z.array(z.string()).default([]), arts: z.array(z.string()).default([]),
    needs: z.object({ hunger: pct, energy: pct, mood: pct, bond: pct }),
    xp: count,
    location: z.enum(['zong-he-kong-jian', 'cheng-bao-shu-fang', 'yi-shi-ting', 'zhuang-bei-jian', 'mo-fa-ta', 'ai-kou', 'jiao-yi-ting', 'long-chao', 'mou-xian-di-tu']),
    locationSince: z.string(),
    foundSince: z.string().nullable(),
    sleeping: z.boolean(),
    lastTick: z.string().refine((s) => !Number.isNaN(Date.parse(s)), '時間格式錯誤'),
    lastAction: z.string(),
    actionCount: count,
  }),
  pet: z.object({ name: z.string().max(NAME_MAX) }).default({ name: '' }),
  sylvie: z.object({ knightXp: count, battleXp: count, level: z.number().int().min(1), skills: z.array(z.string()) }),
  progress: z.object({
    subjects: z.object(Object.fromEntries(SUBJECTS.map((s) => [s, subject])) as unknown as Record<Subject, z.ZodType<SubjectProgress>>),
    dailyStudy: z.array(z.object({ date: z.string(), answered: count, correct: count })),
    lighthouses: count.default(0), lampBase: z.object({ grade, count: count.max(5) }).nullable().default(null),
    questsDone: z.array(z.string()),
    mapUnlocked: z.array(z.string()),
    wrongBook: z.array(z.string()),
    units: z.record(z.object({ n: count, ok: count, run: z.string().regex(/^[01]{0,10}$/) })).default({}), review: z.record(z.object({ step: z.number().int().min(0).max(2), due: z.string().regex(/^\d{4}-\d\d-\d\d$/) })).default({}),
    seen: z.record(count),
    story: z.record(z.object({ beat: count, at: z.string().nullable(), ending: z.string().nullable(), turns: z.array(z.string()).default([]),
      again: z.object({ beat: count, at: z.string().nullable(), turns: z.array(z.string()).default([]), flags: z.array(z.string()).default([]) }).optional() })),
    endings: z.record(z.array(z.string())).default({}),
    flags: z.array(z.string()),
    restored: z.array(z.string()),
    surveyed: z.array(z.string()),
    walked: z.array(point),
    explored: z.record(z.array(point)).default({}), roads: z.record(z.object({ /** 伺服器結算曾經漏記 x */ x: z.number().default(0), off: z.number(), max: z.number(), depths: z.array(z.number().min(0)).length(10) })).default({}), marks: z.record(z.object({ q: count, y: count })).default({}),
    talks: z.record(z.string()).default({}),
    opened: z.array(z.string()),
    plots: z.record(z.object({ crop: z.string(), from: count })).default({}), grown: z.record(count).default({}), helped: z.record(count).default({}), mended: z.record(count).default({}), chores: z.record(z.object({ times: count, from: count })).default({}),
    lifted: z.array(z.string()).default([]), tempered: z.record(z.number().int().min(1).max(3)).default({}), losses: z.record(z.object({ times: count, kept: z.number().min(0).max(0.34) })).default({}), settled: z.record(z.object({ at: point, on: z.string(), wet: z.boolean().default(false) })).default({}), ember: z.boolean().default(false), tracked: z.string().nullable().default(null), trials: z.record(z.enum(BREATHS), z.object({ layer: z.number().int().min(0).max(2), won: count, last: z.string() })).default({}), breathed: z.record(z.enum(BREATHS), z.string()).default({}),
  }),
  inventory: z.array(z.object({ item: z.string(), count })),
  equipment: z.object(Object.fromEntries(SLOTS.map((s) => [s, worn.default(null)]))),
  nest: z.array(z.string()),
  visitorLog: z.array(z.object({ nickname: z.string(), action: z.string(), at: z.string() })),
  workXpLog: z.array(z.object({ date: z.string(), source: z.string(), xp: z.number() })),
  daily: z.object({ date: z.string(), careXp: count, careBond: count, workXp: count, found: count, practiced: z.array(z.string()), haggled: z.enum(['won', 'lost']).nullable(), rested: z.boolean().default(false), wild: wild.default({}) }),
  settings: z.object({
    autoSkills: z.boolean().default(true),
    encounters: z.boolean().default(true), encounterRate: z.enum(ENCOUNTER_RATES).default('rare'), text: z.enum(TEXT_SIZES).default('medium'), pace: z.enum(PACES).default('line'), talk: z.enum(TALK_MODES).default('normal'),
    sound: z.boolean(), reducedMotion: z.boolean(), zhuyin: z.boolean(), time: z.enum(['standard', 'relaxed', 'off']),
    // 後來才加的設定：舊存檔沒有時補上預設值，不必升版
    voice: z.boolean().default(true), subtitle: z.enum(['zh', 'both', 'en', 'listen']).default('zh'), sea: z.enum(SEA_STEPS).default('few'),
    visitor: z.object({ sparkDailyCap: count, sparkPerVisitorCap: count, leaderboardPublic: z.boolean(), allowGuestSave: z.boolean() }).optional(),
  }),
  sync: z.object({ rev: count, updatedAt: z.string(), deviceId: z.string(), batches: z.array(z.string()), book: z.string().default(''), app: z.string().default('') }),
}) as unknown as z.ZodType<SaveData, z.ZodTypeDef, unknown>;

type Loose = Record<string, unknown>;
const obj = (v: unknown): Loose => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Loose) : {});

/** v1 → v2：補上探索、劇情與每日計數；既有欄位原封不動 */
function toV2(old: Loose): Loose {
  const base = { daily: { date: '', careXp: 0, careBond: 0, workXp: 0, found: 0, practiced: [] } };
  return {
    ...old, version: 2, daily: base.daily,
    dragon: { ...obj(old.dragon), foundSince: null },
    sync: { ...obj(old.sync), batches: [] },
    player: { ...obj(old.player), mapPos: null },
    settings: { ...obj(old.settings), time: 'standard' },
    progress: { ...obj(old.progress), seen: {}, story: {}, flags: [], restored: [], surveyed: [], walked: [] },
  };
}

/** 2026-12-25 改版時換掉的對手 */
const RENAMED: Record<string, string> = { 'paper-kite': 'parchment-wyvern', 'gate-lion': 'gate-gargoyle' };

/** v2 → v3：補上裝備、擺設、箱子與議價 */
function toV3(old: Loose): Loose {
  const base = defaultSave();
  return { ...old, version: 3, equipment: base.equipment, nest: [], daily: { ...obj(old.daily), haggled: null }, progress: { ...obj(old.progress), opened: [], restored: (Array.isArray(obj(old.progress).restored) ? (obj(old.progress).restored as unknown[]) : []).map((id) => RENAMED[String(id)] ?? id) } };
}

/** 整份還沒讀懂以前，先看是第幾次存的、哪一版寫的。原文壞到什麼程度都不會出錯 */
export function tagOf(raw: unknown): { rev: number; updatedAt: string; /** 比這個程式新：不可以寫回去 */ later: boolean } {
  const { version, sync } = obj(raw), { rev, updatedAt, app } = obj(sync);
  return { rev: typeof rev === 'number' && rev >= 0 ? Math.floor(rev) : 0, updatedAt: typeof updatedAt === 'string' ? updatedAt : '', later: (typeof version === 'number' && version > 3) || (typeof app === 'string' && newer(app)) };
}

/** 寫進去以前，用讀檔的同一份規則看一遍；回傳哪幾格不合格。先變成文字再看，因為 NaN 寫進去會變成空的 */
export function flawsOf(save: SaveData): string[] {
  const seen = saveSchema.safeParse(JSON.parse(JSON.stringify(save)));
  return seen.success ? [] : seen.error.issues.map((i) => `${i.path.join('.') || '整份'}：${i.message}`);
}

/** 讀檔：升級到現行版本並驗證；失敗時丟出錯誤，由呼叫端保留原檔 */
export function parseSave(raw: unknown): SaveData {
  let data = obj(raw);
  if (typeof data.version === 'number' && data.version > 3) throw new Error('這份存檔來自較新的版本');
  if (data.version === 1) data = toV2(data);
  if (data.version === 2) data = toV3(data);
  const save = saveSchema.parse(data);
  for (const p of Object.values(save.progress.subjects)) p.reach ||= reachFrom(save.player.grade, p);
  // 從前可以直接從第五卷讀起：記下讀到的那一卷，路才不會封起來
  if (save.player.grade > 3) save.progress.flags = [...new Set([...save.progress.flags, volumeFlag(save.player.grade)])];
  // 結尾頁從前不分卷：記成讀的那一卷
  save.progress.flags = [...new Set(save.progress.flags.map((f) => (/^part-(one|two|three)-read$/.test(f) ? `${f}-${save.player.grade >= 5 ? 5 : 3}` : f)))];
  // 舊檔只有累計盞數
  if (!('lampBase' in obj(data.progress)) && save.progress.lighthouses > 0)
    save.progress.lampBase = { grade: save.player.grade, count: Math.min(5, save.progress.lighthouses) };
  save.progress.lighthouses = lightsOf(save);
  // 氣息經驗之前的存檔：照找回過的名字與平常答題的成績換算，已經開的門、練出來的旺度都不會少
  if (!('essence' in obj(data.dragon))) {
    const old = save.dragon.breaths = BREATHS.filter((b) => { const p = save.progress.subjects[BREATH[b].subject]; return save.dragon.breaths.includes(b) || (p.answered >= 30 && p.correct / p.answered >= 0.6); });
    for (const b of BREATHS) {
      const names = met.foes.filter((f) => save.progress.restored.includes(f.id) && breathOf(f.kind as Foe['kind']) === b).length * AIR_XP.first, deep = Math.min(5, Math.floor(save.progress.subjects[BREATH[b].subject].mastery / 20));
      const n = Math.max(names, deep ? AIR_AT[deep - 1]! : 0, old.includes(b) ? AIR_AT[0] : 0);
      if (n) save.dragon.essence[b] = n;
    }
  }
  // 從前只記最後一個結局：那一個確實走完過，補進走過的路；別的沒有證據，不猜
  for (const [id, { ending }] of Object.entries(save.progress.story)) if (ending && !save.progress.endings[id]?.includes(ending)) save.progress.endings[id] = [...save.progress.endings[id] ?? [], ending];
  // 「取過名字」那個記號以前的存檔：名字不是預設的，就是孩子取的
  save.dragon.named ||= save.dragon.name !== UNNAMED.dragon;
  // 名字分開以前的存檔：龍巢那一隻照舊叫原來的名字
  if (!('pet' in data)) save.pet.name = tidy(save.dragon.name);
  // 心石之前的存檔：當時記住氣息就能換的樣子，全部留給孩子
  if (!('forms' in obj(data.dragon))) save.dragon.forms = looksFor(save).flatMap((l) => (l.id === 'silver' ? [] : [l.id]));
  return save;
}
