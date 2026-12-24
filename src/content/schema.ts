/**
 * 內容 Zod schema（草稿版，依 SPEC §4 題庫管線 / §2.21 電子小說）
 *
 * 前後端共用同一份 schema（ARCHITECTURE「內容管線」）：
 * JSON 定版、draft 不進遊戲、pre-commit 只驗變更檔。
 * 題目與劇本皆原創；授權原則見 AGENTS.md / data/SOURCES.md。
 */
import { z } from 'zod';

export const subjectSchema = z.enum([
  'chinese', 'math', 'english', 'science', 'social', 'art', 'health', 'integrated',
]);

/** 適用年級：2＝序章、3–6＝國小、7＝國一（WORLD §8） */
export const gradeSchema = z.number().int().min(2).max(7);

export const questionSchema = z
  .object({
    id: z.string().min(1),
    unitId: z.string().min(1),
    type: z.enum(['choice', 'fill', 'match', 'order', 'truefalse']),
    prompt: z.string().min(1),
    choices: z.array(z.string().min(1)).min(2).optional(),
    /** choice/truefalse 為選項索引；fill 為答案文字 */
    answer: z.union([z.number().int().nonnegative(), z.string().min(1)]),
    explanation: z.string().min(1), // 解析必填（SPEC §4）
    difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    status: z.enum(['draft', 'published']),
    author: z.string().optional(),
    sourceNote: z.string().optional(),
    zhuyin: z.boolean().optional(),
    curriculumCodes: z.array(z.string()).optional(),
    /** 選填附圖：SVG 原始碼。一律以 <img src="data:…"> 載入，不插入 DOM；不得含腳本或外部連結 */
    figure: z
      .string()
      .startsWith('<svg')
      .refine((s) => !/<script|<foreignObject|<image|\son\w+\s*=|(?:href|src)\s*=|url\(\s*['"]?https?:/i.test(s), '附圖含不允許的內容')
      .optional(),
  })
  .superRefine((q, ctx) => {
    if (q.type === 'choice') {
      if (!q.choices) {
        ctx.addIssue({ code: 'custom', path: ['choices'], message: 'choice 題必填 choices' });
      } else if (typeof q.answer !== 'number' || q.answer >= q.choices.length) {
        ctx.addIssue({ code: 'custom', path: ['answer'], message: 'answer 索引超出 choices 範圍' });
      }
    }
  });

export type Question = z.infer<typeof questionSchema>;

/** 一學科一年級一檔（data/questions/<subject>-grade<grade>.json）；外部匯入另存 -<來源> 檔 */
export const questionFileSchema = z.object({
  subject: subjectSchema,
  grade: gradeSchema,
  questions: z.array(questionSchema),
});

export type QuestionFile = z.infer<typeof questionFileSchema>;

/** 只取 published 題進遊戲（draft 排除） */
export function publishedQuestions(file: QuestionFile): Question[] {
  return file.questions.filter((q) => q.status === 'published');
}

// ── 電子小說劇本（SPEC §2.21）─────────────────────────────

export const exprSchema = z.enum([
  'neutral', 'smile', 'gentle', 'surprised', 'sad', 'determined', 'sleepy', 'hungry', 'excited',
]);

const effectSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('bond'), delta: z.number() }),
  z.object({ kind: z.literal('flag'), flag: z.string().min(1) }),
  z.object({ kind: z.literal('coins'), amount: z.number().int().nonnegative() }),
  z.object({ kind: z.literal('decoration'), id: z.string().min(1) }),
]);

/** 閱讀題（WORLD §6.3）：四層次，答案必須能從殘卷文本找到根據 */
export const readingQuestionSchema = z
  .object({
    id: z.string().min(1),
    level: z.enum(['retrieve', 'infer', 'interpret', 'evaluate']),
    prompt: z.string().min(1),
    choices: z.array(z.string().min(1)).length(4),
    answer: z.number().int().min(0).max(3),
    explanation: z.string().min(1),
  })
  .refine((q) => new Set(q.choices).size === q.choices.length, { message: '選項不可重複' });

export type ReadingQuestion = z.infer<typeof readingQuestionSchema>;

const storyNodeSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('narration'),
    scene: z.string().optional(),
    text: z.string().min(1),
    next: z.string().min(1),
  }),
  z.object({
    type: z.literal('line'),
    speaker: z.string().min(1),
    expr: exprSchema.optional(),
    text: z.string().min(1),
    zhuyin: z.string().optional(),
    next: z.string().min(1),
  }),
  /** 殘卷：推動劇情的閱讀測驗文本 */
  z.object({
    type: z.literal('passage'),
    title: z.string().min(1),
    text: z.string().min(1),
    glossary: z.array(z.object({ word: z.string().min(1), meaning: z.string().min(1) })).optional(),
    questions: z.array(readingQuestionSchema).min(2).max(6),
    next: z.string().min(1),
  }),
  z.object({
    type: z.literal('choice'),
    prompt: z.string().min(1),
    options: z
      .array(
        z.object({
          text: z.string().min(1),
          next: z.string().min(1),
          effects: z.array(effectSchema).optional(),
        }),
      )
      .min(2),
  }),
  z.object({
    type: z.literal('branch'),
    if: z.object({ flag: z.string().min(1) }),
    then: z.string().min(1),
    else: z.string().min(1),
  }),
  z.object({
    type: z.literal('ending'),
    endingId: z.string().min(1),
    title: z.string().min(1),
    rewards: z.array(effectSchema).optional(),
  }),
]);

export type StoryNode = z.infer<typeof storyNodeSchema>;

/** 一章一檔 JSON（src/content/story/<chapterId>.json） */
export const storyChapterSchema = z
  .object({
    chapterId: z.string().min(1),
    title: z.string().min(1),
    /** draft 不進正式遊戲 */
    status: z.enum(['draft', 'published']),
    gradeBand: z.tuple([gradeSchema, gradeSchema]),
    unlock: z.object({ type: z.string().min(1) }).passthrough(),
    cover: z.string().optional(),
    startNode: z.string().min(1),
    nodes: z.record(z.string(), storyNodeSchema),
    scenes: z
      .record(
        z.string(),
        z.object({
          background: z.string(),
          actors: z.array(z.object({ id: z.string(), pos: z.enum(['left', 'center', 'right']) })),
        }),
      )
      .optional(),
  })
  .superRefine((ch, ctx) => {
    // 節點參照完整性：next/選項指向不存在節點 = 驗證失敗（SPEC §2.21）
    const ids = new Set(Object.keys(ch.nodes));
    const check = (target: string, path: (string | number)[]) => {
      if (!ids.has(target)) {
        ctx.addIssue({ code: 'custom', path, message: `指向不存在的節點 ${target}` });
      }
    };
    check(ch.startNode, ['startNode']);
    for (const [id, node] of Object.entries(ch.nodes)) {
      if (node.type === 'narration' || node.type === 'line' || node.type === 'passage') {
        check(node.next, ['nodes', id, 'next']);
      }
      if (node.type === 'passage') {
        for (const g of node.glossary ?? []) {
          if (!node.text.includes(g.word)) {
            ctx.addIssue({ code: 'custom', path: ['nodes', id, 'glossary'], message: `釋義詞「${g.word}」不在文本中` });
          }
        }
      }
      if (node.type === 'choice') node.options.forEach((o, i) => check(o.next, ['nodes', id, 'options', i, 'next']));
      if (node.type === 'branch') {
        check(node.then, ['nodes', id, 'then']);
        check(node.else, ['nodes', id, 'else']);
      }
    }
    if (!Object.values(ch.nodes).some((n) => n.type === 'ending')) {
      ctx.addIssue({ code: 'custom', path: ['nodes'], message: '章節至少需要一個 ending 節點' });
    }
  });

export type StoryChapter = z.infer<typeof storyChapterSchema>;

// ── 王國全圖（docs/world-map.md）────────────────────────────

const pointSchema = z.tuple([z.number(), z.number()]);
const placeSchema = z.object({ id: z.string().min(1), name: z.string().min(1), at: pointSchema });
const stopSchema = z.object({ grade: gradeSchema, name: z.string().min(1), at: pointSchema });

export const kingdomSchema = z
  .object({
    size: pointSchema,
    title: z.string().min(1),
    year: z.number().int(),
    center: placeSchema,
    practice: placeSchema.extend({ grade: gradeSchema }),
    finale: placeSchema.extend({ grade: gradeSchema, hidden: z.literal(true) }),
    regions: z.array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        /** 該塔守護的學問，只供家長報告與編劇參考；抽題依對手種類（WORLD §7.2.1） */
        subject: subjectSchema,
        tower: z.string().min(1),
        master: z.string().min(1),
        stops: z.array(stopSchema).min(1),
      }),
    ),
    villages: z.array(placeSchema),
  })
  .superRefine((k, ctx) => {
    const places = [k.center, k.practice, k.finale, ...k.villages, ...k.regions.flatMap((r) => r.stops)];
    for (const p of places) {
      if (p.at[0] < 0 || p.at[1] < 0 || p.at[0] > k.size[0] || p.at[1] > k.size[1]) {
        ctx.addIssue({ code: 'custom', message: `${p.name} 的座標超出地圖` });
      }
    }
    const names = places.map((p) => p.name);
    for (const n of new Set(names.filter((x, i) => names.indexOf(x) !== i))) {
      ctx.addIssue({ code: 'custom', message: `地名重複：${n}` });
    }
  });

export type Kingdom = z.infer<typeof kingdomSchema>;
