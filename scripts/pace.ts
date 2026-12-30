#!/usr/bin/env bun
/**
 * 全書步調量測：bun run pace（加 --check 只看 docs/pace.md 是不是最新的）
 * 照遊戲真正的規則把整本書從頭走到尾：順序用 scripts/novel.ts 的走法，結算用 src/save/actions.ts，戰鬥用 scripts/balance.ts 的模擬，
 * 走路用王國地圖真正的路線。只量測，不改任何數值。報告的版面在 scripts/pace-report.ts，建議手寫在 docs/pace-plan.md。
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { flagOf, type Crossing } from '../src/content/crossings.ts';
import { onBridge, townBridge } from '../src/engine/bridges.ts';
import { englishWords, type Foe, type Gear, type Item, type ReadingLevel, type Shop, type Zone, type ZoneObject } from '../src/content/schema.ts';
import type { Difficulty } from '../src/engine/battle.ts';
import { awakened, BREATH, BREATHS, mateOf, type Breath } from '../src/engine/breath.ts';
import { absent, apart } from '../src/engine/company.ts';
import { cast, draw, FRESH, MAX_STARS, newDuel } from '../src/engine/duel.ts';
import { handTurn } from '../src/engine/duel-hand.ts';
import { KIND_SUBJECT } from '../src/engine/foe.ts';
import { forgeable, forged, forgeMax, forgeNext, FORGE, perksOf } from '../src/engine/gear.ts';
import { airOf, levelOf, nextStage, RULES, STAGES } from '../src/engine/growth.ts';
import { deepEnough, doorOf, heartsFor, levelsOf, trialOf } from '../src/engine/hearts.ts';
import { doorstep, objectsOf, present, roomZone, routeTo, standTiles, TILE } from '../src/engine/map.ts';
import { choreReady } from '../src/engine/folk.ts';
import { nextOf, paidOf } from '../src/engine/mends.ts';
import { answeredOf, cropItem, growthOf, RIPE } from '../src/engine/plots.ts';
import { has, onShelf } from '../src/engine/quest.ts';
import { levelAt, shares } from '../src/engine/reach.ts';
import { paceOf, SCALE, STROLL, type Pt } from '../src/engine/realm.ts';
import { retell } from '../src/engine/retell.ts';
import { gateOf as skillGate, TREE, type Who } from '../src/engine/skilltree.ts';
import { apply, BERRY, countOf, stockOf, taipeiDate, type Content, type GameAction, type Result } from '../src/save/actions.ts';
import { defaultSave, SLOTS, type DragonStage, type SaveData, type Slot, type Subject } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { content, cropById, FAR, folkAt, foes, heartFoe, heartOf, itemById, kingdom, lookup, mendAt, mistOf, places, plotAt, questionsFor, quests, scriptOf, talesOn, towns, zoneById } from '../src/ui/content.ts';
import { gateOf, rival, stopOf, versesIn, type Tune, type Wild } from '../src/ui/flow.ts';
import { shutIn } from '../src/engine/openings.ts';
import { marksIn, openings, realm, realmFor, roadPages, stations } from '../src/ui/realm.ts';
import { perksIn, teamFor } from '../src/ui/battle/team.ts';
import { fight, KIDS, measure, seeded } from './balance.ts';
import { novel, type Stop } from './novel.ts';
import { lucky, report } from './pace-report.ts';
import { WildWalk } from './pace-wild.ts';
import { zh } from './volume.ts';
import { settledIn } from '../src/ui/aims.ts';

// ── 假設 ─────────────────────────────────────────────

/** 遊戲裡沒有答案、只能猜的數字，全部放在這裡，報告會照抄出來 */
export const ASSUME = {
  /** 每分鐘讀幾個中文字，依「還在學、普通、熟練」。普通沿用 docs/volume-plan.md */
  speed: [180, 250, 320],
  /** 信與殘卷裡的英文，每分鐘幾個字 */
  sea: 60,
  /** 秒：戰鬥裡一題（含看題、出招、動畫）、一場的開頭與結尾、故事裡一道閱讀題、一次選擇、一關動手題 */
  question: 25, bout: 40, ask: 15, pick: 6, work: 40,
  /** 秒：餵一次、順手幫一次忙、買一件或學一格、長大一次 */
  feed: 15, chore: 40, buy: 15, evolve: 60,
  /** 一天玩幾分鐘。每天的練習、心石試煉與食物照這個算 */
  day: 45,
  /** 走在路上看得到幾單位以內的東西（手機直向的畫面，左右約 4、上下約 8） */
  sight: 6,
  /** 鎮上走路每秒幾像素 */
  town: 136,
  /** 不到這麼多秒的別的事，不算換了一件事做 */
  blink: 30,
  /** 每章最多買幾件擺設，依「只走主線、一半支線、全部都做」。銅幣多的孩子買得多 */
  decor: [1, 2, 3],
  /** 每章最多幫鎮上一起蓋的東西出幾份；出完手上至少留這麼多枚 */
  mend: [0, 1, 3], spare: 200,
  /** 手上至少有這麼多枚，才會把新城鎮的吃的各買一份嘗嘗看 */
  taste: 300,
  /** 主線算勝率用幾場、支線與其他用幾場 */
  rounds: [400, 160],
  /** 輸贏、銅幣這些有運氣成分的數字，換幾個亂數種子各走一趟再平均 */
  seeds: 5,
  /** 輸的那一次念回幾成的真名；第一次勝率到多少就不必再算「輸了再打」 */
  back: 0.5,
  sure: 0.8,
} as const;

/** 三種玩法。side、road、chest 是做掉的比例；practice、chores 是一天幾次；plot 是種不種地 */
export const PLAYS = [
  { id: 'main', name: '只走主線', side: 0, road: 0, chest: 0, practice: 0, chores: 0, plot: false },
  { id: 'half', name: '主線＋一半支線', side: 0.5, road: 0.5, chest: 0.5, practice: 1, chores: 1, plot: false },
  { id: 'all', name: '全部都做', side: 1, road: 1, chest: 1, practice: 2, chores: 2, plot: true },
] as const;
export type Play = (typeof PLAYS)[number];
export type Kid = (typeof KIDS)[number];

// ── 走的順序與每一篇的內容 ─────────────────────────────

/**
 * 整本書走過的每一篇，照先後。順序來自 novel.ts，只挪兩種：還沒走到那個城鎮的支線，等主線到了才做；
 * 路邊故事一開卷就全部打開，孩子不會一口氣走完整個王國，所以分到主線走那一區的那一章，其餘平均分到那一卷的四章。
 */
