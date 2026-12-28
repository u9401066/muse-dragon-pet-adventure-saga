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
    /** 只有「規則消失以後會算成多少」的題才有：規則回來以後的正確答案，寫法和選項一樣 */
    real: z.string().min(1).optional(),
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

const heardWord = z.union([z.tuple([z.string().min(1), z.string().min(1)]), z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)])]);
/** 聽過的海語（src/content/heard）：從劇本裡挑出來、逐句看過的英文句子，一個年級一檔 */
export const heardFileSchema = z.object({
  grade: gradeSchema,
  lines: z.array(z.object({
    /** 編號寫進題號，定了就不改；刪掉的號碼不再用 */
    n: z.number().int().min(1).max(9999),
    /** 出處：劇本/節點 */
    at: z.string().regex(/^[a-z0-9-]+\/\w+$/),
    en: z.string().min(1),
    zh: z.string().min(1),
    /** 劇本那一格的中文多說或少說了，直接照這一句英文翻 */
    own: z.literal(true).optional(),
    /** 考的字：英文、字義；這一句的中文說法和字義不同時，再寫第三欄 */
    w: heardWord,
    /** 三個誘答字，寫法相同；換進句子裡也要通順 */
    x: z.array(heardWord).length(3),
    /** 三種排錯的字序：錯的種類、放錯的是第幾個字，接著是字序（36 進位） */
    o: z.array(z.string().regex(/^[apdntqvsb][0-9a-z]+$/)).length(3).optional(),
  })).min(1),
});
export type HeardFile = z.infer<typeof heardFileSchema>;
export type HeardLine = HeardFile['lines'][number];
export type HeardWord = HeardLine['w'];

/** 只取 published 題進遊戲（draft 排除） */
export function publishedQuestions(file: QuestionFile): Question[] {
  return file.questions.filter((q) => q.status === 'published');
}

// ── 電子小說劇本（SPEC §2.21）─────────────────────────────

export const exprSchema = z.enum([
  'weary', 'exposed', 'lit',
  'neutral', 'smile', 'gentle', 'surprised', 'sad', 'determined', 'sleepy', 'hungry', 'excited',
]);

const effectSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('bond'), delta: z.number() }),
  z.object({ kind: z.literal('flag'), flag: z.string().min(1) }),
  /** 改讀到第幾卷。新書一律從第一卷讀起，現在沒有劇本用 */
  z.object({ kind: z.literal('grade'), grade: z.union([z.literal(3), z.literal(5)]) }),
  z.object({ kind: z.literal('coins'), amount: z.number().int().nonnegative() }),
  z.object({ kind: z.literal('decoration'), id: z.string().min(1) }),
  z.object({ kind: z.literal('item'), id: z.string().min(1) }),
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

/** 英文配音與聽寫字（docs/english-voice.md） */
const voiced = { en: z.string().min(1).optional(), listen: z.string().min(1).optional() };

/** 重演往事時分清楚兩邊（docs/story-format.md「重演」）：tried 是我們現在試排的，不算發生過；record 是有紀錄或親身經歷的人說的 */
export const markSchema = z.enum(['tried', 'record']);
const marked = { mark: markSchema.optional() };

/** 想法的腳印（docs/first-principles.md）：看見什麼、先猜什麼、哪裡對不上、原來怎麼回事 */

const storyNodeSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('narration'),
    scene: z.string().optional(),
    text: z.string().min(1),
    /** 文字上面放冒險的龍現在的樣子，帶著認名的紋路（src/ui/DragonFigure.tsx） */ show: z.enum(['dragon', /** 小山丘上的望海鏡，已經喚名，可以對準塔再放大 */ 'lookout']).optional(),
    ...voiced, ...marked,
    next: z.string().min(1),
  }),
  z.object({
    type: z.literal('line'),
    speaker: z.string().min(1),
    expr: exprSchema.optional(),
    text: z.string().min(1),
    zhuyin: z.string().optional(),
    ...voiced, ...marked,
    next: z.string().min(1),
  }),
  /** 殘卷：推動劇情的閱讀測驗文本 */
  z.object({
    type: z.literal('passage'),
    /** 寫在什麼上面。平常由頁名判斷（src/ui/hand.ts），判斷不出來的才寫 */
    hand: z.enum(['letter', 'notice', 'stone', 'slate', 'page']).optional(),
    /** 只有主角讀得到的字：別人看是空白，或淡得快沒了；第一次打開會慢慢浮出來 */
    ink: z.literal('lost').optional(),
    title: z.string().min(1),
    text: z.string().min(1),
    glossary: z.array(z.object({ word: z.string().min(1), meaning: z.string().min(1) })).optional(),
    questions: z.array(readingQuestionSchema).min(2).max(6),
    next: z.string().min(1),
  }),
  /** 小說頁：章回式的長篇敘事，不附題目；插圖登記在 src/ui/art.ts 的 TALES */
  z.object({
    type: z.literal('tale'),
    title: z.string().min(1),
    text: z.string().min(1),
    glossary: z.array(z.object({ word: z.string().min(1), meaning: z.string().min(1) })).optional(),
    next: z.string().min(1),
  }),
  /** 劇情戰：foe 對應 src/content/foes.json；落敗可重來，勝利才往下走 */
  /** tune：只有這一場改變的條件。年級、體力比例，以及要喊的真名（一個名字分幾次念時，每一場念一段） */
  z.object({ type: z.literal('battle'), foe: z.string().min(1), tune: z.object({ level: gradeSchema.optional(), share: z.number().min(0.1).max(1).optional(), verse: z.string().regex(/^(\p{Script=Han}{8}){1,2}$/u, '真名要八個字，或兩排十六個字').optional(), /** 這一場贏了也還沒念完：結算時改寫這一句，也不算復名 */ part: z.string().min(8).max(60).optional() }).strict().optional(), next: z.string().min(1) }),
  z.object({
    type: z.literal('choice'),
    prompt: z.string().min(1),
    ...marked,
    options: z
      .array(
        z.object({
          text: z.string().min(1),
          next: z.string().min(1),
          effects: z.array(effectSchema).optional(),
        }),
      )
      .min(2),
    /** 桌上的東西：次序不變，看過的還能再看 */
    table: z.boolean().optional(),
  }),
  /** 對證：對方說一段話，從證物裡選出與它矛盾的那一份（docs/story-format.md） */
  z.object({
    type: z.literal('testify'),
    speaker: z.string().min(1),
    prompt: z.string().min(1),
    ...marked,
    /** 問完了，對方還是不改主意。畫面不說「說錯了」，也不換成讓步的樣子 */
    unmoved: z.literal(true).optional(),
    /** evidence 只寫在站不住腳的那幾句；值為下面 evidence 的 id */
    claims: z.array(z.object({ text: z.string().min(1), evidence: z.string().optional(), /** 被指出之後他說的話 */ reply: z.string().optional() })).min(2).max(5),
    evidence: z.array(z.object({ id: z.string().min(1), title: z.string().min(1), quote: z.string().min(1) })).min(2).max(6),
    next: z.string().min(1),
  }),
  /** 排出先後：items 依正確順序寫，畫面會打亂 */
  z.object({
    type: z.literal('order'),
    prompt: z.string().min(1),
    items: z.array(z.string().min(1)).min(3).max(6),
    /** 取代「依照發生的先後點選」那句說明，例如照圖紙的步驟排 */
    hint: z.string().min(1).max(40).optional(),
    explanation: z.string().min(1),
    next: z.string().min(1),
  }),
  /** 拼回去：撕碎的信或破掉的木牌。pieces 依正確位置寫（由左到右、由上到下），畫面會打散 */
  z.object({
    type: z.literal('mend'),
    prompt: z.string().min(1),
    title: z.string().min(1).max(16),
    /** 一列幾片：1 為一條一條，2 為左右兩半 */
    cols: z.number().int().min(1).max(2),
    pieces: z.array(z.string().min(1).max(28)).min(3).max(8),
    explanation: z.string().min(1),
    next: z.string().min(1),
  }),
  /** 填回去：點字卡，把缺的名字填進空格。almost 是另一個說得通的答案，填了有人回話，再填一次 */
  z.object({
    type: z.literal('recall'),
    /** lookout：叫的是小山丘上的望海鏡。填對名字，鏡片上的霧才散（src/ui/LookoutCall.tsx） */
    show: z.literal('lookout').optional(),
    prompt: z.string().min(1),
    answer: z.string().min(2).max(6),
    tiles: z.array(z.string().length(1)).min(4).max(14),
    /** 陪在旁邊看的紀錄 */
    notes: z.array(z.object({ title: z.string().min(1), quote: z.string().min(1) })).max(6).optional(),
    almost: z.array(z.object({ text: z.string().min(1).max(6), reply: z.string().min(1) })).optional(),
    /** 填別的字時說的話 */
    miss: z.string().min(1),
    explanation: z.string().min(1),
    next: z.string().min(1),
  }),
  /**
   * 自己寫：keep 為 name 是孩子的名字（文本裡的 {name} 會換成它），dragon 是他給龍取的名字（{dragon}），margin 是寫在書頁邊的一句話，只留在這臺裝置。
   * first 是第一次報名字，已經有自己的名字就不改
   */
  z.object({ type: z.literal('write'), prompt: z.string().min(1), hint: z.string().min(1).max(60).optional(), keep: z.enum(['name', 'dragon', 'margin']), first: z.literal(true).optional(), next: z.string().min(1) }),
  /** 分岔：flag 可用劇情旗標，或「done:<章節或支線 id>」「done:<id>:<結局 id>」 */
  z.object({
    type: z.literal('branch'),
    if: z.object({ flag: z.string().min(1) }),
    then: z.string().min(1),
    else: z.string().min(1),
    /** 出版以後才加的分岔。舊存檔沒有記，往回看時走 else，所以 else 要接從前就有的內容 */
    late: z.boolean().optional(),
  }),
  /** 可以在這裡把書闔上，也可以接著往 next 翻（docs/ending-program.md 第 4 項）。不是 ending：故事沒有往下一幕走 */
  z.object({
    type: z.literal('close'),
    road: z.string().min(1),
    title: z.string().min(1),
    entry: z.string().min(40).max(150),
    /** 用哪一頁的插圖 */
    page: z.string().min(1).optional(),
    next: z.string().min(1),
  }),
  z.object({
    type: z.literal('ending'),
    endingId: z.string().min(1),
    title: z.string().min(1),
    /** 手札日記：這件事的起頭、轉折和結果，寫成一段話，不貼標籤 */
    entry: z.string().min(40).max(150),
    rewards: z.array(effectSchema).optional(),
  }),
]);

