/** 內容載入：JSON 經 Zod 驗證後才進遊戲。地圖與物品一開始就在，劇本與題庫由 packs.ts 分包加入 */
import { gentleText } from '../../assets/gentle/display.ts';
import { beforeNaming, called, DRAGON, orDragon } from '../engine/names.ts';
import { memory } from './knight.ts';
import { REGALIA, regaliaTrial } from '../engine/regalia.ts';
import { chapters as listed, roadTales } from '../content/catalog.ts';
import findJson from '../content/finds.json';
import foeJson from '../content/foes.json';
import firstJson from '../content/first-fight.json';
import overheardJson from '../content/overheard.json';
import habitJson from '../content/habits.json';
import { overheardFileSchema } from '../content/overheard.ts';
import { knownTalk } from '../engine/overheard.ts';
import gearJson from '../content/gear.json';
import { files as goods } from '../content/goods/index.ts';
import heartsJson from '../content/hearts.json';
import haggleJson from '../content/haggles.json';
import itemJson from '../content/items.json';
import kingdomJson from '../content/maps/kingdom.json';
import terrainJson from '../content/maps/kingdom-terrain.json';
import { files as zoneFiles } from '../content/maps/index.ts';
import type { Pack } from '../content/pack.ts';
import { clueFileSchema, type ClueThread, type ActNote, narrationFileSchema, type Ponder, ponderFileSchema, firstFightSchema, type FolkFile, folkFileSchema, findFileSchema, habitFileSchema, foeFileSchema, haggleFileSchema, heardFileSchema, heartFileSchema, isSea, itemFileSchema, kingdomSchema, mendFileSchema, type Mend, plotFileSchema, stoneFileSchema, questionFileSchema, questSchema, readingSchema, ROAD_STOPS, roadTaleSchema, setFileSchema, shopFileSchema, storyChapterSchema, traceFileSchema, terrainSchema, zoneSchema, type Crop, type Plot, type Stone, type Foe, type HeardLine, type Heart, type Item, type Quest, type Question, type QuestionFile, type Reading, type ReadingLevel, type Remark, type RoadTale, type StoryChapter, type StoryNode, type TraceFile, type Zone } from '../content/schema.ts';
import mendJson from '../content/mends.json';
import plotJson from '../content/plots.json';
import stoneJson from '../content/stones.json';
import { foodOf } from '../engine/plots.ts';
import setJson from '../content/sets.json';
import shopJson from '../content/shops.json';
import type { Difficulty } from '../engine/battle.ts';
import { BREATH, type Breath } from '../engine/breath.ts';
import { guardOf, levelsOf } from '../engine/hearts.ts';
import { KIND_SUBJECT } from '../engine/foe.ts';
import { alive, heardBatch, heardQuestion, heardRef, type Told } from '../engine/heardgen.ts';
import { trialGrade } from '../engine/duel.ts';
import { shares } from '../engine/reach.ts';
import { dueNow, kinOf, pickSpread, STUDY, type Reviews, type Units } from '../engine/study.ts';
import { isLost, SEEDS } from '../engine/gen.ts';
import { judge, written, type Hand } from '../engine/hands-core.ts';
import { handBatch, handById, lostBatch, madeBatch, madeById, recallBatch, taleOf } from '../engine/makers.ts';
import { objectsOf } from '../engine/map.ts';
import { closedTo } from '../engine/quest.ts';
import { marksOf } from '../engine/paths.ts';
import { rng } from '../engine/mathgen-core.ts';
import { mix } from '../engine/steady.ts';
import type { Content } from '../save/actions.ts';
import type { SaveData, Subject } from '../save/types.ts';
import type { PlaceMark } from './world/link.ts';

const TERMS: readonly Zone['term'][] = ['first', 'winter', 'second', 'summer'];
export const kingdom = kingdomSchema.parse(kingdomJson);
export const terrain = terrainSchema.parse(terrainJson);
const need = <T,>(v: T | undefined, what: string): T => { if (v === undefined) throw new Error(`找不到${what}`); return v; };