export function stopsOf(): Stop[] {
  const all: Stop[] = [], at = (s: Stop) => quests.find((q) => q.questId === s.leaf.id)?.zone ?? towns.find((z) => z.story === s.leaf.id)?.id ?? '', /** 城區的委託算在那座城 */ zoneOf = (s: Stop) => zoneById(at(s)).ward ?? at(s);
  novel((s) => all.push(s));
  const main = all.filter((s) => s.kind === 'main'), regionOf = (s: Stop) => kingdom.regions.find((r) => r.stops.some((x) => x.name === zoneById(zoneOf(s)).name))?.id;
  const reached = new Set<string>(), after = new Map<Stop, Stop[]>(main.map((m) => [m, []])), late: Stop[] = [];
  const moved = (s: Stop, to: Stop) => after.get(to)!.push({ ...s, volume: to.volume, chapter: to.chapter, title: to.title });
  let last = main[0]!, spread = 0;
  for (const s of all) {
    if (s.kind === 'main') { last = s; reached.add(zoneOf(s)); for (const w of late.filter((x) => reached.has(zoneOf(x)))) { moved(w, s); late.splice(late.indexOf(w), 1); } continue; }
    if (s.kind === 'side') { if (reached.has(zoneOf(s))) moved(s, last); else late.push(s); continue; }
    const tale = scriptOf(s.leaf.id).tale!, ahead = main.filter((m) => m.volume === tale.grade && m.chapter > 0 && m.chapter >= last.chapter && main.indexOf(m) >= main.indexOf(last)), own = ahead.filter((m) => regionOf(m) === tale.region);
    const chapters = [...new Set(ahead.map((m) => m.chapter))], pool = own.length ? own : ahead.filter((m) => m.chapter === chapters[spread % chapters.length]);
    moved(s, pool.length ? pool[(spread * 5) % pool.length]! : last); spread++;
  }
  // 挪動以後，接在別篇後面的故事仍要排在那一篇後面
  const out: Stop[] = [], done = new Set<string>(), wait: Stop[] = [];
  const ready = (s: Stop) => ((quests.find((q) => q.questId === s.leaf.id)?.needs ?? scriptOf(s.leaf.id).tale?.needs) ?? []).every((f) => !f.startsWith('done:') || done.has(f.split(':')[1]!));
  for (const m of main) {
    out.push(m); done.add(m.leaf.id); wait.push(...after.get(m)!);
    for (let i = wait.findIndex(ready); i >= 0; i = wait.findIndex(ready)) { const [s] = wait.splice(i, 1); out.push({ ...s!, volume: m.volume, chapter: m.chapter, title: m.title }); done.add(s!.leaf.id); }
  }
  return [...out, ...wait];
}

type Scene =
  | { t: 'read'; zh: number; sea: number } | { t: 'ask'; ids: string[]; zh: number } | { t: 'pick'; zh: number }
  | { t: 'work'; kind: string; zh: number } | { t: 'fight'; foe: string; tune: Tune } | { t: 'walk'; object: string };

const scenes = new Map<string, Scene[]>();
/** 一篇裡依序做的事。照書裡那條路走，走路只記要走到誰那裡 */
export function scenesOf({ leaf, kind }: Stop): Scene[] {
  const old = scenes.get(leaf.id);
  if (old) return old;
  const s = scriptOf(leaf.id), out: Scene[] = [];
  let beat = -1;
  const read = (text: string) => { const last = out.at(-1), n = zh(text); if (last?.t === 'read') last.zh += n; else out.push({ t: 'read', zh: n, sea: 0 }); };
  for (const { node: n, beat: b } of retell(s, { beat: s.beats.length, at: null, ending: leaf.ending, turns: leaf.turns })) {
    if (b !== beat) { beat = b; if (kind !== 'tale') out.push({ t: 'walk', object: s.beats[b]!.object }); }
    switch (n.type) {
      case 'narration': case 'line': case 'tale': read(n.text); break;
      case 'ending': case 'close': read(n.entry); break;
      case 'passage':
        out.push({ t: 'read', zh: zh(n.text), sea: englishWords(n.text) }, { t: 'ask', ids: n.questions.map((q) => q.id), zh: zh(n.questions.map((q) => [q.prompt, q.choices])) });
        break;
      case 'choice': out.push({ t: 'pick', zh: zh([n.prompt, n.options.map((o) => o.text)]) }); break;
      case 'battle': out.push({ t: 'fight', foe: n.foe, tune: n.tune }); break;
      case 'branch': break;
      default: { const { type, next: _, ...rest } = n; out.push({ t: 'work', kind: type, zh: zh(rest) }); }
    }
  }
  scenes.set(leaf.id, out);
  return out;
}

// ── 走路 ─────────────────────────────────────────────

interface Spot { zone: string; room: string | null; at: [number, number]; key: string }
const walks = new Map<string, { px: number; to: Spot; bridge: Crossing | undefined }>();
const middle = ([c, r]: readonly [number, number]): [number, number] => [(c + 0.5) * TILE, (r + 0.5) * TILE];
/** 在同一張圖裡走幾像素；圖上走不到（目標還沒擺出來）就用直角距離估 */
function between(z: Zone, from: readonly [number, number], goals: [number, number][]): { px: number; at: [number, number]; bridge?: Crossing | undefined } {
  const path = routeTo(z, ...middle(from), goals), end = path.at(-1);
  if (end) return { bridge: path.map((p) => townBridge(z, p[0], p[1])).find(Boolean), px: (path.length - 1) * TILE, at: [Math.floor(end[0] / TILE), Math.floor(end[1] / TILE)] };
  const g = goals[0]!;
  return { px: (Math.abs(g[0] - from[0]) + Math.abs(g[1] - from[1])) * TILE, at: g };
}
/** 在鎮上走到一個物件旁邊：進屋、出屋都算 */
function townWalk(from: Spot, zone: Zone, object: string, adds: readonly (ZoneObject & { room?: string | undefined })[]): { px: number; to: Spot; bridge: Crossing | undefined } {
  const key = `${from.key}>${zone.id}/${object}`, old = walks.get(key);
  if (old) return old;
  const room = zone.rooms?.find((r) => r.objects.some((o) => o.id === object))?.id ?? adds.find((o) => o.id === object)?.room ?? null;
  const target = objectsOf(zone).find((o) => o.id === object) ?? adds.find((o) => o.id === object);
  if (!target) throw new Error(`${zone.id} 找不到 ${object}`);
  const inside = (id: string | null) => (id ? roomZone(zone, id) : zone), goals = standTiles(target);
  let px = 0, at = from.at, bridge: Crossing | undefined;
  if (from.room && from.room !== room) { px += between(inside(from.room), at, [zone.rooms!.find((r) => r.id === from.room)!.door as [number, number]]).px; at = doorstep(zone, from.room); }
  if (room && from.room !== room) { const w = between(zone, at, [doorstep(zone, room)]); px += w.px; bridge = w.bridge; at = roomZone(zone, room).spawn; }
  const last = between(inside(room), at, goals), out = { px: px + last.px, bridge: bridge ?? last.bridge, to: { zone: zone.id, room, at: last.at, key: `${zone.id}/${object}` } };
  walks.set(key, out);
  return out;
}