export type StoryNode = z.infer<typeof storyNodeSchema>;

/** 要填進名字的地方 */
const BLANKS = /\{(name|dragon)\}/;

/** 節點參照完整性：next／選項指向不存在的節點就是錯誤（SPEC §2.21） */
function checkNodes(ch: { nodes: Record<string, StoryNode>; startNode?: string | undefined }, ctx: z.RefinementCtx): void {
  const ids = new Set(Object.keys(ch.nodes)), bad = (message: string, ...path: (string | number)[]) => ctx.addIssue({ code: 'custom', path, message });
  const check = (target: string, ...path: (string | number)[]) => { if (!ids.has(target)) bad(`指向不存在的節點 ${target}`, ...path); };
  if (ch.startNode) check(ch.startNode, 'startNode');
  for (const [id, node] of Object.entries(ch.nodes)) {
    if ('next' in node) check(node.next, 'nodes', id, 'next');
    if (node.type === 'passage' || node.type === 'tale')
      for (const g of node.glossary ?? []) if (!node.text.includes(g.word)) bad(`釋義詞「${g.word}」不在文本中`, 'nodes', id, 'glossary');
    if ((node.type === 'line' || node.type === 'narration') && node.listen && !(node.en ?? '').toLowerCase().match(/[a-z'-]+/g)?.includes(node.listen.toLowerCase())) bad(`聽寫字「${node.listen}」不在英文台詞裡`, 'nodes', id, 'listen');
    if (node.type === 'choice') node.options.forEach((o, i) => check(o.next, 'nodes', id, 'options', i, 'next'));
    if (node.type === 'branch') { check(node.then, 'nodes', id, 'then'); check(node.else, 'nodes', id, 'else'); }
    if (node.type === 'testify') {
      const known = new Set(node.evidence.map((e) => e.id)), wrong = node.claims.filter((c) => c.evidence);
      if (wrong.length === 0) bad('對證至少要有一句站不住腳的話', 'nodes', id, 'claims');
      for (const c of wrong) { if (!known.has(c.evidence!)) bad(`找不到證物 ${c.evidence}`, 'nodes', id, 'claims'); if (!c.reply) bad('被指出的那句話需要 reply', 'nodes', id, 'claims'); }
    }
    if (node.type === 'order' && new Set(node.items).size !== node.items.length) bad('排序的項目不可重複', 'nodes', id, 'items');
    if (node.type !== 'narration' && node.type !== 'line' && BLANKS.test(JSON.stringify(node))) bad('{name}、{dragon} 只能寫在旁白和台詞裡', 'nodes', id);
    if (node.type === 'recall') {
      const spare = [...node.tiles], fits = [...node.answer].every((c) => { const i = spare.indexOf(c); if (i >= 0) spare.splice(i, 1); return i >= 0; });
      if (!fits) bad('字卡湊不出答案', 'nodes', id, 'tiles');
      for (const a of node.almost ?? []) if (a.text === node.answer || [...a.text].some((c) => !node.tiles.includes(c))) bad(`字卡湊不出「${a.text}」`, 'nodes', id, 'almost');
    }
    if (node.type === 'mend') {
      if (new Set(node.pieces).size !== node.pieces.length) bad('碎片的字不可重複', 'nodes', id, 'pieces');
      if (node.pieces.length % node.cols) bad('碎片的數量排不滿每一列', 'nodes', id, 'pieces');
    }
  }
  if (!Object.values(ch.nodes).some((n) => n.type === 'ending')) bad('至少需要一個 ending 節點', 'nodes');
}
/** 這份劇本新登場的人物：代號 → 顯示的名字。代號同時是立繪與小人的名稱 */
const castSchema = z.record(z.string().regex(/^[a-z-]+$/), z.string().min(1).max(8)).optional();

/** 一章一檔 JSON（src/content/story/<chapterId>.json） */
const curriculumSchema = z.array(z.string().regex(/^[國英數自社健藝綜本] \S+/));

/** 手札小註：用現在的話說出故事裡的事在真實世界是什麼（docs/notes.md）。sources 平常收著，按「這是真的嗎？」才看得到（docs/truth.md） */
const remarkSchema = z.object({
  title: z.string().min(1).max(16), text: z.string().min(60).max(420), sources: z.array(z.string().url()).min(1),
  /** place 地方與從前、wild 山海鳥獸、why 東西的道理、word 字與話、life 過日子 */
  kind: z.enum(['place', 'wild', 'why', 'word', 'life']).default('place'),
  /** 手稿圖 assets/notes/<代號>.webp 上要標的字，由程式疊上去；位置在 assets/notes/marks.json */
  sketch: z.array(z.string().min(1).max(8)).min(2).max(5).optional(),
});
export type Remark = z.infer<typeof remarkSchema>;

export const storyChapterSchema = z
  .object({
    chapterId: z.string().min(1),
    title: z.string().min(1),
    /** 對應的課綱條目，「科 代碼」；給編劇與家長頁用，不顯示給孩子 */
    curriculum: curriculumSchema.optional(),
    remark: remarkSchema.optional(),
    /** draft 不進正式遊戲 */
    status: z.enum(['draft', 'published']),
    gradeBand: z.tuple([gradeSchema, gradeSchema]),
    unlock: z.object({ type: z.string().min(1) }).passthrough(),
    cover: z.string().optional(),
    cast: castSchema,
    startNode: z.string().min(1),
    nodes: z.record(z.string(), storyNodeSchema),
    scenes: z.record(z.string(), z.object({
      background: z.string(),
      actors: z.array(z.object({ id: z.string(), pos: z.enum(['left', 'center', 'right']) })),
    })).optional(),
  })
  .superRefine(checkNodes);

export type ReadingLevel = 'retrieve' | 'infer' | 'interpret' | 'evaluate';
export type StoryChapter = z.infer<typeof storyChapterSchema>;

// ── 書庫：獨立短篇閱讀（docs/reading.md）──────────────────────

/** 各年級的篇幅與題數（不含標點以外的空白） */
export const READING_RULES: Record<number, { min: number; max: number; questions: number }> = {
  3: { min: 300, max: 560, questions: 4 },
  4: { min: 400, max: 760, questions: 4 },
  5: { min: 550, max: 1100, questions: 5 },
  6: { min: 700, max: 1300, questions: 5 },
  7: { min: 800, max: 1600, questions: 5 },
};
/** 海語讀物（編號 s 開頭）的篇幅以英文字數計 */
export const SEA_RULES: Record<number, { min: number; max: number; questions: number }> = { 3: { min: 45, max: 80, questions: 4 }, 5: { min: 100, max: 180, questions: 5 } };
export const isSea = (r: { readingId: string }): boolean => r.readingId.startsWith('s');
export const englishWords = (s: string): number => s.match(/[A-Za-z0-9]+(?:['’][A-Za-z]+)*/g)?.length ?? 0;
const HAN = /[\u3400-\u9fff]/;
const OUT_OF_WORLD = ['學科', '年級', '單元', '關卡', 'Boss', '小朋友', '同學們', '手機', '電腦', '火車', '電燈', '警察', '先生', '燈籠', '竹簡', '毛筆', '玉米', '馬鈴薯', '番茄', '辣椒', '上帝', '教堂', '聖誕'];

/** 只有東方書信可以用的詞 */
const EAST_ONLY = new Set(['先生', '燈籠', '竹簡', '毛筆']);

type Bad = (message: string, ...path: (string | number)[]) => void;
/** 海語讀物多出來的規矩（docs/reading.md「海語讀物」） */
function checkSea(r: { grade: number; text: string; translation?: string | undefined; glossary: readonly unknown[]; questions: readonly ReadingQuestion[] }, bad: Bad): void {
  const flat = (s: string) => s.replace(/\s+/g, ' ').toLowerCase(), text = flat(r.text);
  if (HAN.test(r.text)) bad('海語讀物的正文只寫英文', 'text');
  if (r.glossary.length < 4) bad('海語讀物的釋義至少 4 個', 'glossary');
  if (r.translation && r.translation.split('\n\n').length !== r.text.split('\n\n').length) bad('中文對照的段落數要和英文一樣', 'translation');
  const asked = r.questions.filter((q) => !HAN.test(q.prompt)).length;
  if (r.grade === 3 ? asked > 0 : asked * 2 < r.questions.length) bad(r.grade === 3 ? '三年級的題目用中文問' : '五年級至少一半的題目用英文問', 'questions');
  r.questions.forEach((q, i) => {
    if (!HAN.test(q.explanation)) bad('解說用中文寫', 'questions', i, 'explanation');
    const quoted = [...q.explanation.matchAll(/“([^”]*[A-Za-z][^”]*)”/g)].map((m) => flat(m[1]!));
    if (!quoted.length) bad('解說要引用英文原句，用 “ ” 括起來', 'questions', i, 'explanation');
    for (const s of quoted) if (!text.includes(s) && !text.includes(s.replace(/[.,!?]$/, ''))) bad(`解說引用的句子不在文章裡：${s}`, 'questions', i, 'explanation');
  });
}

export const readingSchema = z
  .object({
    /** r＝洛恩的文字；e＝雁歸驛的東方書信（docs/east-letters.md）；s＝海民的海語 */
    readingId: z.string().regex(/^[res][3-7]-\d{3}$/),
    grade: z.number().int().min(3).max(7),
    genre: z.enum(['tale', 'letter', 'record', 'guide', 'notice', 'ballad', 'bestiary', 'debate']),
    /** 中文最多 16 字；海語最多 32 個字母 */
    title: z.string().min(1).max(32),
    /** 在哪裡找到它：給玩家看的一句話 */
    found: z.string().min(1).max(40),
    source: z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('original') }),
      z.object({ kind: z.literal('public-domain'), work: z.string().min(1), author: z.string().min(1), note: z.string().min(1) }),
    ]),
    text: z.string().min(1),
    /** 海語讀物的中文對照，段落和 text 一一對應。答完題目才看得到 */
    translation: z.string().min(1).optional(),
    glossary: z.array(z.object({ word: z.string().min(1), meaning: z.string().min(1) })).min(2).max(8),
    questions: z.array(readingQuestionSchema),
    remark: remarkSchema.optional(),
    /** draft 只存在 repo；verified 才會進遊戲 */
    status: z.enum(['draft', 'verified']),
  })
  .superRefine((r, ctx) => {
    const bad = (message: string, ...path: (string | number)[]) => ctx.addIssue({ code: 'custom', path, message });
    const sea = isSea(r), rule = (sea ? SEA_RULES : READING_RULES)[r.grade], size = sea ? englishWords(r.text) : r.text.replace(/\s/g, '').length;
    if (!rule) return bad('海語讀物目前只有三年級和五年級', 'grade');
    if (r.readingId[1] !== String(r.grade)) bad('編號的年級與 grade 不符', 'readingId');
    if (size < rule.min || size > rule.max) bad(`${r.grade} 年級篇幅應為 ${rule.min}–${rule.max} 字，目前 ${size} 字`, 'text');
    if (r.questions.length !== rule.questions) bad(`${r.grade} 年級應有 ${rule.questions} 題`, 'questions');
    for (const w of OUT_OF_WORLD) if (!(r.readingId.startsWith('e') && EAST_ONLY.has(w)) && (r.text.includes(w) || r.title.includes(w))) bad(`出現不合世界觀的詞「${w}」`, 'text');
    for (const g of r.glossary) if (!(sea ? new RegExp(`\\b${g.word}\\b`, 'i').test(r.text) : r.text.includes(g.word))) bad(`釋義詞「${g.word}」不在文本中`, 'glossary');
    const levels = r.questions.map((q) => q.level), need = r.grade >= 5 ? ['infer', 'interpret', 'evaluate'] : ['retrieve', 'infer', 'interpret'];
    for (const l of need) if (!levels.includes(l as (typeof levels)[number])) bad(`缺少 ${l} 層次的題目`, 'questions');
    r.questions.forEach((q, i) => { if (q.id !== `read-${r.readingId}-${i + 1}`) bad(`題號應為 read-${r.readingId}-${i + 1}`, 'questions', i, 'id'); });
    if (!sea && r.title.length > 16) bad('標題最多 16 字', 'title');
    if (sea !== !!r.translation) bad('海語讀物要有中文對照，其他讀物不用', 'translation');
    if (sea) checkSea(r, bad);
    // 正解明顯最長會被猜到：全篇最多一題。英文選項一個字母窄，差到 12 個才算
    const obvious = r.questions.filter((q) => { const gap = q.choices.every((c) => !HAN.test(c)) ? 12 : 4, n = q.choices.map((c) => c.length), own = n[q.answer]!; return n.every((x, i) => i === q.answer || own >= x + gap); });
    if (obvious.length > 1) bad('太多題的正解明顯比其他選項長，容易猜中', 'questions');
  });
export type Reading = z.infer<typeof readingSchema>;

// ── 王國全圖（docs/world-map.md）────────────────────────────

const pointSchema = z.tuple([z.number(), z.number()]);
const placeSchema = z.object({ id: z.string().min(1), name: z.string().min(1), at: pointSchema });
const stopSchema = z.object({ grade: gradeSchema, name: z.string().min(1), at: pointSchema });

export const kingdomSchema = z
  .object({
    size: pointSchema,
    title: z.string().min(1),
    year: z.number().int(),
    /** 1 單位＝kmPerUnit 公里；latHalf／lonHalf 為半度的單位數；本初子午線通過長明塔；pxPerUnit 為行走時的放大倍率 */
    geo: z.object({ kmPerUnit: z.number().positive(), latHalf: z.number().positive(), lonHalf: z.number().positive(), centerLat: z.number(), cell: z.number().positive(), pxPerUnit: z.number().positive() }),
    center: placeSchema,
    practice: placeSchema.extend({ grade: gradeSchema }),
    /** after：走完哪一幕，大地圖上才出現名字；在那以前只有一片白 */
    finale: placeSchema.extend({ grade: gradeSchema, hidden: z.literal(true), after: z.string().min(1).optional() }),
    /** 故事走到那裡才出現的地點，不算在五區的四站裡。within：疊在哪個地點裡面，從那裡走進去 */
    later: z.array(placeSchema.extend({ grade: gradeSchema, after: z.string().min(1).optional(), within: z.string().min(1).optional() })).optional(),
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
    const places = [k.center, k.practice, k.finale, ...(k.later ?? []), ...k.villages, ...k.regions.flatMap((r) => r.stops)];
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

/** 大地圖地形格：. 平原 t 森林（慢） = 大道（快） b 航線 ^ 山崖 ~ 水 ? 白蝕（後三者不可走） */
export const terrainSchema = z.object({
  cell: z.number().positive(),
  terrain: z.array(z.string().regex(/^[.t=b^~?]+$/)).min(1),
});
export type Terrain = z.infer<typeof terrainSchema>;

const line = z.array(z.tuple([z.number(), z.number()])).min(2);
/** 全圖的地理折線，由 scripts/maps/draw-kingdom.ts 產生；行走的世界由它長出來（src/engine/realm.ts） */
export const shapeSchema = z.object({
  land: line, isles: z.array(line), lake: line, rivers: z.array(line), oldRiver: line, cliffs: z.array(line), forest: line,
  roads: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), pts: line })), lanes: z.array(line),
});
/** 大道旁的小站（docs/stations.md）。region 是大區代號；crown 是都城四周 */
export const stationFileSchema = z.object({
  stations: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1), region: z.string().regex(/^[a-z0-9-]+$/), grade: z.number().int().min(3).max(7), at: z.tuple([z.number(), z.number()]) })).min(1),
});
export type Station = z.infer<typeof stationFileSchema>['stations'][number];