const stories: StoryChapter[] = [];
/** 可以走進去的地區，每個地區對應一章；劇本還是草稿的地區不開放 */
export const zones: Zone[] = zoneFiles.map((z) => zoneSchema.parse(z)).filter((z) => listed.some((s) => s.id === z.story)).sort((a, b) => a.grade - b.grade || TERMS.indexOf(a.term) - TERMS.indexOf(b.term) || (a.seq ?? 0) - (b.seq ?? 0));
/** 有自己主線的地方；城區跟著它的城，不另外算一站 */
export const towns: Zone[] = zones.filter((z) => !z.ward);
export const quests: Quest[] = [];
/** 主線與支線的劇本，供證物與題目查詢 */
export const scripts: (StoryChapter | Quest | RoadTale)[] = [];
/** 長路上的路邊故事 */
export const tales: RoadTale[] = [];
/** 每個地方四階的樣子，與每件事留下的痕跡 */
export const traceFiles: TraceFile[] = [];
/** 認得你的人、順手幫忙、雙語牌子；跟著地區包下載 */
export const folkFiles: FolkFile[] = [];
export const folkAt = (zone: string): FolkFile | undefined => folkFiles.find((f) => f.zone === zone);
/** 主線的來龍去脈（saga.ts），依遊玩順序排好；volume 是第幾卷。線索（clues.ts）、想一想（Ponder.tsx）。翻開存檔時才下載，封面上是空的 */
export const acts: (ActNote & { id: string; volume: number })[] = [];
export const threads: ClueThread[] = [];
export const ponders: Ponder[] = [];
/** 一條長路的十個路口：第幾個路口是哪個故事，還沒寫的是 undefined */
/** 小站的故事。一站可以有好幾則：第一則隨時聽得到，回訪的寫 needs，接在前一則後面 */
export const talesAt = (station: string) => roadTales.filter((t) => t.station === station);
export const talesOn = (region: string) => Array.from({ length: ROAD_STOPS }, (_, i) => roadTales.find((t) => t.region === region && t.stop === i + 1));
/** 章名在目錄裡，不必先下載整章 */
export const chapterTitle = (id: string): string => need(listed.find((c) => c.id === id), `章節 ${id}`).title;
/** 正在走的一份劇本：主線的段落寫在地圖，支線的寫在自己檔案裡 */
export interface Script { id: string; title: string; nodes: Record<string, StoryNode>; beats: Zone['beats']; quest: Quest | null; /** 路邊故事 */ tale: RoadTale | null; /** 讀完夾進手札的小註 */ remark?: Remark | undefined; /** 這份劇本裡通用小人的名字 */ cast: Readonly<Record<string, string | undefined>> }
const toScript = (id: string): Script | undefined => {
  const quest = quests.find((q) => q.questId === id), zone = towns.find((z) => z.story === id), ch = stories.find((s) => s.chapterId === id), tale = tales.find((t) => t.taleId === id);
  return quest ? { id, title: quest.title, nodes: quest.nodes, beats: quest.beats, quest, tale: null, remark: quest.remark, cast: quest.cast ?? {} } : ch && zone ? { id, title: ch.title, nodes: ch.nodes, beats: zone.beats, quest: null, tale: null, remark: ch.remark, cast: ch.cast ?? {} } : tale ? { id, title: tale.title, nodes: tale.nodes, beats: [{ objective: tale.note, object: tale.taleId, at: tale.startNode }], quest: null, tale, remark: tale.remark, cast: tale.cast ?? {} } : undefined;
};
const byId = new Map<string, Script>();
export const scriptOf = (id: string): Script => { let s = byId.get(id); if (!s) byId.set(id, (s = need(toScript(id), `劇本 ${id}`))); return s; };
/** 這一版有沒有這份劇本，下載好了沒有 */
export const hasScript = (id: string): boolean => byId.has(id) || !!toScript(id);
/** 故事開始的地方 */
export const homeZone: Zone = need(zones.find((z) => z.home), '起點');
export const zoneById = (id: string): Zone => need(zones.find((z) => z.id === id), `地區 ${id}`);
export const zoneNamed = (name: string | undefined): Zone | undefined => zones.find((z) => z.name === name);
export const storyOf = (zone: Zone) => need(stories.find((s) => s.chapterId === zone.story), `劇本 ${zone.story}`);
/** 建議的旅程順序：先走最接近自己程度的地方 */
export const journey = (grade: number): Zone[] => [...towns].sort((a, b) => Number(!!b.home) - Number(!!a.home) || Math.abs(a.grade - grade) - Math.abs(b.grade - grade) || a.grade - b.grade || TERMS.indexOf(a.term) - TERMS.indexOf(b.term));

export const { foes } = foeFileSchema.parse(foeJson);
export const foeById = (id: string): Foe => need(foes.find((f) => f.id === id), `對手 ${id}`);

/** 種一塊地：能種的東西與每個地方的那一塊 */
export const { crops, places: plots } = plotFileSchema.parse(plotJson);
export const mends: readonly Mend[] = mendFileSchema.parse(mendJson).mends;
/** 存檔裡種的東西；現在沒有這種作物，就當作空的地 */
export const cropIn = (mine: { crop: string } | undefined): Crop | undefined => mine && crops.find((c) => c.id === mine.crop);
export const cropById = (id: string): Crop => need(crops.find((c) => c.id === id), `作物 ${id}`);
/** 名字石：每個地方最多一塊 */
export const { stones } = stoneFileSchema.parse(stoneJson);
export const stoneAt = (zone: string): Stone | undefined => stones.find((s) => s.zone === zone);
export const mendAt = (zone: string): Mend | undefined => mends.find((m) => m.zone === zone);
export const plotAt = (zone: string): Plot | undefined => plots.find((p) => p.zone === zone);
const items = new Map<string, Item>([...crops.map(foodOf), ...itemFileSchema.parse(itemJson).items, ...itemFileSchema.parse(gearJson).items, ...goods.flatMap((f) => itemFileSchema.parse(f).items)].map((i) => [i.id, i]));
export const itemById = (id: string): Item | undefined => items.get(id);
export const { sets } = setFileSchema.parse(setJson);
const { shops } = shopFileSchema.parse(shopJson);
const finds = findFileSchema.parse(findJson);
/** 這個東西仔細看會發現什麼 */
export const foundAt = (zone: string, object: string): string | undefined => finds.spots[zone]?.[object];
const { haggles } = haggleFileSchema.parse(haggleJson);