export interface Leg { from: string; to: string; ride: string | null; seconds: number; units: number; things: number; blank: number; direct: number }
interface Pace { at: [number, number]; ground: string; step: number; seconds: number }
const paths = new Map<string, Pace[]>();
/** 沿著路從一點走到另一點，拆成一小步一小步 */
export function pathOf(from: Pt, to: Pt, progress: SaveData['progress']): Pace[] {
  // 白霧退到哪裡、哪些路開了，都照這一刻的存檔
  const key = `${from}>${to}>${mistOf(progress)}>${[...shutIn(openings, progress)].join()}`, old = paths.get(key);
  if (old) return old;
  const r = realmFor(progress), out: Pace[] = [];
  let [x, y] = from;
  for (const p of [...r.route(from, to), to]) {
    const far = Math.hypot(p[0] - x, p[1] - y), n = Math.ceil(far / 1.5);
    for (let i = 1; i <= n; i++) {
      const at: [number, number] = [x + ((p[0] - x) * i) / n, y + ((p[1] - y) * i) / n], ground = r.ground(...at);
      // 橋頭、碼頭的一兩步可能踩在邊上，照大道算
      out.push({ at, ground, step: far / n, seconds: ((far / n) * SCALE) / (STROLL * (paceOf(ground) || paceOf('='))) });
    }
    [x, y] = p;
  }
  paths.set(key, out);
  return out;
}
const lasts = (p: readonly Pace[]) => p.reduce((n, x) => n + x.seconds, 0);
/** 走在路上看得到的東西：城鎮、小站、觀察牌、路旁見聞、路邊故事的路口，還有做完的事留下的痕跡 */
const sightsOf = (save: SaveData): Pt[] => [
  // 這裡的城鎮照上一次算路時的白霧，沿用原來的算法：改成這一刻的白霧，最後三段會各多一座看得到的城鎮，數字就變了
  ...realm().stops.map((s) => s.at), ...stations.filter((s) => realmFor(save.progress).served(...s.at)).map((s) => s.at),
  // 遊戲裡擺在路邊的見聞全部都算，和畫面用同一份清單；還在霧裡的看不到
  ...roadPages.filter((v) => realm().fade(...v.at) < 0.55 && realm().served(...v.at)).map((v) => v.at as Pt),
  ...realm().spots.filter((s) => !apart(save.progress) && talesOn(kingdom.regions[s.region]!.id)[s.fork]).map((s) => s.mouth), ...marksIn(save.progress).map((t) => t.at as Pt),
];
/** 這段路上看得到幾件東西，以及最久有幾秒什麼都沒有 */
export function blankOf(path: readonly Pace[], sights: readonly Pt[]): { things: number; blank: number } {
  const seen = new Set<Pt>();
  let blank = 0, now = 0;
  for (const p of path) {
    const near = sights.filter((s) => Math.hypot(s[0] - p.at[0], s[1] - p.at[1]) <= ASSUME.sight);
    near.forEach((s) => seen.add(s));
    now = near.length ? 0 : now + p.seconds; blank = Math.max(blank, now);
  }
  return { things: seen.size, blank };
}

// ── 一個孩子走完整本書 ─────────────────────────────────

export type Where = 'main' | 'side' | 'road' | 'town' | 'practice' | 'heart' | 'bridge';
export type Use = 'read' | 'fight' | 'walk' | 'care';
export interface Bout { where: Where; act: number; script: string | null; foe: string; name: string; level: number; big: boolean; part: boolean; /** 模擬出來的勝率與題數；練習與試煉不另外算 */ win: number; asked: number; /** 一口龍息打掉對手滿血的幾成，超過 1 就是一口打完 */ bite: number; /** 這一次真的打了幾場才過 */ tries: number; won: boolean; /** 主線：輸過一次、兩次以後再打的勝率；第一次就很穩的不另外算 */ again: number[]; /** 普通的孩子打主線：同一場，完全不看預告、有星星就吐，勝率多少 */ blind?: number }
/** 前三次裡至少贏一次的機會 */
export const within3 = (b: Pick<Bout, 'win' | 'again'>): number => 1 - [b.win, b.again[0] ?? b.win, b.again[1] ?? b.win].reduce((n, p) => n * (1 - p), 1);
export interface Got { id: string; from: 'main' | 'side' | 'chest' | 'buy'; /** 拿到的那一刻，換上去全身加總會不會變好（到頂的不算） */ up: boolean }
export interface Chapter {
  n: number; title: string; grade: number; acts: number; sides: number; tales: number; days: number;
  bouts: Bout[]; seconds: Record<Use, number>; streak: Record<Use, number>; /** 只有讀，中間沒有題目、選擇、動手、戰鬥或走路，最久幾秒 */ plain: number; /** 沒有動手、也沒有戰鬥或別的事（題目和選擇不算），一段一段各幾秒，從哪一篇到哪一篇；跨章的記在結束的那一章 */ calm: { sec: number; from: string; to: string }[];
  coinsIn: Record<string, number>; coinsOut: Record<string, number>; coins: number; hungry: number;
  /** 這一章結束時還買得到、還想要的：更好的裝備與沒買過的擺設 */ wish: { gear: number; decor: number; cheapest: number | null; /** 這些東西全部買下來、身上的裝備在路砧打到底，一共要多少 */ cost: number };
  sylvie: number; dragon: number; stage: DragonStage; air: number; airs: number[]; learned: string[]; hearts: number; evolved: DragonStage[]; waiting: string[]; perks: Record<string, number>;
  got: Got[]; asks: { battle: Partial<Record<Subject, number>>; hand: number; story: Partial<Record<ReadingLevel, number>>; work: number; /** 普通孩子在故事戰鬥裡真的抽了幾題；同一章裡重複的；答錯以後刻意再出的；出自人工題庫的 */ drawn: number; repeat: number; back: number; bank: number };
  legs: Leg[]; /** 野外的：看得到牠抬頭過來、真的碰到 */ notices: number; touched: number; loss: number; townWalk: number; /** 走路最快加幾成 */ quick: number;
}
export interface Run { play: Play; kid: Kid; chapters: Chapter[]; save: SaveData; wore: Map<string, [number, number]> }
export interface Tweak { /** 換一個亂數種子，看哪些數字只是運氣 */ luck?: number; /** 試算用：上場前改一改對手 */ foe?: (f: Foe, at: { where: Where; grade: number; save: SaveData }) => Foe; /** 試算用：多賣這些東西 */ goods?: readonly Item[]; /** 試算用：換掉貨架 */ shop?: (s: Shop) => Shop }

/** 換裝時怎麼比：戰鬥有用的先，趣味的後。比的是換上去以後全身加總差多少，到頂的能力再加也不算 */
const WORTH: Record<Gear['perk']['kind'], number> = { slash: 1, breath: 0.9, guard: 0.9, stars: 0.12, hint: 0.06, time: 0.35, pace: 0.4, berry: 0.03, sight: 0.1 };
const isGear = (i: Item | undefined): i is Gear => i?.kind === 'gear';
const FAKE = /^sim-gen-(\w+)-g([3-7])-([123])$/;
const START = Date.parse('2027-01-01T08:00:00Z');