// ── 故事寫死的天氣（src/content/story-weather.json，規則在 src/engine/weather.ts） ──

/** done:<幕> 整幕讀完、past:<幕>:<n> 前 n 段讀完、open:<幕>:<n> 第 n 段（從 0 數）讀了第一句、flag:<旗標> */
const weatherToken = z.string().regex(/^(done:[a-z0-9-]+|(past|open):[a-z0-9-]+:\d+|flag:[a-z0-9:-]+)$/);
/** 外層有一個成立就算，內層要全部成立 */
const weatherWhen = z.array(z.array(weatherToken).min(1)).min(1);
export const storyWeatherSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** 主線蓋過支線，支線蓋過路邊故事；daily 每天都有，最弱 */
  kind: z.enum(['main', 'side', 'road', 'daily']),
  from: weatherWhen.optional(), until: weatherWhen.optional(),
  /** 王國地圖的位置和半徑。place 是城鎮、小站的代號，或「大區#第幾個路口」 */
  where: z.array(z.object({ place: z.string().optional(), name: z.string().min(1), at: z.tuple([z.number(), z.number()]), r: z.number().positive() }).strict()).min(1),
  // 下面每一欄沒寫就是故事沒指定，往下一筆找
  rain: z.enum(['none', 'light', 'some', 'heavy']).optional(), /** 只下在路口東邊 */ eastOnly: z.literal(true).optional(),
  /** 正在下雪 */ snow: z.boolean().optional(), /** 地上有雪 */ lying: z.literal(true).optional(),
  fog: z.enum(['none', 'thin', 'thick']).optional(), /** 每天幾點到幾點起霧 */ fogHours: z.tuple([z.number(), z.number()]).optional(),
  wind: z.enum(['strong', 'calm']).optional(), /** 往哪邊吹 */ blow: z.tuple([z.number(), z.number()]).optional(),
  /** 漲、乾河床不來水、乾河床來水、上游來的洪水、潮位高 */ water: z.enum(['rise', 'low', 'bed', 'upstream', 'tide']).optional(),
  /** 時間停住 */ still: z.literal(true).optional(),
}).strict().refine((w) => w.kind === 'daily' ? !w.from && !w.until : !!w.from && !!w.until, '要寫什麼時候開始、什麼時候結束');
export const storyWeatherFileSchema = z.object({ pins: z.array(storyWeatherSchema).min(1) }).strict();
export type StoryWeather = z.infer<typeof storyWeatherSchema>;
/** 每一筆的根據：劇本、哪一段、原句。只給檢查用，遊戲不載 */
export const storyWeatherSaidSchema = z.record(z.object({ from: z.string(), until: z.string(), note: z.string().optional(), cites: z.array(z.tuple([z.string(), z.string(), z.string().min(3)])).min(1) }).strict());