const banks: QuestionFile[] = [];
/** 哪些劇本已經讀完一次 */
type Read = Readonly<Record<string, { ending: string | null }>>;
/** 聽過的海語：一個年級一份清單；句子跟著它的劇本下載 */
const heardLists = new Map<number, readonly HeardLine[]>();
/** 句子的出處。劇本還沒下載，或那一格的英文改掉了，這一句就先不用 */
const spokenAt = (l: HeardLine): { key: string; speaker: string; told: Told } | undefined => {
  const [id, node] = l.at.split('/') as [string, string], s = byId.get(id) ?? toScript(id), n = s?.nodes[node];
  return s && (n?.type === 'line' || n?.type === 'narration') && alive(l, n.en) ? { key: l.at, speaker: n.type === 'line' ? n.speaker : 'narrator', told: { who: n.type === 'line' ? plateOf(n.speaker, s, node) : null, title: s.title } } : undefined;
};
/** 讀過的劇本裡的句子變成的英語題，每個難度各 each 題；還沒讀過任何劇本就是空的 */
export const heardQuestions = (grade: number, story: Read, each: number): Question[] =>
  heardBatch(grade, (heardLists.get(grade) ?? []).filter((l) => story[l.at.split('/')[0]!]?.ending && spokenAt(l)), (l) => spokenAt(l)!.told, each, Math.random);
/** 由題號找回聽過的海語，連同念出來要用的資料 */
const heardEntry = (id: string): { question: Question; line: { key: string; en: string; speaker: string }; listen: boolean } | undefined => {
  const ref = heardRef(id), l = ref && heardLists.get(ref.grade)?.find((e) => e.n === ref.n), from = l && spokenAt(l), question = from && heardQuestion(ref!.grade, l, ref!.kind, from.told);
  return question && { question, line: { key: from.key, en: l.en, speaker: from.speaker }, listen: ref!.kind === 4 };
};
/** 一句話底下的海語字卡：一個字、它的意思、它在的那一句 */
export interface SeaWord { key: string; word: string; gloss: string; en: string; speaker: string; title: string; grade: number }
const seaWord = (grade: number, l: HeardLine): SeaWord | undefined => { const s = spokenAt(l); return s && { key: l.at, word: l.w[0], gloss: l.w[1], en: l.en, speaker: s.speaker, title: s.told.title, grade }; };
export const wordAt = (key: string): SeaWord | undefined => { for (const [grade, list] of heardLists) { const l = list.find((e) => e.at === key); if (l) return seaWord(grade, l); } return undefined; };
/** 讀完的故事裡遇見過的字，同一個字只留第一次 */
export function wordsMet(story: Read): SeaWord[] {
  const met = new Map<string, SeaWord>();
  for (const [grade, list] of [...heardLists].sort((a, b) => a[0] - b[0])) for (const l of list) {
    const k = l.w[0].toLowerCase(), w = !met.has(k) && story[l.at.split('/')[0]!]?.ending ? seaWord(grade, l) : undefined;
    if (w) met.set(k, w);
  }
  return [...met.values()];
}
/** 「聽一句，選意思」要念的句子；別種題目是 undefined */
export const toHear = (id: string): { key: string; en: string; speaker: string } | undefined => { const h = heardEntry(id); return h?.listen ? h.line : undefined; };
/** 答錯過的現出題，由題號找回來 */
const remade = (id: string): { subject: string; grade: number; question: Question } | undefined => { const h = heardEntry(id); return h ? { subject: 'english', grade: heardRef(id)!.grade, question: h.question } : madeById(id); };
/** 一個年級能出的題 */
const levelPool = (subject: Subject, level: number, seen: Readonly<Record<string, number>>, wrong: readonly string[], story: Read): Question[] => {
  const all = banks.filter((b) => b.subject === subject && b.grade === level).flatMap((b) => b.questions);
  // 先出沒答對過的；剩太少時才混入舊題
  const fresh = all.filter((q) => !seen[q.id]);
  // 會自己出題的科目另外現出新題；答錯過的現出題要放回來，錯題才劃得掉
  const made = [...madeBatch(subject, level, 1, Math.random), ...lostBatch(subject, level, 20, Math.random), ...(subject === 'english' ? heardQuestions(level, story, 8) : [])];
  const again = wrong.flatMap((id) => { const m = remade(id); return m?.subject === subject && m.grade === level ? [m.question] : []; });
  return [...(fresh.length + made.length >= 30 ? fresh : all), ...made, ...again];
};
/** 每種難度各抽這麼多題來混 */
const HAND_OF = 40;
/**
 * 對手的種類決定學科。給了這一科的程度（reach），就照比例從不同年級混著抽，每種難度裡的比例都一樣；
 * 沒給就只出對手自己那個年級的題。答錯過的題一定放回來
 */