export function walkBook(play: Play, kid: Kid, stops: readonly Stop[], tweak: Tweak = {}): Run {
  const which = KIDS.indexOf(kid), rnd = seeded(31 * PLAYS.indexOf(play) + 7 * which + 11 + 1000 * (tweak.luck ?? 0)), real = kid.name === '普通';
  const extra = new Map((tweak.goods ?? []).map((i) => [i.id, i])), item = (id: string) => extra.get(id) ?? itemById(id);
  const lib: Content = {
    ...content, item,
    shop: (id) => { const s = content.shop(id), t = s && tweak.shop ? tweak.shop(s) : s; return t && extra.size && !tweak.shop ? { ...t, stock: [...t.stock, ...extra.keys()] } : t; },
    // 沒有真的抽題時，用替身：科目、年級、難度照規則抽，其他照常結算
    question: (id) => { const m = FAKE.exec(id); return m ? { subject: m[1] as Subject, difficulty: Number(m[3]) as Difficulty, answer: 0 } : content.question(id); },
  };
  let save = defaultSave('旅人', 3, new Date(START)), now = START, spent = 0, act = -1, chapter: Chapter | undefined;
  const chapters: Chapter[] = [], wore: Run['wore'] = new Map(), turns = { side: 0, road: 0, chest: 0 }, streak = { use: 'read' as Use, sec: 0 };
  const wilds = new WildWalk(() => save, 11 + which + 10 * PLAYS.indexOf(play) + 1000 * (tweak.luck ?? 0));
  const visitedZones: string[] = [], ch = () => chapter!, today = () => taipeiDate(new Date(now));
  /** 每隔幾個做一個 */
  const every = (what: keyof typeof turns, share: number) => share > 0 && turns[what]++ % Math.round(1 / share) === 0;

  const book = (coins: number, label: string) => { if (coins > 0) ch().coinsIn[label] = (ch().coinsIn[label] ?? 0) + coins; if (coins < 0) ch().coinsOut[label] = (ch().coinsOut[label] ?? 0) - coins; };
  const act_ = (a: GameAction, label = '其他'): Result => { const r = apply(save, a, new Date(now), lib); if (!r.refused) { save = r.save; book(r.gains.coins, label); } return r; };
  /** 作答只碰學習紀錄。先把很大的故事紀錄拿開，結算完再放回去，規則一樣，快很多 */
  const answered = (id: string, right: boolean, label = '答題', daily: 'road' | 'practice' | null = null) => {
    const q = lib.question(id)!, p = save.progress, light: SaveData = { ...save, progress: { ...p, story: {}, endings: {}, flags: [], opened: [], seen: id in p.seen ? { [id]: p.seen[id]! } : {} } };
    const r = apply(light, { type: 'answer', id, choice: right ? q.answer : q.answer + 1, ...(daily && { [daily]: true }) }, new Date(now), lib);
    save = { ...r.save, progress: { ...r.save.progress, story: p.story, endings: p.endings, flags: p.flags, opened: p.opened, seen: Object.assign(p.seen, r.save.progress.seen) } };
    if (FAKE.test(id)) save.progress.wrongBook = save.progress.wrongBook.filter((x) => x !== id);
    book(r.gains.coins, label);
  };
  let daily = false, still = 0, scene = '';
  /** 上一次動手、打一場或做別的事以後，一直在讀的那一段 */
  let calm = { sec: 0, from: '' };
  const stir = () => { if (calm.sec) ch().calm.push({ ...calm, to: scene }); calm = { sec: 0, from: '' }; };
  const pass = (sec: number, use: Use) => {
    ch().seconds[use] += sec; now += sec * 1000; spent += sec;
    if (streak.use === use) streak.sec += sec; else if (sec >= ASSUME.blink) { streak.use = use; streak.sec = sec; }
    ch().streak[streak.use] = Math.max(ch().streak[streak.use], streak.sec);
    if (use === 'read') { calm.from ||= scene; calm.sec += sec; } else if (sec >= ASSUME.blink) stir();
    if (!daily && spent >= ASSUME.day * 60) { spent = 0; now += 86_400_000 - ASSUME.day * 60_000; ch().days++; daily = true; morning(); daily = false; }
  };

  // ── 戰鬥 ──
  /** 開打那一刻的對手。輸過以後會再算一次，因為長出來的部分會變少 */
  const known = (f: { foe: string; tune?: Tune }, script: string | null = null) => (s: SaveData): Foe => rival({ foe: f.foe, tune: f.tune, object: null, next: null, script }, s);
  /** 一場題目：普通孩子照遊戲真正的抽題，其他孩子只照比例抽科目與年級 */
  const askAll = (foe: Foe, log: readonly [boolean, Difficulty][], rite: boolean, /** 算每日數字的：野外、練習 */ daily: 'road' | 'practice' | null, /** 故事裡的戰鬥才真的抽題，免得跑太久 */ story: boolean) => {
    const subject = KIND_SUBJECT[foe.kind], reach = save.progress.subjects[subject].reach, counts = ch().asks;
    counts.battle[subject] = (counts.battle[subject] ?? 0) + log.length;
    const hand = rite || daily === 'road' ? -1 : handTurn(Math.max(foe.level, levelAt(reach)), 1, rnd);
    if (hand >= 0 && hand < log.length) counts.hand++;
    const pool = real && story ? questionsFor(foe, save.progress.seen, save.progress.wrongBook, save.progress.story, reach, save.progress.units) : null, used = new Set<string>();
    for (const [i, [right, d]] of log.entries()) {
      let id = '';
      if (pool && i !== hand) {
        const q = draw(pool, used, d, rnd); used.add(q.id); id = q.id; counts.drawn++;
        if (asked.has(id)) { if (save.progress.wrongBook.includes(id)) counts.back++; else counts.repeat++; }
        asked.add(id);
        if (!id.includes('-gen-')) counts.bank++;
      } else {
        let t = rnd(), grade = 3;
        for (const s of shares(reach)) { grade = s.grade; if ((t -= s.share) < 0) break; }
        id = `sim-gen-${subject}-g${grade}-${d}`;
      }
      answered(id, right, daily === 'road' ? '野外答題' : '答題', daily);
    }
  };
  const asked = new Set<string>();
  const battle = (where: Where, meet: Foe | ((s: SaveData) => Foe), { script = null, tune, levels, breath, wild, bridge }: { script?: string | null; tune?: Tune; levels?: readonly Difficulty[]; breath?: Breath; wild?: Wild; bridge?: Crossing } = {}): boolean => {
    const road = !!wild, practice = where === 'practice';
    const at = (s: SaveData) => typeof meet === 'function' ? meet(s) : meet, harder = (f: Foe) => tweak.foe?.(f, { where, grade: ch().grade, save }) ?? f, foe = at(save);
    const id = breath ? heartOf(breath).layers[trialOf(save, breath).layer]!.foe : foe.id, strong = harder(foe), big = foe.inscription.length === 16;
    const versesAt = (s: SaveData) => (road || breath || bridge ? 1 : versesIn({ foe: id, tune, object: null, next: null, script }, foe, s)), verses = versesAt(save);
    const counted = where === 'main' || where === 'side' || where === 'bridge', stat = counted ? measure(strong, teamFor(save, id), kid, ASSUME.rounds[where === 'main' ? 0 : 1], levels, verses) : { win: 0, asked: 0 };
    const bite = counted && !bridge ? cast({ ...newDuel(strong.hp, teamFor(save, id), { ...FRESH, verses }), stars: MAX_STARS }, 'breath', strong).dealt / strong.hp : 0;
    const bout: Bout = { where, act, script, foe: id, name: foe.name, level: foe.level, big, part: !!tune?.part || (tune?.share ?? 1) < 1, ...stat, bite, tries: 0, won: false, again: [] };
    // 主線輸了再打：長出來的部分變少，真名少分一句，上次念回的真名也還亮著
    if (where === 'main' && stat.win < ASSUME.sure) bout.again = [1, 2].map((times) => {
      const then = { ...save, progress: { ...save.progress, losses: { ...save.progress.losses, [id]: { times, kept: ASSUME.back / 3 } } } }, f = harder(at(then));
      return measure({ ...f, hp: Math.max(1, Math.round(f.hp * (1 - ASSUME.back / 3))) }, teamFor(save, id), kid, ASSUME.rounds[0], levels, versesAt(then)).win;
    });
    if (real && where === 'main') bout.blind = measure(strong, teamFor(save, id), { ...kid, plans: false }, ASSUME.rounds[0], levels, verses).win;
    ch().bouts.push(bout);
    for (;;) {
      // 輸過的對手，上次念回的真名亮著一部分
      const tally = bridge ? flagOf(bridge) : id, kept = counted ? save.progress.losses[tally]?.kept ?? 0 : 0, now_ = bout.tries ? harder(at(save)) : strong, log: [boolean, Difficulty][] = [], r = fight(kept ? { ...now_, hp: Math.max(1, Math.round(now_.hp * (1 - kept))) } : now_, teamFor(save, id), kid, rnd, levels, (right, d) => log.push([right, d]), versesAt(save));
      bout.tries++;
      askAll(foe, log, where === 'heart', road ? 'road' : practice ? 'practice' : null, counted);
      pass(ASSUME.bout + r.asked * ASSUME.question, where === 'heart' ? 'care' : 'fight');
      if (r.won) { bout.won = true; break; }
      ch().loss++;
      if (road) act_({ type: 'lose', foe: id, back: 0, road: true });
      if (where === 'heart' || practice || road) return false;
      act_({ type: 'lose', foe: tally, back: ASSUME.back });
      // 打不過時，買一罐熱湯帶著
      if (bout.tries > 1 && save.player.coins >= 12 && !act_({ type: 'buy', shop: 'finn', item: 'soup-jar' }, '補給').refused) act_({ type: 'use', item: 'soup-jar' });
      // 十次還打不過：記下來，讓故事走下去
      if (bout.tries >= 10) break;
    }
    if (breath) act_({ type: 'layer', breath }); else if (bridge) act_({ type: 'flag', flag: flagOf(bridge) }); else act_({ type: 'win', foe: id, ...(wild ? { road: true as const, at: wild.at, ...(wild.wet && { wet: true as const }) } : tune?.part ? { road: true as const } : practice && { practice: true as const }) }, practice ? '練習' : '打贏');
    return true;
  };

  /** 橋頭第一次喚名。規則照 usePlay.ts：贏過第一場以後才問，小龍躺著就先放行；沒有獎勵，也不跟著小龍長 */
  const cross = (b: Crossing | undefined) => {
    if (!b || save.progress.flags.includes(flagOf(b)) || !save.progress.restored.length || absent('dragon', save.progress)) return;
    battle('bridge', (s) => rival({ bridge: b, foe: 'bridge-colossus', object: null, next: null, script: null }, s), { bridge: b });
  };

  // ── 養成 ──
  const learn = () => {
    for (const who of ['sylvie', 'dragon'] as Who[]) for (let more = true; more;) {
      // 小龍先學練得最深的那一種氣息；希爾薇照劍、盾、路輪流往下學
      const branches = who === 'sylvie' ? TREE[who] : [...TREE[who]].sort((a, b) => (save.dragon.essence[b.id as Breath] ?? 0) - (save.dragon.essence[a.id as Breath] ?? 0));
      const next = branches.flatMap((b) => b.skills.map((s, i) => ({ s, i }))).filter(({ s }) => skillGate(save, who, s.id) === 'ready').sort((a, b) => a.i - b.i)[0];
      more = !!next && !act_({ type: 'learn', who, skill: next.s.id }).refused;
      if (more) { ch().learned.push(next!.s.name); pass(ASSUME.buy, 'care'); }
    }
  };
  const grow = () => {
    const next = nextStage(save);
    if (!next?.ready) return;
    const gems = BREATHS.filter((b) => (save.dragon.hearts[b] ?? 0) > 0 && deepEnough(save, next.stage, [b])).slice(0, heartsFor(next.stage));
    if (!act_({ type: 'evolve', hearts: gems }).refused) { ch().evolved.push(next.stage); pass(ASSUME.evolve, 'care'); }
  };
  /** 少哪一顆心石就去試那一道門；一天最多輸三場就收 */
  const trials = () => {
    const stage = STAGES[STAGES.indexOf(save.dragon.stage) + 1], rule = stage && RULES[stage];
    if (!rule) return;
    let lost = 0;
    const deep = awakened(save).filter((b) => airOf(save.dragon.essence, b) >= rule.air).sort((a, b) => (save.dragon.essence[b] ?? 0) - (save.dragon.essence[a] ?? 0));
    for (const b of deep) {
      if (deep.filter((x) => (save.dragon.hearts[x] ?? 0) > 0).length >= rule.hearts) break;
      const had = save.dragon.hearts[b] ?? 0;
      while (!(save.dragon.hearts[b] ?? 0) && doorOf(save, b, today()) === 'open' && lost < 3) {
        const { layer, won } = trialOf(save, b);
        if (!battle('heart', heartFoe(b, layer, won), { breath: b, levels: levelsOf(layer, won) })) lost++;
      }
      if (!had && save.dragon.hearts[b]) ch().hearts++;
    }
    grow();
  };
  const morning = () => {
    // 餵到七分飽：先吃手上的星莓，再吃別的，沒有就買星莓
    for (let n = 0; n < 6 && save.dragon.needs.hunger < 70; n++) {
      const own = [BERRY, ...save.inventory.map((i) => i.item)].find((id) => countOf(save, id) > 0 && item(id)?.kind === 'food');
      if (!own && act_({ type: 'buy', shop: 'finn', item: BERRY }, '食物').refused) { ch().hungry++; break; }
      act_({ type: 'feed', item: own ?? BERRY }); pass(ASSUME.feed, 'care');
    }
    const here = visitedZones.at(-1), folk = here ? folkAt(here) : undefined;
    for (const c of folk?.chores.filter((c) => choreReady(save.progress.chores[c.id], answeredOf(save.progress))).slice(0, play.chores) ?? []) { act_({ type: 'chore', zone: here!, id: c.id }, '幫忙'); pass(ASSUME.chore, 'care'); }
    if (play.plot && here && plotAt(here)) {
      const mine = save.progress.plots[here], crop = cropById(mine?.crop ?? plotAt(here)!.crops[0]!);
      if (mine && growthOf(crop, mine.from, answeredOf(save.progress)) >= RIPE && !act_({ type: 'harvest', zone: here }).refused) for (let i = 0; i < 3; i++) act_({ type: 'give', zone: here, item: cropItem(crop.id) }, '種地');
      if (!save.progress.plots[here]) act_({ type: 'plant', zone: here, crop: crop.id });
      pass(ASSUME.chore, 'care');
    }
    // 先找龍巢推薦的那一位；沒有推薦的時候，找最缺的那種氣息練習
    if (!apart(save.progress)) for (let i = 0; i < play.practice; i++) {
      const left = save.progress.restored.filter((id) => !save.daily.practiced.includes(id)).map((id) => foes.find((f) => f.id === id)!);
      const least = left.sort((a, b) => (save.dragon.essence[BREATHS.find((x) => BREATH[x].subject === KIND_SUBJECT[a.kind])!] ?? 0) - (save.dragon.essence[BREATHS.find((x) => BREATH[x].subject === KIND_SUBJECT[b.kind])!] ?? 0) || a.level - b.level)[0];
      const pick = mateOf(save, save.progress.restored.map((id) => foes.find((f) => f.id === id)!), today()) ?? least;
      if (pick) { battle('practice', known({ foe: pick.id })); wilds.practised(); }
    }
    learn(); trials();
  };

  // ── 買東西 ──
  const shops = () => [...new Set(visitedZones)].flatMap((id) => objectsOf(zoneById(id)).flatMap((o) => (o.shop ? [{ shop: o.shop, zone: id }] : [])));
  const onSale = (): { shop: string; item: Item }[] => { const seen = new Set<string>(); return shops().flatMap(({ shop, zone }) => stockOf(lib.shop(shop)!, zone).flatMap((id) => (seen.has(id) || !item(id)?.price || !onShelf(item(id)!, save.progress) ? [] : (seen.add(id), [{ shop, item: item(id)! }])))); };
  const total = (equipment: SaveData['equipment'], tempered = save.progress.tempered) => { const p = perksOf(equipment, (id) => forged(item(id), tempered), save.progress.lifted, content.sets, save.sylvie); return (Object.keys(WORTH) as Gear['perk']['kind'][]).reduce((n, k) => n + p[k] * WORTH[k], 0); };
  /** 材料和錢都夠打到底的時候，拿打好以後的樣子來比，不然新的永遠輸給打過的 */
  const ahead = (g: Gear): number => { let bits = save.inventory.reduce((n, i) => n + (item(i.item)?.kind === 'material' ? i.count : 0), 0), coins = save.player.coins - 30, n = 0; for (const f of FORGE.slice(save.progress.tempered[g.id] ?? 0, forgeMax(g))) { if ((bits -= f.materials) < 0 || (coins -= f.coins) < 0) break; n++; } return (save.progress.tempered[g.id] ?? 0) + n; };
  const better = (g: Gear) => total({ ...save.equipment, [g.slot]: g.id }, forgeable(g) ? { ...save.progress.tempered, [g.id]: ahead(g) } : undefined) - total(save.equipment);
  const dress = () => {
    for (const slot of SLOTS) {
      const best = save.inventory.map((i) => item(i.item)).filter((i): i is Gear => isGear(i) && i.slot === slot && !i.curse).sort((a, b) => better(b) - better(a))[0];
      if (!best || better(best) <= 1e-9 || save.equipment[slot] === best.id) continue;
      const old = save.equipment[slot];
      act_({ type: 'equip', item: best.id });
      if (old) wore.get(old)![1] = ch().n;
      wore.set(best.id, [wore.get(best.id)?.[0] ?? ch().n, Infinity]);
    }
  };
  const tasted = new Set<string>([BERRY]);
  const wants = () => onSale().filter((x): x is { shop: string; item: Gear } => isGear(x.item) && !x.item.curse && countOf(save, x.item.id) === 0 && better(x.item) > 1e-9).sort((a, b) => better(b.item) - better(a.item) || a.item.price! - b.item.price!);
  const decor = () => onSale().filter((x) => x.item.kind === 'decor' && countOf(save, x.item.id) === 0).sort((a, b) => a.item.price! - b.item.price!);
  /** 已經安定下來的地方，還可以出的下一份，便宜的先出 */
  const pledges = () => [...new Set(visitedZones)].filter((id) => settledIn(zoneById(id), save.progress)).flatMap((id) => { const m = mendAt(id), share = m && paidOf(m, save.progress.mended), step = m && nextOf(m, share!); return step ? [{ zone: id, share: share!, coins: step.coins, rest: m.steps.slice(share).reduce((n, x) => n + x.coins, 0) }] : []; }).sort((a, b) => a.coins - b.coins);
  const shopping = (end: boolean) => {
    dress();
    // 手上留三十枚買吃的
    for (let w = wants().filter((x) => x.item.price! + 30 <= save.player.coins)[0]; w; w = wants().filter((x) => x.item.price! + 30 <= save.player.coins)[0]) {
      if (act_({ type: 'buy', shop: w.shop, item: w.item.id }, '裝備').refused) break;
      ch().got.push({ id: w.item.id, from: 'buy', up: true }); pass(ASSUME.buy, 'care'); dress();
    }
    // 身上的裝備拿去路砧：材料夠、錢也夠就打
    for (const slot of SLOTS) {
      const g = save.equipment[slot] ? item(save.equipment[slot]!) : undefined, times = g ? save.progress.tempered[g.id] ?? 0 : 0, need = g && forgeable(g) ? forgeNext(g, times) : undefined;
      if (!g || !need || !forgeable(g) || save.player.coins < need.coins + 30) continue;
      const bits = save.inventory.filter((i) => item(i.item)?.kind === 'material').flatMap((i) => Array<string>(i.count).fill(i.item)).slice(0, need.materials);
      if (bits.length === need.materials && !act_({ type: 'temper', item: g.id, with: bits }, '路砧').refused) pass(ASSUME.buy, 'care');
    }
    // 沒吃過的東西各買一份嘗嘗看
    for (const f of onSale()) if (f.item.kind === 'food' && !tasted.has(f.item.id) && save.player.coins >= ASSUME.taste && !act_({ type: 'buy', shop: f.shop, item: f.item.id }, '嘗鮮').refused) tasted.add(f.item.id);
    // 每章挑幾件擺設，錢要夠多才買
    for (let n = 0; end && n < ASSUME.decor[PLAYS.indexOf(play)]!; n++) { const pretty = decor()[0]; if (pretty && save.player.coins >= pretty.item.price! + 100 && !act_({ type: 'buy', shop: pretty.shop, item: pretty.item.id }, '擺設').refused) pass(ASSUME.buy, 'care'); }
    // 鎮上一起蓋的東西，幫忙出幾份
    for (let n = 0; end && n < ASSUME.mend[PLAYS.indexOf(play)]!; n++) { const s = pledges()[0]; if (s && save.player.coins >= s.coins + ASSUME.spare && !act_({ type: 'mend', zone: s.zone, share: s.share }, '一起蓋').refused) pass(ASSUME.buy, 'care'); }
  };
  const gained = (items: readonly string[], from: Got['from']) => { for (const id of items) { const g = item(id); if (isGear(g)) ch().got.push({ id, from, up: !g.curse && better(g) > 1e-9 }); } };

  // ── 走路 ──
  let town: Spot = { zone: '', room: null, at: [0, 0], key: '' }, road: Pt | null = null;
  const stroll = (from: Pt, to: Pt) => {
    const path = pathOf(from, to, save.progress), fast = 1 + perksIn(save).pace;
    ch().quick = Math.max(ch().quick, fast - 1);
    wilds.arrive(from);
    for (const p of path) {
      pass(p.seconds / fast, 'walk');
      cross(onBridge(realm(), p.at[0] * SCALE, p.at[1] * SCALE)?.gate);
      wilds.walk(p.at, p.seconds / fast, today(), apart(save.progress), ({ foe, wild, levels }) => {
        ch().touched++;
        return every('road', play.road) ? battle('road', foe, { levels, wild }) ? 'won' : 'lost' : 'left';
      }, () => { ch().notices++; });
    }
  };
  /** 離目的地最近、去過的城鎮；搭驛馬過去再走 */
  const nearest = (to: Pt): string | null => [...new Set(visitedZones)].sort((a, b) => lasts(pathOf(gateOf(zoneById(a)), to, save.progress)) - lasts(pathOf(gateOf(zoneById(b)), to, save.progress)))[0] ?? null;
  const enter = (z: Zone) => {
    if (town.zone === z.id && !road) return;
    if (!visitedZones.includes(z.id)) {
      const to = gateOf(z), here: Pt = road ?? (town.zone ? gateOf(zoneById(town.zone)) : gateOf(z));
      if (town.zone && stopOf(z) !== stopOf(zoneById(town.zone))) {
        const hub = nearest(to)!, from = gateOf(zoneById(hub)), direct = pathOf(here, to, save.progress), ride = lasts(pathOf(from, to, save.progress)) + 1 < lasts(direct) ? hub : null, path = ride ? pathOf(from, to, save.progress) : direct;
        ch().legs.push({ from: zoneById(town.zone).name, to: z.name, ride: ride && zoneById(ride).name, seconds: lasts(path), units: path.reduce((n, p) => n + p.step, 0), ...blankOf(path, sightsOf(save)), direct: lasts(direct) });
        stroll(ride ? from : here, to);
        if (play.side) act_({ type: 'survey', place: z.name }, '測繪');
      }
      visitedZones.push(z.id);
      town = { zone: z.id, room: null, at: z.spawn, key: `${z.id}@` };
      road = null;
      arrive(z);
    } else visitedZones.push(...visitedZones.splice(visitedZones.indexOf(z.id), 1));
    if (town.zone !== z.id || road) town = { zone: z.id, room: null, at: z.spawn, key: `${z.id}@` };
    road = null;
  };
  /** 第一次到：開箱子、撿東西、逛一逛 */
  const arrive = (z: Zone) => { for (const o of objectsOf(z)) if (content.chest(z.id, o.id) && every('chest', play.chest)) { const r = act_({ type: 'open', zone: z.id, object: o.id }, '箱子'); if (!r.refused) gained(r.gains.items, 'chest'); } shopping(false); };
  /** 鎮上站著的對手：故事不會叫孩子去打，想打的自己走過去 */
  const strays = (z: Zone) => { for (const o of objectsOf(z)) if (o.foe && !save.progress.restored.includes(o.foe) && every('side', play.side)) battle('town', known({ foe: o.foe })); };

  // ── 從頭走到尾 ──
  const close = () => {
    learn(); trials(); shopping(true); learn();
    const c = ch(), all = wants(), pretty = decor();
    Object.assign(c, {
      coins: save.player.coins, sylvie: save.sylvie.level, dragon: levelOf(save.dragon.xp), stage: save.dragon.stage, airs: BREATHS.map((b) => airOf(save.dragon.essence, b)), air: BREATHS.reduce((n, b) => n + airOf(save.dragon.essence, b), 0),
      waiting: nextStage(save)?.needs.filter((n) => !n.ok).map((n) => `${n.label} ${n.have}／${n.want}`) ?? [], perks: perksIn(save),
      wish: { gear: all.length, decor: pretty.length, cheapest: all.length ? Math.min(...all.map((x) => x.item.price!)) : null, cost: [...all, ...pretty].reduce((n, x) => n + x.item.price!, 0) + pledges().reduce((n, x) => n + x.rest, 0) + SLOTS.reduce((n, slot) => { const g = save.equipment[slot] ? item(save.equipment[slot]!) : undefined; return n + (g && forgeable(g) ? FORGE.slice(save.progress.tempered[g.id] ?? 0, forgeMax(g)).reduce((m, f) => m + f.coins, 0) : 0); }, 0) },
    });
  };
  const open = (s: Stop) => {
    asked.clear();
    chapter = { n: s.chapter, title: s.title, grade: s.volume, acts: 0, sides: 0, tales: 0, days: 0, bouts: [], seconds: { read: 0, fight: 0, walk: 0, care: 0 }, streak: { read: 0, fight: 0, walk: 0, care: 0 }, plain: 0, calm: [], coinsIn: {}, coinsOut: {}, coins: 0, hungry: 0, wish: { gear: 0, decor: 0, cheapest: null, cost: 0 }, sylvie: 1, dragon: 1, stage: 'hatchling', air: 0, airs: [], learned: [], hearts: 0, evolved: [], waiting: [], perks: {}, got: [], asks: { battle: {}, hand: 0, story: {}, work: 0, drawn: 0, repeat: 0, back: 0, bank: 0 }, legs: [], notices: 0, touched: 0, quick: 0, loss: 0, townWalk: 0 };
    chapters.push(chapter);
    if (save.player.grade !== s.volume || !save.progress.flags.includes(`volume-${s.volume}`)) act_({ type: 'grade', grade: s.volume as 3 });
  };
  for (const s of stops) {
    const { id } = s.leaf, q = quests.find((x) => x.questId === id), script = scriptOf(id);
    if (chapter?.n !== s.chapter) { if (chapter) close(); open(s); }
    if (s.kind === 'main') act++;
    else {
      // 前面跳過的支線，接在它後面的也接不到
      const needs = (q?.needs ?? script.tale?.needs ?? []).every((f) => has(save.progress, f) || !f.startsWith('done:'));
      if (!needs || !every('side', play.side)) continue;
    }
    if (s.kind === 'main') { ch().acts++; } else if (s.kind === 'side') ch().sides++; else ch().tales++;
    if (s.kind === 'tale') {
      const t = script.tale!, g = kingdom.regions.findIndex((r) => r.id === t.region), spot = t.station ? stations.find((x) => x.id === t.station)!.at as Pt : realm().whole.spots.find((x) => x.region === g && x.fork === t.stop! - 1)!.at;
      const hub = gateOf(zoneById(nearest(spot)!)), from = road && lasts(pathOf(road, spot, save.progress)) < lasts(pathOf(hub, spot, save.progress)) ? road : hub;
      stroll(from, spot); road = spot; wilds.storied();
    } else enter(q ? zoneById(q.zone) : towns.find((z) => z.story === id)!);
    still = 0; scene = s.leaf.title;
    for (const e of scenesOf(s)) { if (e.t !== 'read') still = 0; switch (e.t) {
      case 'read': { const sec = (e.zh / ASSUME.speed[which]! + e.sea / ASSUME.sea) * 60; still += sec; ch().plain = Math.max(ch().plain, still); pass(sec, 'read'); break; }
      case 'pick': pass((e.zh / ASSUME.speed[which]!) * 60 + ASSUME.pick, 'read'); break;
      case 'work': ch().asks.work++; pass((e.zh / ASSUME.speed[which]!) * 60 + ASSUME.work, 'read'); stir(); break;
      case 'ask': {
        pass((e.zh / ASSUME.speed[which]!) * 60 + e.ids.length * ASSUME.ask, 'read');
        for (const x of e.ids) { const l = lookup(x)!; ch().asks.story[l.level!] = (ch().asks.story[l.level!] ?? 0) + 1; answered(x, rnd() < kid.right[l.difficulty - 1]!); }
        break;
      }
      case 'walk': {
        const z = present(zoneById(town.zone), !!save.progress.story[zoneById(town.zone).story]?.ending), w = townWalk(town, z, e.object, [...(q?.adds ?? []), ...quests.filter((x) => x.zone === town.zone).flatMap((x) => x.adds ?? []), ...objectsOf(zoneById(town.zone)).map((o) => ({ ...o, room: zoneById(town.zone).rooms?.find((r) => r.objects.includes(o as never))?.id }))] as (ZoneObject & { room?: string })[]);
        cross(w.bridge); town = w.to; ch().townWalk = Math.max(ch().townWalk, w.px / ASSUME.town); pass(w.px / ASSUME.town / (1 + perksIn(save).pace), 'walk');
        break;
      }
      case 'fight': battle(s.kind === 'main' ? 'main' : 'side', known(e, id), { script: id, tune: e.tune }); break;
    } }
    save.progress.flags = [...new Set([...save.progress.flags, ...flagsOf(s)])];
    save.progress.story[id] = { beat: script.beats.length - 1, at: s.leaf.ending, ending: null, turns: [...s.leaf.turns] };
    const r = act_({ type: 'ending', chapter: id, ending: s.leaf.ending }, s.kind === 'main' ? '主線結局' : '支線結局');
    if (r.refused) throw new Error(`${id} 走不完：${r.refused}`);
    gained(r.gains.items, s.kind === 'main' ? 'main' : 'side');
    dress(); learn(); grow();
    if (s.kind === 'main' && !q) strays(zoneById(town.zone));
  }
  stir(); close();
  return { play, kid, chapters, save, wore };
}
/** 走這一篇的時候，選擇會立下的旗標 */
const flagsOf = ({ leaf }: Stop): string[] => { const s = scriptOf(leaf.id); return retell(s, { beat: s.beats.length, at: null, ending: leaf.ending, turns: leaf.turns }).flatMap(({ node: n, chosen }) => (n.type === 'choice' ? (n.options.find((o) => o.text === chosen)?.effects ?? []).flatMap((e) => (e.kind === 'flag' ? [e.flag] : [])) : [])); };