// ── 地區地圖與對手 ─────────────────────────────────────

/** 失名者種類；對應的學科見 src/engine/foe.ts（WORLD §7.2.1） */
export const foeKindSchema = z.enum(['stone', 'paper', 'sea', 'wild', 'relic']);

export const foeFileSchema = z.object({
  foes: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      kind: foeKindSchema,
      /** 程度＝年級；大於小孩檔案年級時顯示「困難」 */
      level: gradeSchema,
      hp: z.number().int().positive(),
      power: z.number().int().positive(),
      /** 復原後的稱呼（龍巢「找夥伴練習」） */
      friend: z.string().min(1),
      /** 身高（公尺），等身戰鬥依此縮放；lift 為離地高度 */
      height: z.number().positive(),
      lift: z.number().nonnegative(),
      /** 牠身上的真名，命中後逐字補回。一排八個字，鎮守一章的有兩排 */
      inscription: z.string().regex(/^(\p{Script=Han}{8}){1,2}$/u, '真名要八個字，或兩排十六個字'),
      /** 每幾回合放一次大招（前一回合蓄力） */
      period: z.number().int().min(3),
      moves: z.object({ attack: z.string().min(1), charge: z.string().min(1), heavy: z.string().min(1) }),
      intro: z.string().min(1),
      restored: z.string().min(1),
      /** 首領擺出守勢時，要拿讀過的東西給牠看（docs/battle-depth.md）。item 是證據或文件的代號 */
      proofs: z.array(z.object({
        stance: z.string().min(1), ask: z.string().min(1),
        options: z.array(z.object({ item: z.string().min(1), right: z.boolean(), reply: z.string().min(1).max(90) })).length(3)
          .refine((o) => o.filter((x) => x.right).length === 1, '三樣證據要剛好一樣是對的'),
      })).max(3).optional(),
    }),
  ),
});
export type Foe = z.infer<typeof foeFileSchema>['foes'][number];

const zoneObjectSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['building', 'npc', 'clue', 'foe', 'chest']),
  sprite: z.string().min(1),
  name: z.string().min(1),
  at: pointSchema,
  size: pointSchema.optional(),
  /** 用失名者的圖登場時的身高（公尺），不寫就照圖鑑；小石像鬼這類小個子才需要 */
  height: z.number().min(0.2).max(4).optional(),
  talk: z.array(z.string().min(1)).optional(),
  /** 故事解開之後改說這些話 */
  later: z.array(z.string().min(1)).optional(),
  /** 只在故事解開之前或之後出現 */
  when: z.enum(['before', 'after']).optional(),
  foe: z.string().optional(),
  /** 和他說完話可以打開的商店（src/content/shops.json） */
  shop: z.string().optional(),
  /** 路砧：看完說明就可以加強裝備（docs/forge.md） */
  forge: z.boolean().optional(),
  /** 箱子裡的東西，只能拿一次 */
  loot: z.object({ coins: z.number().int().positive().optional(), items: z.array(z.string()).optional() }).optional(),
  /** 只給 chest：埋在地下，看不見也不擋路；小龍靠近時會聞到，挖開才出現 */
  buried: z.boolean().optional(),
  /** 建築的門：at 是建築最下排的一格，to 是 rooms 裡的 id，label 是按鈕文字；needs（done:…）沒達成前門打不開，只能讀 talk */
  door: z.object({ at: pointSchema, to: z.string().min(1), label: z.string().min(1).optional(), needs: z.string().regex(/^done:/).optional() }).optional(),
  /** 鎮民依序走過的點，走完回到 at 再開始 */
  path: z.array(pointSchema).min(1).max(3).optional(),
});

/** 室內：W 牆 _ 木地板 : 石板 D 門口（每間剛好一格，在最下排） */
const roomSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  rows: z.array(z.string().regex(/^[W_:D]+$/)).min(3),
  /** 進門後站的位置 */
  spawn: pointSchema,
  /** 出口門；走到這裡回到建築門外 */
  door: pointSchema,
  objects: z.array(zoneObjectSchema),
});
export type Room = z.infer<typeof roomSchema>;

/** 線索的樣子：boot 鞋印、hoof 蹄印、paw 有爪痕的獸足、pad 沒有爪痕的圓腳印；bell 只聽得到鐘聲 */
const printSchema = z.enum(['boot', 'hoof', 'paw', 'pad', 'bell']);
const waySchema = z.array(pointSchema).min(2).max(10);
/** 跟著線索找到目標：地圖上不標出位置，走近才看得見腳印。others 是別人留下的，走到底會說一句話 */
const trailSchema = z.object({ mark: printSchema, way: waySchema, others: z.array(z.object({ mark: printSchema.exclude(['bell']), way: waySchema, note: z.string().min(1).max(40) })).max(3).optional() });
export type Trail = z.infer<typeof trailSchema>;
/** 一段劇情：碰到 object 時從節點 at 開始，走到 until 之前停下；object 可以在室內 */
const beatSchema = z.object({ object: z.string().min(1), at: z.string().min(1), until: z.string().optional(), objective: z.string().min(1), /** 目標在戶外時才能用 */ trail: trailSchema.optional() });