export const questionsFor = (foe: Foe, seen: Readonly<Record<string, number>>, wrong: readonly string[] = [], story: Read = {}, reach?: number, units: Units = {}): Question[] => {
  const subject = KIND_SUBJECT[foe.kind];
  if (reach === undefined) return levelPool(subject, foe.level, seen, wrong, story);
  const parts = shares(reach).map(({ grade, share }) => ({ share, pool: levelPool(subject, grade, seen, wrong, story).filter((q) => q.type === 'choice' && q.status === 'published') })).filter((x) => x.pool.length > 0);
  const out = new Map<string, Question>();
  for (const { share, pool } of parts) for (const d of [1, 2, 3] as const) for (const lost of [false, true]) {
    const from = pool.filter((q) => q.difficulty === d && isLost(q.id) === lost);
    for (const q of pickSpread(from, Math.ceil((lost ? HAND_OF / 4 : HAND_OF) * share), units, Math.random)) out.set(q.id, q);
  }
  for (const { pool } of parts) for (const q of pool) if (wrong.includes(q.id)) out.set(q.id, q);
  return out.size >= 20 ? [...out.values()] : levelPool(subject, foe.level, seen, wrong, story);
};

const firstIds: Partial<Record<Subject, string[]>> = firstFightSchema.parse(firstJson);
/** 全書第一場戰鬥：人工挑過、一看就會的三年級基礎題（src/content/first-fight.json）。先出沒答對過的，剩不到十二題才放回來 */
export const firstQuestions = (foe: Foe, seen: Readonly<Record<string, number>>): Question[] => {
  const subject = KIND_SUBJECT[foe.kind], picked = new Set(firstIds[subject]);
  const all = banks.filter((b) => b.subject === subject && b.grade === 3).flatMap((b) => b.questions).filter((q) => picked.has(q.id)), fresh = all.filter((q) => !seen[q.id]);
  return fresh.length >= 12 ? fresh : all;
};

/** 補對過、今天該再遇到的題，這個對手這一科的，換個樣子出現。題庫還沒下載的先跳過 */
export const owedQuestions = (foe: Foe, reviews: Reviews, seen: Readonly<Record<string, number>>, today: string): Question[] => {
  const out: Question[] = [], subject = KIND_SUBJECT[foe.kind];
  for (const id of dueNow(reviews, today)) {
    if (out.length === STUDY.perDuel) break;
    if (id.includes('-gen-')) {
      const m = madeById(id.replace(/\d+$/, String(Math.floor(Math.random() * SEEDS))));
      if (m?.subject === subject && !out.some((q) => kinOf(q.id) === kinOf(id))) out.push(m.question);
      continue;
    }
    const bank = banks.find((b) => b.subject === subject && b.questions.some((q) => q.id === id)), q = bank?.questions.find((e) => e.id === id);
    if (!q) continue;
    // 第二次換同單元、同難度的另一題，先挑沒看過的
    const kin = reviews[id]!.step === 1 ? mix(banks.filter((b) => b.subject === subject && b.grade === bank!.grade).flatMap((b) => b.questions).filter((e) => e.id !== id && e.unitId === q.unitId && e.difficulty === q.difficulty && e.type === 'choice' && !reviews[e.id]), Math.random).sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0)) : [];
    out.push(kin[0] ?? q);
  }
  return out;
};

/** 學科練習的題目從哪裡來 */
export type Source = 'all' | 'bank' | 'made' | 'lost' | 'heard' | 'hand';
/** 學科練習：這一科這個年級的題，可再指定單元與來源。每次呼叫，現場出的題都不同。還沒讀過故事時，「聽過的海語」先用現場出的題代替 */
export const practiceQuestions = (subject: Subject, grade: number, unit: string | null, source: Source, story: Read = {}): Question[] => {
  const bank = banks.filter((b) => b.subject === subject && b.grade === grade).flatMap((b) => b.questions).filter((q) => q.type === 'choice');
  const heard = subject === 'english' && source !== 'bank' && source !== 'lost' ? heardQuestions(grade, story, source === 'heard' ? 10 : 5) : [];
  const made = source === 'bank' || heard.length > 0 && source === 'heard' ? [] : source === 'lost' ? lostBatch(subject, grade, 10, Math.random) : madeBatch(subject, grade, 3, Math.random);
  return [...(source === 'all' || source === 'bank' ? bank : []), ...made, ...heard].filter((q) => !unit || q.unitId === unit);
};