const copy = <T>(v: T): T => {
  if (Array.isArray(v)) return v.map(copy) as T;
  if (!v || typeof v !== 'object') return v;
  const out: Record<string, unknown> = {};
  for (const k in v) out[k] = copy(v[k]);
  return out as T;
};
export function runAll(plays: readonly Play[] = PLAYS, kids: readonly Kid[] = KIDS, tweak: Tweak = {}, stops = stopsOf()): Run[] {
  // 抽題用的是 Math.random；換成固定種子，報告每次都一樣。結算每次都整份複製存檔，換成只抄純資料的寫法，結果相同，快四倍
  const was = { random: Math.random, clone: globalThis.structuredClone };
  globalThis.structuredClone = copy as typeof structuredClone;
  try { return plays.flatMap((p) => kids.map((k) => { Math.random = seeded(20261227 + (tweak.luck ?? 0)); return walkBook(p, k, stops, tweak); })); } finally { Math.random = was.random; globalThis.structuredClone = was.clone; }
}

// ── 報告 ─────────────────────────────────────────────

const FILE = new URL('../docs/pace.md', import.meta.url);
/** 會改到結果的數值與規則。劇本只看有哪幾篇、各有幾場戰鬥幾道題，改字不必重跑 */
const RULE_FILES = [
  ...['foes', 'gear', 'items', 'mends', 'shops', 'finds', 'sets', 'hearts', 'plots', 'maps/kingdom', 'maps/kingdom-stations', 'maps/kingdom-crossroads', 'maps/kingdom-openings'].map((f) => `src/content/${f}.json`),
  ...['battle', 'breath', 'duel', 'foe', 'gear', 'growth', 'hearts', 'mends', 'reach', 'realm', 'skilltree'].map((f) => `src/engine/${f}.ts`),
  'src/ui/battle/team.ts', 'src/engine/landform/haul.ts', 'src/save/actions.ts', 'src/ui/flow.ts', 'src/engine/bridges.ts', 'src/content/crossings.ts', 'docs/quests-g7.md', 'scripts/pace.ts', 'scripts/pace-report.ts', 'scripts/pace-wild.ts', 'src/content/haunts.json', 'src/ui/wild.ts', ...readdirSync(new URL('../src/engine/roam', import.meta.url)).filter((f) => f.endsWith('.ts')).sort().map((f) => `src/engine/roam/${f}`), 'scripts/balance.ts',
];
/** 這份報告是用哪一版的規則與劇本算的 */
export function stamp(stops: readonly Stop[]): string {
  const root = `${import.meta.dir}/..`, goods = readdirSync(`${root}/src/content/goods`).filter((f) => f.endsWith('.json')).sort().map((f) => `src/content/goods/${f}`), hash = new Bun.CryptoHasher('sha256');
  for (const f of [...RULE_FILES, ...goods]) hash.update(readFileSync(`${root}/${f}`, 'utf8').replaceAll('\r', ''));
  // 路邊的見聞只看擺在哪裡，改字不必重跑
  hash.update(roadPages.map((p) => `${p.id} ${p.at}`).join());
  for (const s of stops) hash.update(`${s.kind} ${s.chapter} ${s.leaf.id} ${scenesOf(s).map((e) => (e.t === 'ask' ? `ask${e.ids.length}` : e.t === 'fight' ? e.foe : e.t === 'read' ? '' : e.t)).join()}`);
  return hash.digest('hex').slice(0, 16);
}
const sealed = (text: string, stops: readonly Stop[]) => `${text}\n<!-- 量測依據 ${stamp(stops)} -->\n`;
/** 只比量測依據，不重跑，一秒內答得出來 */
export const fresh = (stops: readonly Stop[] = stopsOf()): boolean => readFileSync(FILE, 'utf8').includes(`量測依據 ${stamp(stops)} `);

if (import.meta.main) {
  const stops = stopsOf(), at = process.argv.indexOf('--luck');
  if (process.argv.includes('--check')) { if (!fresh(stops)) { console.error('docs/pace.md 不是最新的，請執行 bun run pace'); process.exit(1); } }
  // 只走這一個種子，印出有運氣成分的那幾個數字，給下面收
  else if (at > 0) console.log(JSON.stringify(runAll(PLAYS, KIDS, { luck: Number(process.argv[at + 1]) }, stops).map(lucky)));
  else {
    // 一個種子一個行程，同時走
    const others = Array.from({ length: ASSUME.seeds - 1 }, (_, i) => Bun.spawn([process.execPath, import.meta.path, '--luck', `${i + 1}`], { stdout: 'pipe', stderr: 'inherit' }));
    const runs = runAll(PLAYS, KIDS, {}, stops), more = await Promise.all(others.map(async (o) => JSON.parse(await new Response(o.stdout).text()) as ReturnType<typeof lucky>[]));
    writeFileSync(FILE, sealed(report(runs, stops, [runs.map(lucky), ...more]), stops)); console.log('docs/pace.md 已更新');
  }
}