export const zoneSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    grade: gradeSchema,
    /** 故事開始的地方：不受白蝕影響，排在旅程最前面；劇情走完以前還沒有小龍 */
    home: z.boolean().optional(),
    term: z.enum(['first', 'winter', 'second', 'summer']),
    /** 同一季有兩個以上的地方時，先去哪一個；小的在前，不寫就照檔名 */
    seq: z.number().int().positive().optional(),
    story: z.string().min(1),
    /** 城區：屬於哪一座城（地圖代號）。沒有自己的主線，story 寫那座城的、beats 留空；霧散了沒、大家心情好不好都跟著那座城（docs/small-map.md） */
    ward: z.string().min(1).optional(),
    /** 進入地點時浮現的一行題辭 */
    epigraph: z.string().min(1).max(30).optional(),
    /** 一字一格：# 山壁 T 樹 ~ 水 H 建築（皆不可走） . 草地 = 路 : 石板 B 橋；W _ D 只用在室內 */
    rows: z.array(z.string().regex(/^[#T~H.=:BW_D]+$/)).min(1),
    /** 季節還沒到、暫時走不進去的地方：路口木牌上的字。第一部走完就開；已經走過的存檔不受影響 */
    closed: z.string().min(1).max(60).optional(),
    /** 要先走完哪一幕，這個地方才接得上 */
    after: z.string().min(1).optional(),
    /** 戶外的地面；不寫就是草地 */
    ground: z.literal('snow').optional(),
    /** ~ 畫成什麼；不寫就是長著蘆葦與睡蓮的河。sea 海水，mist 崖外的雲霧 */
    water: z.enum(['sea', 'mist']).optional(),
    spawn: pointSchema,
    lamp: pointSchema,
    objects: z.array(zoneObjectSchema),
    rooms: z.array(roomSchema).optional(),
    /** 出口。at 是最靠邊的一格，通往大地圖；寫了 to 就直接走進那一張圖，門也可以開在城裡（例如長明城的塔門） */
    exits: z.array(z.object({ at: pointSchema, dir: z.enum(['north', 'south', 'east', 'west']), label: z.string().min(1), to: z.string().min(1).optional() })).optional(),
    /** 主線節拍：在哪個物件觸發哪一段劇本 */
    beats: z.array(beatSchema),
  })
  .superRefine((zone, ctx) => {
    const bad = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    const rooms = zone.rooms ?? [];
    for (const { id, rows } of [zone, ...rooms])
      if (rows.some((row) => row.length !== rows[0]!.length)) bad('rows', `${id}：每一列的格數必須相同`);
    const all = [...zone.objects, ...rooms.flatMap((r) => r.objects)].map((o) => o.id);
    for (const id of new Set(all.filter((x, i) => all.indexOf(x) !== i))) bad('objects', `物件 id 重複：${id}`);
    const ids = new Set(all);
    for (const o of [...zone.objects, ...rooms.flatMap((r) => r.objects)]) if (o.buried && (o.kind !== 'chest' || !o.loot)) bad('objects', `${o.id}：只有放了東西的 chest 可以埋起來`);
    for (const b of zone.beats) if (!ids.has(b.object)) bad('beats', `找不到物件 ${b.object}`);
    if (zone.ward && zone.beats.length) bad('beats', '城區沒有自己的主線，beats 要留空');
    const doors = zone.objects.flatMap((o) => (o.door ? [o.door.to] : []));
    for (const to of doors) if (!rooms.some((r) => r.id === to)) bad('rooms', `找不到房間 ${to}`);
    for (const r of rooms) {
      if (doors.filter((to) => to === r.id).length !== 1) bad('rooms', `${r.id} 必須剛好有一扇門通往它`);
      if (r.rows[r.door[1]]?.[r.door[0]] !== 'D') bad('rooms', `${r.id} 的出口門不在 D 格上`);
    }
  });
export type Zone = z.infer<typeof zoneSchema>;
export type ZoneObject = Zone['objects'][number] & { /** 遊戲中才加上：疊在這裡的痕跡 */ left?: readonly Trace[]; /** 遊戲中才加上：樣子換過了，先讀新的字 */ changed?: boolean; /** 遊戲中才加上：牆上改寫的字 */ wall?: Trace['wall']; /** 遊戲中才加上：孩子剛幫過忙，先讀這幾句 */ tended?: readonly string[] };

// ── 託付：支線（docs/story-format.md）──────────────────────────


/** 一條一檔 JSON（src/content/quests/<questId>.json）；劇本節點與主線相同 */

/** 不出聲的句子：靜音那一幕的旁白，以及要填進名字的那一句 */
export const silent = (hush: boolean | undefined, n: { type: string; en?: string | undefined }): boolean => (!!hush && n.type === 'narration') || BLANKS.test(n.en ?? '');
export const questSchema = z
  .object({
    /** q＝支線；m＝主線第二幕以後，同一個地點的故事接著往下走。後來升成主線的支線，編號照舊是 q */
    questId: z.string().regex(/^[qm][3-7]-[a-z0-9-]+$/),
    title: z.string().min(1).max(12),
    grade: gradeSchema,
    /** 對應的課綱條目，「科 代碼」；給編劇與家長頁用，不顯示給孩子 */
    curriculum: curriculumSchema.min(1),
    /** main 主線、greywater 灰渡的人、daily 尋常日子、companion 夥伴與龍 */
    thread: z.enum(['main', 'greywater', 'daily', 'companion']),
    remark: remarkSchema.optional(),
    /** 主線的第幾幕；第一幕寫在 story/ */
    act: z.number().int().min(2).max(16).optional(),
    /** 出版以後才補寫、插在中間的一幕：存檔裡有後面那一幕，就算走過這裡了（src/engine/quest.ts 的 passed） */
    late: z.literal(true).optional(),
    status: z.enum(['draft', 'published']),
    zone: z.string().min(1),
    /** 託付的人，給手札顯示 */
    giver: z.string().min(1),
    /** 接下之後，手札上的一句話 */
    note: z.string().min(1).max(60),
    /** 要先有這些旗標才會出現；格式同 branch */
    needs: z.array(z.string().min(1)).optional(),
    cast: castSchema,
    /** 這一幕的旁白只出現字，不念出聲（人物說的話照常） */
    hush: z.literal(true).optional(),
    /** 希爾薇從頭到尾都不在的支線；她離隊的那段時間也接得到（src/engine/company.ts） */
    solo: z.literal(true).optional(),
    beats: z.array(beatSchema).min(1),
    /** 這條支線才有的物件；room 省略時擺在戶外，when 以這條支線是否完成為準；flag 是孩子做過那件事才擺上去 */
    adds: z.array(zoneObjectSchema.extend({ room: z.string().optional(), flag: z.string().min(1).optional() })).optional(),
    /** 完成之後，某個物件或人改說這些話 */
    /** 做完以後誰的話變了。寫 ending 就只在那個結局出現；沒寫的是共用版 */
    changes: z.array(z.object({ object: z.string().min(1), ending: z.string().min(1).optional(), talk: z.array(z.string().min(1)).min(1) })).min(1),
    /** 做完以後就不在這裡的人：地圖上的立牌一起收掉 */
    leaves: z.array(z.string().min(1)).min(1).optional(),
    /** 想起家鄉的人，寫進手札「想起來的人」 */
    remembers: z.object({ name: z.string().min(1), note: z.string().min(1) }).optional(),
    nodes: z.record(z.string(), storyNodeSchema),
  })
  .superRefine((q, ctx) => {
    checkNodes(q, ctx);
    const bad = (message: string, ...path: (string | number)[]) => ctx.addIssue({ code: 'custom', path, message });
    if (q.questId[1] !== String(q.grade)) bad('編號的年級與 grade 不符', 'questId');
    if (q.solo && Object.values(q.nodes).some((n) => 'speaker' in n && n.speaker === 'sylvie')) bad('標了 solo 的支線，希爾薇不可以開口', 'solo');
    if (q.questId.startsWith('m') && q.thread !== 'main') bad('m 開頭的編號只給主線用', 'thread');
    if ((q.thread === 'main') !== (q.act !== undefined)) bad('主線要寫 act，支線不寫', 'act');
    if (q.thread === 'main' && !q.needs?.some((n) => n.startsWith('done:'))) bad('主線要寫明接在哪一幕之後', 'needs');
    if (q.thread === 'greywater' && !q.remembers) bad('灰渡的人需要 remembers', 'remembers');
    for (const o of q.adds ?? []) if (o.buried && (o.kind !== 'chest' || !o.loot)) bad(`${o.id}：只有放了東西的 chest 可以埋起來`, 'adds');
    q.beats.forEach((b, i) => { for (const n of [b.at, b.until]) if (n && !q.nodes[n]) bad(`找不到節點 ${n}`, 'beats', i); });
  });
export type Quest = z.infer<typeof questSchema>;

// ── 世界的痕跡（docs/traces.md）──────────────────────────────

const traceSchema = z.object({
  id: z.string().regex(/^tr-[a-z0-9-]+$/),
  /** 哪件事留下的：done:<劇本代號>，或 stage:<第幾階> */
  from: z.string().regex(/^(done:[a-z0-9-]+|stage:[1-3])$/),
  /** 只在這個結局出現 */
  ending: z.string().min(1).optional(),
  /** prop 多一件東西、npc 多一個人、swap 換一個樣子、move 換一個位置 */
  kind: z.enum(['prop', 'npc', 'swap', 'move']),
  sprite: z.string().min(1).optional(),
  name: z.string().min(1).max(10).optional(),
  at: pointSchema.optional(),
  size: pointSchema.optional(),
  room: z.string().min(1).optional(),
  replaces: z.string().min(1).optional(),
  /** 小東西疊在這個物件上（窗臺、桌上、牆邊）：不佔格子，走近那個物件時接著讀 */
  on: z.string().min(1).optional(),
  talk: z.array(z.string().min(1).max(120)).min(1).max(3).optional(),
  /** 牆上寫著大字的建築，改寫成什麼：strike 是把原來的字劃掉、旁邊寫新的；沒有 strike 是在底下添一行小炭字 */
  wall: z.object({ text: z.string().min(1).max(12), strike: z.boolean().optional() }).optional(),
  /** 新圖：「代號：要畫什麼」，圖放 assets/map/traces/<代號>.webp，還沒畫好前先用 sprite。現成的圖合用就寫 null */
  art: z.string().regex(/^[a-z0-9-]+：./).nullable().optional(),
}).superRefine((t, ctx) => {
  const bad = (message: string) => ctx.addIssue({ code: 'custom', path: ['id'], message: `${t.id}：${message}` });
  if ((t.kind === 'prop' || t.kind === 'npc') && !(t.sprite && t.name && t.at && t.talk)) bad('要寫 sprite、name、at 與 talk');
  if ((t.kind === 'swap' || t.kind === 'move') && !t.replaces) bad('要寫 replaces');
  if (t.kind === 'move' && !t.at) bad('要寫新的位置 at');
  if (t.kind === 'swap' && !t.sprite && !t.talk) bad('至少要換圖或換話');
  if (t.wall && t.kind !== 'swap') bad('只有 swap 可以改牆上的字');
  if (t.ending && t.from.startsWith('stage:')) bad('階段沒有結局');
});
export type Trace = z.infer<typeof traceSchema>;
/** 一個地方四階的樣子，與每件事留下的痕跡 */
export const traceFileSchema = z.object({
  zone: z.string().min(1),
  /** kingdom：照全王國主線的進度算階段（長明城），不寫就是這個地方自己的事 */
  by: z.literal('kingdom').optional(),
  stages: z.array(z.object({ share: z.number().min(0).max(1), text: z.string().min(1).max(80), see: z.array(z.string().min(1)).min(1) })).length(4),
  traces: z.array(traceSchema).min(1),
}).superRefine((f, ctx) => {
  f.stages.forEach((s, i) => { if (i ? s.share <= f.stages[i - 1]!.share : s.share !== 0) ctx.addIssue({ code: 'custom', path: ['stages', i], message: '門檻要從 0 開始，一階比一階高' }); });
  const seen = new Set<string>(); for (const t of f.traces) { if (seen.has(t.id)) ctx.addIssue({ code: 'custom', path: ['traces'], message: `痕跡代號重複：${t.id}` }); seen.add(t.id); }
});
export type TraceFile = z.infer<typeof traceFileSchema>;
/** 王國大道旁的痕跡（src/content/maps/kingdom-traces.json）；at 是全圖座標，near 是最近的地名 */
export const roadTraceSchema = z.object({
  id: z.string().regex(/^tr-r-[a-z0-9-]+$/), from: z.string().regex(/^done:[a-z0-9-]+$/), ending: z.string().min(1).optional(),
  kind: z.enum(['prop', 'npc']), sprite: z.string().min(1), name: z.string().min(1).max(10), at: z.tuple([z.number(), z.number()]),
  near: z.string().min(1), place: z.string().min(1), talk: z.array(z.string().min(1).max(120)).min(1).max(3), art: z.string().regex(/^[a-z0-9-]+：./).nullable().optional(),
});
export const roadTraceFileSchema = z.object({ traces: z.array(roadTraceSchema).min(1) });
export type RoadTrace = z.infer<typeof roadTraceSchema>;

/**
 * 街景：看得到、進不去的房子，和不說話的路人（src/content/maps/streets/<地區>.json）。
 * 先由 bun scripts/streets.ts 排好，之後可以手動微調；規則在 src/engine/streets.ts。
 */
const spot = z.tuple([z.number().int(), z.number().int()]);
export const streetSchema = z.object({
  zone: z.string().min(1),
  /** 蓋在空草地上的房子佔的格子。地圖上已經改成 T；重排時照這裡還原成草地 */
  lots: z.array(spot).optional(),
  houses: z.array(z.object({
    /** 要在文件或回報裡指名某一間時才寫 */
    id: z.string().regex(/^[a-z0-9-]+$/).optional(),
    /** 圖的代號：<區>/<docs/street-art-list.md 的代號> */
    art: z.string().regex(/^[a-z]+\/[a-z]+-?[a-z0-9-]*$/),
    /** 佔地左上角的格子。可以放在地圖外框，所以允許負數 */
    at: spot,
    /** 左右翻面 */
    flip: z.literal(true).optional(),
  })),
  /** 會走動的路人：長相、站的地方、來回走的幾站。排在越前面的，人少的時候越會留在街上 */
  folk: z.array(z.object({ look: z.string().regex(/^[a-z0-9-]+$/), at: spot, path: z.array(spot).min(1) })).max(24),
  /** 站著不動的一組人（圖是兩到三個人畫在一起），佔橫的兩格，at 是左邊那一格。同一組在一張地圖只出現一次 */
  groups: z.array(z.object({ art: z.string().regex(/^common\/folk-\d\d$/), at: spot, flip: z.literal(true).optional() })),
});
export type Street = z.infer<typeof streetSchema>;

/** 大道旁的觀察牌（src/content/maps/kingdom-waysides.json）。at 是路上讀得到牌子的位置，art 是圖的落腳點，都是全圖座標 */
export const waysideFileSchema = z.object({ waysides: z.array(z.object({
  id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1).max(10), region: z.string().min(1), grade: z.number().int().min(3).max(7),
  at: z.tuple([z.number(), z.number()]), art: z.tuple([z.number(), z.number()]),
  /** 圖有幾公尺高；null 是畫在木牌上，小動物才不會畫得跟人一樣大 */
  tall: z.number().positive().nullable(),
  /** 走近時讀到的字，不出現臺灣的真實地名；note 是讀完後的手札小註，source 給審稿看 */
  look: z.string().min(1).max(120), note: z.string().min(1).max(120), source: z.string().url(),
})).min(1),
/** 出版過、後來從路上撤下的。地圖不再擺，以前看過的人手札裡還翻得到 */
past: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1).max(10), look: z.string().min(1).max(120), note: z.string().min(1).max(120), source: z.string().url() })) });
export type Wayside = z.infer<typeof waysideFileSchema>['waysides'][number];