/** 一回動手題：不同的技能輪流來，寫錯過的最多放回三題。只有這裡會出動手題，戰鬥和劇情用的 questionsFor 等都不碰它 */
export const handRound = (subject: Subject, grade: number, unit: string | null, wrong: readonly string[], size: number): Hand[] => {
  const mine = (h: Hand) => !unit || h.unitId === unit, seen = new Set<string>();
  const again = mix(wrong.flatMap((id) => { const m = handById(id); return m?.subject === subject && m.grade === grade && mine(m.hand) ? [m.hand] : []; }), Math.random).slice(0, 3);
  // 同一句話、同一個字只出一次
  const fresh = mix(handBatch(subject, grade, unit ? 150 : 8, Math.random).filter(mine), Math.random).filter((h) => !seen.has(h.shown) && !again.some((a) => a.shown === h.shown) && seen.add(h.shown));
  const kinds = [...new Set(fresh.map((h) => h.id.split('-')[4]))].map((k) => fresh.filter((h) => h.id.split('-')[4] === k));
  const turns = Array.from({ length: size }, (_, i) => kinds.flatMap((k) => k[i] ?? [])).flat().slice(0, size - again.length);
  return mix([...again, ...turns], Math.random);
};
/** 有動手題的單元 */
export const handUnits = (subject: Subject, grade: number): string[] => { const r = rng('units'); return [...new Set(handBatch(subject, grade, 60, () => r.n(0, 999) / 1000).map((h) => h.unitId))]; };

/** 讀過的路邊故事，換一個樣子在戰鬥裡回來：和這個對手同科同年級的線索題；英語對手問的是聽過的海語 */
export const recalled = (foe: Foe, story: Read): Question[] => KIND_SUBJECT[foe.kind] === 'english' ? heardQuestions(foe.level, story, 4) : recallBatch(KIND_SUBJECT[foe.kind], foe.level, (t) => !!story[t]?.ending, Math.random);
/** 這一題問的事，孩子在哪一則路邊故事裡讀過；沒讀過就不提 */
export const toldIn = (q: Question, story: Read): string | undefined => { const id = taleOf(q); return id && story[id]?.ending ? roadTales.find((t) => t.id === id)?.title : undefined; };

/** 解咒戰的對手：借用墨漬鬼影的身形，名字與句子來自物品 */
export const curseFoe = (item: string): Foe => {
  const i = itemById(item), base = foeById('ink-wraith');
  if (item === REGALIA) return { ...base, ...regaliaTrial };
  if (i?.kind !== 'gear' || !i.curse) throw new Error(`${item} 沒有詛咒`);
  return { ...base, name: i.curse.name, intro: i.curse.intro, inscription: i.curse.inscription, restored: i.curse.restored, hp: 150, power: 16, period: 3 };
};
/** 心石試煉：借失名者的樣子，換上這一層的名字與真名 */
export const hearts: readonly Heart[] = heartFileSchema.parse(heartsJson).hearts;
export const heartOf = (b: Breath): Heart => need(hearts.find((h) => h.breath === b), `心石 ${b}`);
export const heartFoe = (b: Breath, layer: number, won: number): Foe => {
  const l = heartOf(b).layers[layer]!;
  return { ...foeById(l.foe), name: l.name, intro: l.intro, inscription: l.words, restored: l.passed, ...guardOf(layer, won) };
};
export const heartQuestions = (b: Breath, layer: number, won: number, grade: number, seen: Readonly<Record<string, number>>): Question[] => {
  const level = trialGrade(grade), { subject } = BREATH[b], want = levelsOf(layer, won), fits = (q: Question) => q.type === 'choice' && want.includes(q.difficulty);
  const all = banks.filter((x) => x.grade === level && x.subject === subject).flatMap((x) => x.questions).filter(fits), fresh = all.filter((q) => !seen[q.id]);
  return [...(fresh.length >= 20 ? fresh : all), ...madeBatch(subject, level, all.length >= 20 ? 1 : 8, Math.random, [...want])];
};
/** 早期自編題標成「困難」的其實不難，解咒只用兩個匯入題庫，以及日後編號含 hard 的難題 */
const REALLY_HARD = /-(hard|hub|cc\d+)-/;
/** 解咒只出自己程度裡最難的題，五科輪流，不讓題數多的科目佔滿 */
export const hardQuestions = (grade: number | ((s: Subject) => number), seen: Readonly<Record<string, number>>): Question[] => {
  const level = (s: Subject) => trialGrade(typeof grade === 'number' ? grade : grade(s)), all = [...banks.filter((b) => b.grade === level(b.subject)).flatMap((b) => b.questions).filter((q) => q.difficulty === 3 && q.type === 'choice' && REALLY_HARD.test(q.id)), ...Object.values(KIND_SUBJECT).flatMap((s) => madeBatch(s, level(s), 1, Math.random, [3]))];
  // 各科分別補滿，避免某一科只剩舊題時，整場都抽不到它。
  const bySubject = new Map<string, Question[]>();
  for (const q of all) {
    const subject = lookup(q.id)!.subject;
    if (!bySubject.has(subject)) bySubject.set(subject, []);
    bySubject.get(subject)!.push(q);
  }
  return [...bySubject.values()].flatMap(list => list
    .map(q => ({ q, order: (seen[q.id] ? 1 : 0) + Math.random() }))
    .sort((a, b) => a.order - b.order).slice(0, 8).map(entry => entry.q));
};

const NAMES: Record<string, string> = { thomas: '湯瑪', sylvie: '希爾薇', dragon: '小龍', glenn: '葛蘭', bart: '巴特', finn: '芬恩', clerk: '燭匠', rose: '蘿絲', boy: '小布', mira: '米菈' };
/** 通用小人在每份劇本裡是不同的人，要帶那份劇本的 cast 才叫得對名字 */
export const nameOf = (speaker: string, cast?: Readonly<Record<string, string | undefined>>): string => cast?.[speaker] ?? NAMES[speaker] ?? speaker;
/** 說話的人的名牌。小龍用孩子取的名字，照原樣印；cast 另外寫了名字的照 cast（尾聲的「龍」） */
export const plateOf = (speaker: string, story?: Script | undefined, node?: string, dragon: string = memory.dragon): string =>
  speaker === 'dragon' && (story?.cast?.dragon ?? DRAGON) === DRAGON ? (story && node && beforeNaming(story.nodes).has(node) ? DRAGON : orDragon(dragon)) : gentleText(nameOf(speaker, story?.cast));
/** 地圖上的人叫什麼。小龍自己躺在鎮上的時候，也用孩子取的名字 */
export const folkName = (name: string): string => (name === DRAGON ? plateOf('dragon') : gentleText(name));

interface Entry { subject: Subject; difficulty: Difficulty; answer: number; /** 所屬單元 */ unit?: string; /** 補對以後，隔幾天會再遇到 */ again?: boolean; prompt: string; right: string; explanation: string; /** 閱讀題的層次 */ level?: ReadingLevel; /** 閱讀題出自哪一篇：書庫的短篇，或劇本裡的一頁 */ page?: Reading | { script: Script; node: string }; /** 聽寫題的答案 */ word?: string; /** 規則消失的題：回來以後的正確答案 */ real?: string | undefined; /** 動手題判定對錯 */ judge?: (text: string) => boolean }
const index = new Map<string, Entry>();
const indexBank = (b: QuestionFile) => { for (const q of b.questions)
  if (q.choices && typeof q.answer === 'number') index.set(q.id, { subject: b.subject, unit: q.unitId, again: true, difficulty: q.difficulty, answer: q.answer, prompt: q.prompt, right: q.choices[q.answer]!, explanation: q.explanation }); };
const scriptId = (s: StoryChapter | Quest | RoadTale): string => ('questId' in s ? s.questId : 'taleId' in s ? s.taleId : s.chapterId);
/** 讀故事裡的信、書庫的短篇，記在那個年級的閱讀單元。年級寫在代號裡 */
const readingUnit = (id: string): string | undefined => { const g = Number(/(?:^|-)(?:ch-g|g|[a-z])([3-7])-/.exec(id)?.[1]); return g ? `chinese-${g >= 7 ? 'IV' : g >= 5 ? 'III' : 'II'}-reading` : undefined; };
const withUnit = (unit: string | undefined): { unit?: string } => (unit ? { unit } : {});
/** 殘卷閱讀題算國語；提取與推論為中等，詮釋與評鑑為困難 */
const indexScript = (s: StoryChapter | Quest | RoadTale) => { for (const [node, n] of Object.entries(s.nodes)) if (n.type === 'passage') for (const q of n.questions)
  index.set(q.id, { page: { script: scriptOf(scriptId(s)), node }, subject: 'chinese', ...withUnit(readingUnit(scriptId(s))), level: q.level, difficulty: q.level === 'retrieve' || q.level === 'infer' ? 2 : 3, answer: q.answer, prompt: `〈${n.title}〉${q.prompt}`, right: q.choices[q.answer]!, explanation: q.explanation }); };
/** 書庫短篇：通過盲測的才進遊戲。海語讀物算英語，不混進國語閱讀的四個層次 */
export const readings: Reading[] = [];
const indexReading = (r: Reading) => { for (const q of r.questions)
  index.set(q.id, { page: r, ...(isSea(r) ? { subject: 'english' } : { subject: 'chinese', ...withUnit(readingUnit(r.readingId)), level: q.level }), difficulty: q.level === 'retrieve' || q.level === 'infer' ? 2 : 3, answer: q.answer, prompt: `〈${r.title}〉${q.prompt}`, right: q.choices[q.answer]!, explanation: q.explanation }); };
/** 聽寫字：一份劇本裡標了 listen 的句子 */
export interface Heard { id: string; key: string; speaker: string; /** 說話的人；旁白為 null */ who: string | null; en: string; word: string; zh: string }
export const heardIn = (script: Script): Heard[] => Object.entries(script.nodes).flatMap(([node, n]) =>
  ((n.type === 'line' || n.type === 'narration') && n.en && n.listen ? [{ id: `listen:${script.id}/${node}`, key: `${script.id}/${node}`, speaker: n.type === 'line' ? n.speaker : 'narrator', who: n.type === 'line' ? plateOf(n.speaker, script, node) : null, en: n.en, word: n.listen, zh: n.text }] : []));
/** 把聽寫字換成底線 */
export const gap = (en: string, word: string): string => en.replace(new RegExp(`\\b${word}\\b`, 'i'), '＿＿＿');
const indexHeard = (s: StoryChapter | Quest | RoadTale) => { for (const h of heardIn(scriptOf(scriptId(s))))
  index.set(h.id, { subject: 'english', difficulty: 1, answer: -1, word: h.word, prompt: `聽寫：${gap(h.en, h.word)}`, right: h.word, get explanation() { return called(h.zh, memory.dragon); } }); };