// ── 長路上的路邊故事（docs/long-roads.md）──────────────────────

/** 一條長路有幾個路口 */
export const ROAD_STOPS = 10;
export const roadTaleSchema = z
  .object({
    /** w＝路口的小路（way）、s＝王國小站（station）；後面是年級 */
    taleId: z.string().regex(/^[ws][3-7]-[a-z0-9-]+$/),
    title: z.string().min(1).max(12),
    grade: gradeSchema,
    /** 哪一區（kingdom.json 的地區代號；王畿是 crown）。路口的故事寫 stop，小站的故事寫 station */
    region: z.string().min(1),
    stop: z.number().int().min(1).max(ROAD_STOPS).optional(),
    /** 小站代號，見 maps/kingdom-stations.json */
    station: z.string().min(1).optional(),
    curriculum: curriculumSchema.min(1),
    status: z.enum(['draft', 'published']),
    /** 還沒走到時，手札上的一句話 */
    note: z.string().min(1).max(60),
    needs: z.array(z.string().min(1)).optional(),
    cast: castSchema,
    startNode: z.string().min(1),
    nodes: z.record(z.string(), storyNodeSchema),
    remark: remarkSchema,
  })
  .superRefine((t, ctx) => {
    checkNodes(t, ctx);
    const bad = (message: string, ...path: (string | number)[]) => ctx.addIssue({ code: 'custom', path, message }), all = Object.values(t.nodes);
    if (t.taleId[1] !== String(t.grade)) bad('編號的年級與 grade 不符', 'taleId');
    if ((t.taleId[0] === 's') !== (t.station !== undefined) || (t.station === undefined) === (t.stop === undefined)) bad('路口的故事用 w 開頭並寫 stop；小站的故事用 s 開頭並寫 station', 'taleId');
    if (!all.some((n) => n.type === 'passage')) bad('路邊故事至少要有一篇閱讀', 'nodes');
    if (all.some((n) => n.type === 'battle')) bad('路邊故事不開戰', 'nodes');
  });
export type RoadTale = z.infer<typeof roadTaleSchema>;

// ── 商品（docs/shop.md）────────────────────────────────

const itemBase = {
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(8),
  /** null 為非賣品，只能從旅途取得 */
  price: z.number().int().positive().nullable(),
  /** 說明會說破後面的事：走完這一幕，店裡才擺出來 */
  after: z.string().regex(/^done:[a-z0-9-]+$/).optional(),
  /** 看到物品時的一兩句話，寫來歷，不寫廣告 */
  text: z.string().min(1).max(60),
  /** assets/ 底下的圖檔路徑；還沒有圖就不寫，畫面會用墨線圖示代替 */
  art: z.string().regex(/^items\/item-[a-z0-9-]+\.webp$/).optional(),
  /** 對應 docs/item-plan.tsv 的編號；填了就要照該列的部位、能力與定價 */
  plan: z.string().optional(),
};
const slotSchema = z.enum(['weapon', 'shield', 'helm', 'armor', 'gloves', 'boots', 'belt', 'charm', 'ring', 'cape', 'bell', 'crest']);
/**
 * 詛咒：戴上就脫不下來，還有副作用。從行囊挑戰最難的題目，贏了才解開（docs/items.md）。
 * 副作用只准是百分比能力，才不會讓孩子無法作答或無法走路。
 */
export const curseSchema = z.object({
  side: z.object({ kind: z.enum(['slash', 'breath', 'guard', 'time', 'pace']), amount: z.number().min(0.05).max(0.2) }),
  /** 纏在上面的東西，也是解咒戰的對手名稱 */
  name: z.string().min(1).max(12), intro: z.string().min(1).max(80),
  /** 解咒時一字一字補回的句子 */
  inscription: z.string().min(6).max(14),
  /** 解開之後：真名、看見的真相、行囊裡的新說明 */
  trueName: z.string().min(1).max(8), restored: z.string().min(1).max(90), text: z.string().min(1).max(60),
});
export type Curse = z.infer<typeof curseSchema>;
/** 裝備能力，一件只有一種。數值為小幅加成，單件最多 25%，不取代答題；全身加總另有上限（docs/items.md） */
export const perkSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.enum(['slash', 'breath', 'guard', 'time', 'pace', 'sight']), amount: z.number().min(0.01).max(0.25) }),
  z.object({ kind: z.enum(['stars', 'hint', 'berry']), amount: z.number().int().min(1).max(2) }),
]);
export type Perk = z.infer<typeof perkSchema>;