/** 加入一包內容。先整包驗證，通過才放進去，壞掉的包不會留下半套 */
export function addPack(raw: Pack): void {
  const s = raw.stories.map((e) => storyChapterSchema.parse(e)).filter((e) => e.status === 'published' && !stories.some((o) => o.chapterId === e.chapterId));
  const q = raw.quests.map((e) => questSchema.parse(e)).filter((e) => e.status === 'published' && zones.some((z) => z.id === e.zone) && !quests.some((o) => o.questId === e.questId));
  const b = raw.banks.map((e) => questionFileSchema.parse(e)).filter((e) => !banks.some((o) => o.grade === e.grade && o.subject === e.subject && o.questions[0]?.id === e.questions[0]?.id)).map((e) => ({ ...e, questions: e.questions.filter((x) => x.status === 'published') }));
  const r = raw.readings.map((e) => readingSchema.parse(e)).filter((e) => e.status === 'verified' && !readings.some((o) => o.readingId === e.readingId));
  const w = raw.tales.map((e) => roadTaleSchema.parse(e)).filter((e) => e.status === 'published' && !tales.some((o) => o.taleId === e.taleId));
  // 這一包只有一份，全部年級都在裡面；第幾卷照檔案的順序算
  const notes = raw.notes && !acts.length ? { acts: raw.notes.acts.flatMap((f, i) => Object.entries(narrationFileSchema.parse(f).acts).map(([id, a]) => ({ id, volume: i + 3, ...a }))), clues: raw.notes.clues.flatMap((f) => clueFileSchema.parse(f).threads), ponders: raw.notes.ponders.flatMap((f) => ponderFileSchema.parse(f).ponders) } : null;
  for (const h of raw.heard.map((e) => heardFileSchema.parse(e))) heardLists.set(h.grade, [...new Map([...(heardLists.get(h.grade) ?? []), ...h.lines].map((l) => [l.n, l])).values()].sort((a, b) => a.n - b.n));
  const m = raw.traces.map((e) => traceFileSchema.parse(e)).filter((e) => !traceFiles.some((o) => o.zone === e.zone));
  folkFiles.push(...raw.folk.map((e) => folkFileSchema.parse(e)).filter((e) => !folkAt(e.zone)));
  if (notes) { acts.push(...notes.acts); threads.push(...notes.clues); ponders.push(...notes.ponders); }
  traceFiles.push(...m); stories.push(...s); quests.push(...q); tales.push(...w); scripts.push(...s, ...q, ...w); banks.push(...b); readings.push(...r);
  b.forEach(indexBank); r.forEach(indexReading);
  for (const e of [...s, ...q, ...w]) { indexScript(e); indexHeard(e); }
}
/** 已下載的閱讀題，供學習紀錄統計四個層次 */
export const readingLevels = (): readonly [string, ReadingLevel][] => [...index].flatMap(([id, e]) => (e.level ? [[id, e.level] as [string, ReadingLevel]] : []));
/** 現出的題目與聽過的海語不在索引裡，由題號還原 */
const madeEntry = (id: string): Entry | undefined => { const m = remade(id), q = m?.question; return q?.choices && typeof q.answer === 'number' ? { subject: m!.subject as Subject, unit: q.unitId, again: id.includes('-gen-'), difficulty: q.difficulty, answer: q.answer, prompt: q.prompt, right: q.choices[q.answer]!, real: q.real, explanation: q.explanation } : undefined; };
/** 「寫錯的題」翻回去的那一頁：原文，和要再答的那一題 */
export function pageOf(id: string) {
  const page = index.get(id)?.page;
  if (!page) return undefined;
  if ('readingId' in page) return { keep: page.readingId, grade: page.grade as number, art: undefined, translation: page.translation, node: { ...page, hand: handIn(page), questions: page.questions.filter((q) => q.id === id) } };
  const n = page.script.nodes[page.node]!;
  return n.type !== 'passage' ? undefined : { keep: `${page.script.id}/${page.node}`, grade: Number(/\d/.exec(page.script.id)?.[0] ?? 3), art: page, translation: undefined, node: { ...n, questions: n.questions.filter((q) => q.id === id) } };
}
/** 書信和告示照原來的樣子，其他的短篇當書頁 */
export const handIn = (r: Reading) => (r.genre === 'letter' || r.genre === 'notice' ? r.genre : 'page' as const);
/** 動手題：錯題本要看得到題目和答案 */
const handEntry = (id: string): Entry | undefined => { const m = handById(id), h = m?.hand; return h && { subject: m!.subject, unit: h.unitId, difficulty: h.difficulty, answer: -1, prompt: written(h), right: h.shown, explanation: h.explanation, judge: (text) => judge(h, text) }; };
export const lookup = (id: string): Entry | undefined => index.get(id) ?? madeEntry(id) ?? handEntry(id);
/** 寫錯的題裡，現在還找得到內容的。數字和清單都用它，才不會寫著 1 題、打開卻是空的 */
export const missedIn = (ids: readonly string[]): (Entry & { id: string })[] => ids.flatMap((id) => { const q = lookup(id); return q ? [{ ...q, id }] : []; });