export const itemSchema = z.discriminatedUnion('kind', [
  /** 餵龍 */
  z.object({ ...itemBase, kind: z.literal('food'), effect: z.object({ hunger: z.number().int().min(0).max(100), mood: z.number().int().min(0).max(30) }) }),
  /** 龍巢擺設，不影響強弱 */
  z.object({ ...itemBase, kind: z.literal('decor') }),
  /** 用掉就沒有的旅途用品：hint 劃掉一個錯誤選項、heal 戰鬥中恢復體力、home 回到長明城 */
  z.object({ ...itemBase, kind: z.literal('tool'), use: z.enum(['hint', 'heal', 'home']) }),
  /** 鍛造用的材料：from 是會掉落它的失名者種類，或從地圖上撿到 */
  z.object({ ...itemBase, kind: z.literal('material'), from: z.enum(['stone', 'paper', 'sea', 'wild', 'relic', 'found']) }),
  /** 見聞：沒有能力，值得一讀的小東西。story 為 60–200 字 */
  z.object({ ...itemBase, kind: z.literal('keepsake'), story: z.string().min(40).max(240) }),
  /** 裝備：cape、bell、crest 給小龍，其餘給希爾薇 */
  z.object({ ...itemBase, kind: z.literal('gear'), slot: slotSchema, /** 屬於哪一套（sets.json） */ set: z.string().optional(), perk: perkSchema, curse: curseSchema.optional() }),
]);
export const itemFileSchema = z.object({ items: z.array(itemSchema).min(1) })
  .refine((f) => new Set(f.items.map((i) => i.id)).size === f.items.length, '物品 id 不可重複');
/** 套裝：湊滿件數就多一份能力 */
export const setFileSchema = z.object({ sets: z.array(z.object({
  id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1).max(8), text: z.string().min(1).max(60),
  bonus: z.array(z.object({ pieces: z.number().int().min(2).max(5), perk: perkSchema })).min(1).max(2),
})) });
export type GearSet = z.infer<typeof setFileSchema>['sets'][number];
export type Item = z.infer<typeof itemSchema>;
export type Gear = Extract<Item, { kind: 'gear' }>;

export const shopFileSchema = z.object({
  shops: z.array(z.object({
    id: z.string().min(1), name: z.string().min(1), keeper: z.string().min(1), /** 看店的人叫什麼：沒有頭像時顯示第一個字，也念給聽的人 */ who: z.string().min(1), greeting: z.string().min(1), thanks: z.string().min(1),
    /** 可以議價的只有芬恩：題目問的就是他說了什麼 */
    haggle: z.boolean(), stock: z.array(z.string()).min(1),
    /** 走到那個地區才買得到的當地貨 */
    local: z.record(z.string(), z.array(z.string()).min(1)).optional(),
  })).min(1),
});
export type Shop = z.infer<typeof shopFileSchema>['shops'][number];

/** 物品來源：箱子與劇本以外，東西從哪裡來（docs/items.md）。placed 是已經排好來源的物品包 */
export const findFileSchema = z.object({
  placed: z.array(z.string()),
  /** 對手復名後留下的材料 */
  foes: z.record(z.string(), z.string()),
  /** 章節或支線結尾的答謝 */
  endings: z.record(z.string(), z.array(z.string()).min(1)),
  /** 地區 → 物件 → 第一次仔細看時發現的東西 */
  spots: z.record(z.string(), z.record(z.string(), z.string())),
});
export type Finds = z.infer<typeof findFileSchema>;

/** 議價：聽懂芬恩的海語，當天打九折 */
export const haggleFileSchema = z.object({
  haggles: z.array(z.object({
    id: z.string().min(1), band: z.enum(['low', 'high']), says: z.string().min(1), prompt: z.string().min(1),
    choices: z.array(z.string().min(1)).length(3), answer: z.number().int().min(0).max(2), explanation: z.string().min(1),
  }).refine((q) => new Set(q.choices).size === 3, '選項不可重複')).min(1),
});
export type Haggle = z.infer<typeof haggleFileSchema>['haggles'][number];

// ── 心石試煉（docs/heart-stones.md）──────────────────────────

const layer = z.object({ /** 借用哪位失名者的樣子與招式 */ foe: z.string().min(1), name: z.string().min(1), intro: z.string().min(1), /** 這一層要念回來的字 */ words: z.string().min(6), passed: z.string().min(1) });
export const heartFileSchema = z.object({ hearts: z.array(z.object({
  breath: z.enum(['fire', 'wood', 'ice', 'wind', 'earth']), stone: z.string().min(1), door: z.string().min(1), before: z.string().min(1),
  layers: z.tuple([layer, layer, layer]), /** 進化時吃下它 */ swallow: z.string().min(1),
})).length(5) });
export type Heart = z.infer<typeof heartFileSchema>['hearts'][number];

/** 主線旁白：每一幕開始前的前情、走完後的摘要、還沒解開的問題（docs/story-plan.md「旁白」）。序章沒有前情 */
const actNoteSchema = z.object({ before: z.string().min(40).max(140).optional(), after: z.string().min(30).max(140), still: z.string().min(6).max(44) }).strict();
export const narrationFileSchema = z.object({ acts: z.record(z.string().min(1), actNoteSchema) }).strict();
export type ActNote = z.infer<typeof actNoteSchema>;

/** 線索：同一個謎的碎片收在一起。走完 from 那一篇才看得到（docs/clues.md） */
const clueSchema = z.object({ from: z.string().min(1), text: z.string().min(20).max(120) }).strict();
export const clueFileSchema = z.object({ threads: z.array(z.object({
  id: z.string().regex(/^cl-[a-z0-9-]+$/),
  title: z.string().min(2).max(14),
  /** 孩子現在想知道的事 */
  ask: z.string().min(6).max(44),
  /** 一條至少兩塊。四年級各章分開上架，先放一塊的還沒湊齊，全部併好以後改回 min(2) */
  pieces: z.array(clueSchema).min(2),
  /** 解開了：走完這一篇就有答案。還沒有寫到的不填 */
  answer: clueSchema.optional(),
}).strict()).min(1) }).strict();
export type ClueThread = z.infer<typeof clueFileSchema>['threads'][number];

/** 想一想：讀完故事以後，想打開才打開的一頁（docs/reflect.md）。人物的看法只有兩份，寫不同的人 */
const ponderPageSchema = z.object({
  /** 有這個旗標才用這一頁。最後一頁不寫，留給沒有旗標的人與舊存檔 */
  if: z.string().min(1).optional(),
  title: z.string().min(4).max(16),
  /** 一句問題，問號結尾。小龍不在身邊時，頁面上就只寫這一句 */
  ask: z.string().min(8).max(30),
  /** 故事裡的一個具體細節，只寫這一邊真的發生過的事 */
  detail: z.string().min(60).max(200),
  /** 小龍自己想不通的地方 */
  dragon: z.string().min(30).max(140),
  views: z.array(z.object({ who: z.string().min(1).max(6), text: z.string().min(30).max(140) }).strict()).length(2).refine(([a, b]) => a!.who !== b!.who, '要兩個不同的人'),
  /** 不能留給孩子自己猜的安全知識，寫清楚 */
  fact: z.string().min(30).max(220).optional(),
  /** 想再讀下去的人才打開的長一段 */
  more: z.object({ title: z.string().min(2).max(14), text: z.string().min(200).max(700) }).strict(),
  /** 和家人一起讀的題目 */
  family: z.string().min(30).max(140),
}).strict();
export const ponderFileSchema = z.object({ ponders: z.array(z.object({
  id: z.string().regex(/^th-[a-z0-9-]+$/),
  /** 不同卷講的是同一件事，就寫一樣的字，之後並排要用 */
  thread: z.string().regex(/^[a-z-]+$/),
  grade: z.number().int().min(3).max(7),
  /** 這幾篇都讀完才出現 */
  from: z.array(z.string().min(1)).min(1),
  pages: z.array(ponderPageSchema).min(1),
}).strict().refine((p) => p.pages.every((x, i) => !x.if === (i === p.pages.length - 1)), '只有最後一頁可以不寫 if')).min(1) }).strict();
export type Ponder = z.infer<typeof ponderFileSchema>['ponders'][number];
export type PonderPage = Ponder['pages'][number];

/** 全書第一場戰鬥的題號，五科各一份（first-fight.json）；題目本身在題庫裡 */
const firstIds = (subject: string) => z.array(z.string().regex(new RegExp(`^${subject}-g3-`))).min(15);
export const firstFightSchema = z.object({ math: firstIds('math'), chinese: firstIds('chinese'), english: firstIds('english'), science: firstIds('science'), social: firstIds('social') }).strict();

/** 冒險裡的龍做過一件事以後學到的習慣（src/engine/paths.ts）。只寫牠現在怎麼做，不替孩子下評語 */
export const habitFileSchema = z.object({ habits: z.array(z.object({
  quest: z.string().min(1),
  /** 走過哪一種結局，寫哪一句 */
  after: z.record(z.string().min(1), z.string().min(1).max(60)),
  /** 每一種都走過以後的那一句；不可以說兩件互斥的事都發生過 */
  all: z.string().min(1).max(60),
}).strict()).min(1) }).strict();
export type Habit = z.infer<typeof habitFileSchema>['habits'][number];