/** 路上聽見的話（src/engine/overheard.ts） */
export const overheard = overheardFileSchema.parse(overheardJson);
/** 冒險裡的龍學到的習慣（src/engine/paths.ts） */
export const { habits } = habitFileSchema.parse(habitJson);

/** 結算時查詢的內容（src/save/actions.ts） */
export const content: Content = {
  question: lookup,
  foe: (id) => foes.find((f) => f.id === id),
  ending(chapter, ending) {
    const quest = quests.find((q) => q.questId === chapter), tale = tales.find((t) => t.taleId === chapter);
    const n = Object.values((quest ?? tale ?? stories.find((s) => s.chapterId === chapter))?.nodes ?? {}).find((e) => e.type === 'ending' && e.endingId === ending);
    if (n?.type !== 'ending') return undefined;
    const got = { coins: 0, items: [] as string[], quest: !!tale || (!!quest && quest.thread !== 'main') };
    for (const r of n.rewards ?? []) { if (r.kind === 'coins') got.coins += r.amount; if (r.kind === 'item') got.items.push(r.id); }
    got.items.push(...(finds.endings[chapter] ?? []));
    return got;
  },
  marks: (chapter) => marksOf(scriptOf(chapter).nodes),
  item: itemById,
  owed: (done) => done.flatMap((id) => [...(finds.endings[id] ?? []), ...(roadTales.find((t) => t.id === id)?.gifts ?? [])]).filter((id) => { const i = itemById(id); return i?.kind === 'gear' && i.price === null; }),
  sets,
  shop: (id) => shops.find((s) => s.id === id),
  leaves: (foe) => finds.foes[foe],
  talk: (id, version) => knownTalk(overheard, id, version),
  chest(zone, object) {
    const found = foundAt(zone, object);
    if (found) return { coins: 0, items: [found] };
    const loot = [...zones.filter((z) => z.id === zone).flatMap(objectsOf), ...quests.filter((q) => q.zone === zone).flatMap((q) => q.adds ?? [])].find((o) => o.id === object)?.loot;
    return loot && { coins: loot.coins ?? 0, items: loot.items ?? [] };
  },
  plot: (zone) => plotAt(zone)?.crops.map(cropById),
  mend: (zone) => mendAt(zone)?.steps.map((s) => s.coins),
  chore: (zone, id) => !!folkAt(zone)?.chores.some((c) => c.id === id),
  haggle(date, grade) {
    const list = haggles.filter((h) => h.band === (grade >= 5 ? 'high' : 'low'));
    return list[Math.floor(Date.parse(date) / 86_400_000) % list.length]!;
  },
};

/** 國一才走得到的地方，由西到東：白霧退到第幾步才露出來（realm.ts「retreat」） */
export const FAR = [...(kingdom.later ?? []).filter((p) => !p.within), kingdom.finale].map((p, i) => ({ name: p.name, at: p.at, grade: p.grade, step: i + 1, after: p.after }));
/** 大地圖上的一座城鎮在哪裡。長明塔和塔前廣場在長明城裡，從城門進去 */
export const stopNamed = (name: string) => (kingdom.later?.find((p) => p.name === name)?.within ? kingdom.center : [kingdom.center, ...kingdom.regions.flatMap((r) => r.stops), ...kingdom.villages, ...FAR].find((s) => s.name === name))!;
/** 要先走進哪一座城才到得了：城區寫在自己的地圖上，長明塔和塔前廣場在長明城裡 */
export const hostOf = (z: Zone): Zone | undefined => (z.ward ? zoneById(z.ward) : inCastle(z) ? homeZone : undefined);
/** 在長明城裡面，不是大地圖上自己的一站 */
export const inCastle = (z: Zone): boolean => !!kingdom.later?.find((p) => p.name === z.name)?.within;
/** 白霧退到第幾步：國一開始露出梨坡關，之後一章退一步；大風那九天又推回來，天亮以後只剩天邊一小塊 */
export const mistOf = (p: SaveData['progress']): number => {
  const over = (id: string | undefined) => !!id && !!p.story[id]?.ending;
  if (over('m7-close-from-outside')) return 4;
  if (over('ch-g7-wind-from-east')) return 1;
  return over(FAR[2]?.after) ? 3 : over(FAR[1]?.after) ? 2 : p.flags.some((f) => f === 'part-three-read-6' || f === 'volume-7') ? 1 : 0;
};
/** 還蓋在白霧裡，名字也不能先說出來 */
export const inMist = (z: Zone, p: SaveData['progress']): boolean => (inCastle(z) ? closedTo(z, p) : (FAR.find((f) => f.name === z.name)?.step ?? 0) > mistOf(p));

export const places: PlaceMark[] = [
  { ...kingdom.center, grade: 0 },
  kingdom.practice,
  ...kingdom.villages.map((v) => ({ ...v, grade: 0 })),
  ...kingdom.regions.flatMap((r) => r.stops),
];