/** 種一塊地：可以種的東西，與每個地方的那一小塊地（docs/plots.md） */
const cropSchema = z.object({
  id: z.string().regex(/^[a-z-]+$/), name: z.string().min(1).max(4), en: z.string().min(1).max(20),
  /** 種下以後又答過幾題，才冒芽、長大、可以收 */
  steps: z.tuple([z.number().int().min(1), z.number().int(), z.number().int().max(80)]).refine(([a, b, c]) => a < b && b < c, '要一階比一階久'),
  food: z.object({ hunger: z.number().int().min(5).max(45), mood: z.number().int().min(4).max(22) }).strict(),
  /** 剛種下、冒芽、長大、可以收，各看得到什麼 */
  looks: z.array(z.string().min(6).max(48)).length(4),
  /** 收成時告訴孩子的一件真事 */
  fact: z.string().min(20).max(90),
  /** 收成時寫進手札的一句海語 */
  line: z.string().regex(/^[A-Z][A-Za-z ,'!.]+[.!]$/).max(48),
}).strict();
export const plotFileSchema = z.object({
  crops: z.array(cropSchema).min(1),
  places: z.array(z.object({
    zone: z.string(), name: z.string().min(3).max(10), soil: z.string().min(6).max(40), at: z.tuple([z.number().int(), z.number().int()]),
    crops: z.array(z.string()).min(1).max(2),
    give: z.array(z.object({ name: z.string().min(1).max(8), said: z.string().min(6).max(50) }).strict()).length(2),
  }).strict()).min(1),
}).strict();
export type Crop = z.infer<typeof cropSchema>;

/** 名字石（docs/word-stones.md）：同一個字刻過四次，把四片石頭從最早排到最晚 */
export const stoneFileSchema = z.object({
  stones: z.array(z.object({
    id: z.string().regex(/^[a-z]+$/), zone: z.string(), at: z.tuple([z.number().int(), z.number().int()]),
    /** 東方的字：小篆、隸書、楷書、宋體；海語：盧恩、羽毛筆、黑體、今天的字母 */
    line: z.enum(['east', 'sea']), word: z.string().min(1).max(4), en: z.string().max(10).optional(),
    /** 從最早到最晚各寫成什麼 */
    forms: z.array(z.string().min(1).max(8)).length(4),
    title: z.string().min(2).max(12), text: z.string().min(150).max(900), hint: z.string().min(8).max(60),
    /** 五年級起，排好以後再想一件事 */
    ask: z.object({
      prompt: z.string().min(10).max(80), table: z.array(z.tuple([z.string().length(1), z.string().min(1).max(2)])).max(8).optional(),
      options: z.array(z.string().min(2).max(30)).length(3), answer: z.number().int().min(0).max(2), why: z.string().min(10).max(120),
    }).strict().optional(),
    note: z.object({ title: z.string().min(2).max(16), text: z.string().min(40).max(160), sources: z.array(z.string().url()).min(1) }).strict(),
  }).strict().refine((s) => (s.line === 'sea') === !!s.en, '海語的石頭要寫今天的拼法')).min(1),
}).strict();
export type Stone = z.infer<typeof stoneFileSchema>['stones'][number];

/** 一起蓋：鎮上的人想做的東西，分三份湊（docs/mends.md） */
const mendLook = z.object({ /** 現成的圖；想換新圖寫「trace-<代號>|<現成的圖>」 */ sprite: z.string().min(1), name: z.string().min(2).max(10), talk: z.array(z.string().min(6).max(90)).min(1).max(2) });
export const mendFileSchema = z.object({ mends: z.array(z.object({
  zone: z.string().min(1), /** 說明頁的標題 */ title: z.string().min(3).max(12), /** 開口的人 */ by: z.string().min(1).max(8), at: pointSchema,
  before: mendLook.strict(),
  steps: z.array(mendLook.extend({ coins: z.number().int().min(20).max(600), /** 出錢以前說想做什麼 */ ask: z.string().min(12).max(110), /** 做好以後說的話 */ thanks: z.string().min(12).max(110) }).strict()).length(3),
  /** 全部做好以後，旁邊多出來的 */
  extras: z.array(mendLook.extend({ at: pointSchema }).strict()).min(1).max(2),
}).strict()).min(1) }).strict().refine((f) => new Set(f.mends.map((m) => m.zone)).size === f.mends.length, '一個地方只有一樣');
type MendEntry = z.infer<typeof mendFileSchema>['mends'][number];
export type Mend = Omit<MendEntry, 'before'> & { before: MendEntry['before'] & { thanks?: undefined } };

/** 認得你的人、順手幫忙、雙語牌子（docs/folk.md）：src/content/folk/<地方>.json */
const said = z.string().min(4).max(60);
/** 幫忙要做的一件小事。排先後與配對都照正確的寫，出題時才打散 */
const deedSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('order'), items: z.array(z.string().min(1).max(22)).min(3).max(6) }).strict(),
  z.object({ kind: z.literal('match'), pairs: z.array(z.tuple([z.string().min(1).max(16), z.string().min(1).max(20)])).min(3).max(5) }).strict(),
  z.object({ kind: z.literal('number'), answer: z.string().regex(/^\d+(\.\d+)?$|^\d+\/\d+$/), unit: z.string().max(4).optional() }).strict(),
  z.object({ kind: z.literal('tiles'), words: z.array(z.string().min(1).max(12)).min(3).max(8), /** 用不到的 */ spare: z.array(z.string().min(1).max(12)).max(3).default([]), end: z.string().max(1).default(''), /** 海語牌子：字和字中間空一格 */ sea: z.boolean().default(false), /** 其他也通的排法 */ also: z.array(z.string()).default([]) }).strict(),
  z.object({ kind: z.literal('typo'), text: z.string().min(8).max(40), /** [寫錯的字, 正確的字] */ fix: z.array(z.tuple([z.string().length(1), z.string().length(1)])).min(1).max(3) }).strict(),
]);
const roundSchema = z.object({ prompt: z.string().min(10).max(160), deed: deedSchema, /** 做錯時的提醒，不說出答案 */ hint: z.string().min(6).max(60), /** 做完以後對方說的話 */ thanks: said }).strict();
const choreSchema = z.object({
  id: z.string().regex(/^c-[a-z0-9-]+$/), /** 按鈕上的字，動詞開頭 */ name: z.string().min(2).max(8),
  /** 走到哪個物件旁邊會看到 */ on: z.string().min(1), /** 開口的人；沒有人就是牌子或字條 */ by: z.string().min(1).max(8), ask: z.string().min(12).max(120),
  rounds: z.array(roundSchema).length(3),
  /** 做完以後，再去看那樣東西讀到的字；sprite 是換上的圖，不寫就不換 */
  after: z.object({ talk: z.array(said).min(1).max(2), sprite: z.string().min(1).optional() }).strict(),
}).strict();
export const folkFileSchema = z.object({
  zone: z.string().min(1),
  /** 人物物件代號 → 各種招呼。known 是幫過兩次忙，dear 是五次 */
  greet: z.record(z.array(z.object({ when: z.enum(['any', 'dawn', 'day', 'dusk', 'night', 'known', 'dear']), text: said }).strict()).min(4)),
  chores: z.array(choreSchema).min(3),
  /** 牌子上的海語。en 照牌子的寫法 */
  signs: z.array(z.object({ on: z.string().min(1), en: z.string().regex(/^[A-Z][A-Za-z ',.!?0-9]*$/).max(28), zh: z.string().min(1).max(16) }).strict()).min(2),
}).strict().superRefine((f, ctx) => {
  const bad = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
  for (const [id, lines] of Object.entries(f.greet)) for (const w of ['known', 'dear'] as const) if (!lines.some((l) => l.when === w)) bad(['greet', id], `要有一句 ${w}`);
  f.chores.forEach((c, i) => c.rounds.forEach(({ deed: d }, n) => {
    const at = ['chores', i, 'rounds', n];
    if (d.kind === 'typo') for (const [x] of d.fix) if (d.text.split(x).length !== 2) bad(at, `錯字「${x}」要剛好出現一次`);
    if (d.kind === 'order' && new Set(d.items).size !== d.items.length) bad(at, '排先後不可以有一樣的東西');
    if (d.kind === 'match' && (new Set(d.pairs.map((p) => p[0])).size !== d.pairs.length || new Set(d.pairs.map((p) => p[1])).size !== d.pairs.length)) bad(at, '配對兩邊都不可以重複');
  }));
  if (new Set(f.chores.map((c) => c.id)).size !== f.chores.length || new Set(f.chores.map((c) => c.on)).size !== f.chores.length) bad(['chores'], '代號與地點都不可以重複');
});
export type FolkFile = z.infer<typeof folkFileSchema>;
export type Chore = FolkFile['chores'][number];
export type Deed = z.infer<typeof deedSchema>;
export type Plot = z.infer<typeof plotFileSchema>['places'][number];
