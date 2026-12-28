/**
 * 存檔型別（草稿版，依 SPEC.md §3 資料模型）
 *
 * 存檔真相在 host 端 DB（SQLite + Drizzle），本型別為 API 組裝回傳的
 * 全量快照；localStorage 只作離線快取與訪客 token（ARCHITECTURE.md）。
 * version 遞增必附遷移函數與 smoke test，舊存檔不得遺失。
 */

import { fresh, type Wild } from '../engine/roam/spoils.ts';
import { UNNAMED } from '../engine/names.ts';
import type { Review, UnitRecord } from '../engine/study.ts';
import { reachFrom } from '../engine/reach.ts';
import type { Breath } from '../engine/breath.ts';

export type Subject =
  | 'chinese'
  | 'math'
  | 'english'
  | 'science'
  | 'social'
  | 'art'
  | 'health'
  | 'integrated';

export const SUBJECTS: readonly Subject[] = [
  'chinese',
  'math',
  'english',
  'science',
  'social',
  'art',
  'health',
  'integrated',
] as const;

/** 城堡九房（小龍漫遊範圍，龍巢為家） */
export type RoomSlug =
  | 'zong-he-kong-jian' // 綜合空間
  | 'cheng-bao-shu-fang' // 城堡書房
  | 'yi-shi-ting' // 議事廳
  | 'zhuang-bei-jian' // 裝備間
  | 'mo-fa-ta' // 魔法塔
  | 'ai-kou' // 隘口
  | 'jiao-yi-ting' // 交誼廳
  | 'long-chao' // 龍巢
  | 'mou-xian-di-tu'; // 冒險地圖

export const ROOMS: readonly RoomSlug[] = ['zong-he-kong-jian', 'cheng-bao-shu-fang', 'yi-shi-ting', 'zhuang-bei-jian', 'mo-fa-ta', 'ai-kou', 'jiao-yi-ting', 'long-chao', 'mou-xian-di-tu'];

export type DragonStage =
  | 'egg'
  | 'hatchling'
  | 'juvenile'
  | 'young'
  | 'adult'
  | 'ancient';


export interface DragonNeeds {
  hunger: number; // 飽食 0–100
  energy: number; // 精力 0–100
  mood: number; // 心情 0–100
  bond: number; // 親密度 0–100
}

export interface SubjectProgress {
  answered: number;
  correct: number;
  /** 熟練度 0–100（SPEC §2.6） */
  mastery: number;
  /** 這一科的程度，用年級表示，可以是 4.3（src/engine/reach.ts） */
  reach: number;
  unitsDone: string[];
}

/** 適用年級：2＝練習場、3–6＝國小、7＝國一（WORLD §8） */
export type Grade = 2 | 3 | 4 | 5 | 6 | 7;

/** 字幕：中文、中英對照、只有英文、先聽再看（docs/english-voice.md） */
export type Subtitle = 'zh' | 'both' | 'en' | 'listen';
/** 對話底下的海語字卡：不加、慢慢加、多一點（docs/english-voice.md〈慢慢加〉） */
export const SEA_STEPS = ['off', 'few', 'more'] as const;
export type SeaStep = (typeof SEA_STEPS)[number];

/** 作答時間：標準、加長、不限時（家長可調） */
export type TimeMode = 'standard' | 'relaxed' | 'off';

/** 裝備欄位：前九格給希爾薇，後三格給小龍 */
export const SLOTS = ['weapon', 'shield', 'helm', 'armor', 'gloves', 'boots', 'belt', 'charm', 'ring', 'cape', 'bell', 'crest'] as const;
export type Slot = (typeof SLOTS)[number];
export const DRAGON_SLOTS: readonly Slot[] = ['cape', 'bell', 'crest'];
export const bareSlots = (): Record<Slot, string | null> => Object.fromEntries(SLOTS.map((s) => [s, null])) as Record<Slot, string | null>;

/** 一章的進度：第幾段、停在哪個節點、讀到哪個結局 */
export interface StoryProgress {
  beat: number;
  at: string | null;
  ending: string | null;
  /** 走過的岔路，往回看時照著重現（src/engine/retell.ts） */
  turns: string[];
  /** 走完以後又走一次，走到哪裡。走完才換掉上面的結果，在那之前世界都照舊（src/engine/paths.ts） */
  again?: Rerun | undefined;
}
export interface Rerun { beat: number; at: string | null; turns: string[]; /** 這一次的選擇立下的旗標 */ flags: string[] }

export const TEXT_SIZES = ['small', 'medium', 'large'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
/** 讀對話的方式：一句一句接上來，或一次展開整段 */
export const PACES = ['line', 'whole'] as const;
export type Pace = (typeof PACES)[number];
/** 野外多久有一隻失名者走過來（src/engine/roam/tune.ts 的 quiet）；要關掉用 encounters */
export const ENCOUNTER_RATES = ['rare', 'normal', 'often'] as const;
export type EncounterRate = (typeof ENCOUNTER_RATES)[number];
/** 路上的話多久聽見一次（src/engine/overheard.ts 的 TALK） */
export const TALK_MODES = ['quiet', 'normal', 'chatty', 'off'] as const;
export type TalkMode = (typeof TALK_MODES)[number];

/** 一條長路上的位置：x 沿著大路、off 是離開大路多遠、max 走過最遠處、depths 十條岔路各走到多深 */
export interface RoadMark { x: number; off: number; max: number; depths: number[] }
export type Heartstones = Partial<Record<Breath, number>>;
/** 各種氣息的累計經驗 */
export type Essence = Partial<Record<Breath, number>>;
/** 一道門的進度：過了幾層（0–2）、總共拿過幾顆、上次拿到的日期 */
export interface Trial { layer: number; won: number; last: string }
export interface SaveData {
  version: 3;
  player: { name: string; grade: Grade; coins: number; /** 離開時的位置；座標單位依地圖而定 */ mapPos: { zone: string; at: [number, number]; /** 大地圖的位置是照哪一份路網存的（engine/resettle.ts）；沒有就是路重鋪以前 */ net?: string | undefined } | null };
  dragon: {
    name: string;
    /** 孩子替牠取過名字。沒有這一格的舊存檔，名字不是預設的就算取過 */
    named: boolean;
    stage: DragonStage;
    /** 目前的外觀（engine/breath.ts 的 LOOKS） */
    look: string;
    /** 舊存檔已經喚起的氣息，門一直開著 */
    breaths: Breath[];
    /** 每種氣息的經驗：替那一種失名者找回名字得來（growth.ts 的 AIR_AT） */
    essence: Essence;
    /** 手上的心石，進化或換樣子時用掉 */
    hearts: Heartstones;
    /** 已經換過、可以隨時換回來的外觀；銀白不用記 */
    forms: string[];
    /** 技能樹上點過的（skilltree.ts） */
    arts: string[];
    needs: DragonNeeds;
    xp: number;
    location: RoomSlug;
    locationSince: string; // ISO8601 +08:00
    /** 已領過「找到牠」獎勵的那一次停留（等於當時的 locationSince） */
    foundSince: string | null;
    sleeping: boolean;
    lastTick: string;
    lastAction: string; // 最近行為台詞
    actionCount: number;
  };
  /** 龍巢那一隻。名字和冒險裡的龍分開；空的就是還沒取（docs/dragon-lineage.md 第 8 節） */
  pet: { name: string };
  /** 希爾薇成長（工作線加成，SPEC §2.6） */
  sylvie: { knightXp: number; battleXp: number; level: number; skills: string[] };
  progress: {
    subjects: Record<Subject, SubjectProgress>;
    /** 家長報告近 7 日 */
    dailyStudy: { date: string; answered: number; correct: number }[];
    lighthouses: number;
    /** 舊版沒有地點明細，原有盞數只保留在原年級。 */
    lampBase: { grade: number; count: number } | null;
    questsDone: string[];
    mapUnlocked: string[];
    wrongBook: string[]; // 題目 id
    /** 每個單元答得如何、補對的題哪天再遇到（src/engine/study.ts） */
    units: Record<string, UnitRecord>;
    review: Record<string, Review>;
    /** 每題累計答對次數，重複題的經驗遞減 */
    seen: Record<string, number>;
    story: Record<string, StoryProgress>;
    /** 每一篇真的走完過的結局代號，照第一次走到的先後，不重複。現在是哪一個看 story[id].ending */
    endings: Record<string, string[]>;
    flags: string[];
    /** 已復名的對手（foes.json 的 id） */
    restored: string[];
    /** 已測繪的地點 */
    surveyed: string[];
    /** 大地圖走過的地方，用來擦開白蝕 */
    walked: [number, number][];
    /** 各地區走過的格子（隔幾格記一點），城鎮地圖照這個顯現 */
    explored: Record<string, [number, number][]>;
    /** 各條長路走到哪裡（docs/long-roads.md） */
    roads: Record<string, RoadMark>;
    /** 還沒讀完的長文夾的書籤：q 是正在答的第幾題（0 是還在讀），y 是讀到第幾段 */
    marks: Record<string, { q: number; y: number }>;
    /** 路上聽見、整段說完的話：片段鍵 → 當時的說法，空字串是沒有分支的那一種 */
    talks: Record<string, string>;
    /** 已打開的箱子：地區/物件 */
    opened: string[];
    /** 每個地方那一小塊地：種了什麼、種下時一共答過幾題 */
    plots: Record<string, { crop: string; from: number }>;
    /** 收成過幾次，依作物 */
    grown: Record<string, number>;
    /** 在每個地方幫過幾次小忙，只增不減；常住的人照這個認得你 */
    helped: Record<string, number>;
    /** 順手幫過的忙：做過幾次、上次做完時一共答過幾題（docs/folk.md） */
    chores: Record<string, { times: number; from: number }>;
    /** 鎮上一起蓋的東西，每個地方出過幾份（docs/mends.md） */
    mended: Record<string, number>;
    /** 已解開詛咒的物品 */
    lifted: string[];
    /** 在路砧打過幾次的裝備：1 打磨、2 刻銘 */
    tempered: Record<string, number>;
    /** 還沒贏過的對手：輸過幾次、下次保留多少真名（0–0.34）。解咒戰的代號是「curse:物品」 */
    losses: Record<string, { times: number; kept: number }>;
    /** 住下來的失名者：每一種第一次在野外喚回名字的那一隻，住在哪裡、哪一天、家在不在水上（src/engine/roam/settle.ts） */
    settled: Record<string, { at: [number, number]; on: string; wet: boolean }>;
    /** 營火邊得到的餘燼：下一場開場帶 2 顆星 */
    ember: boolean;
    /** 正在跟著走的支線；null 是主線 */
    tracked: string | null;
    /** 每種氣息最近一次在喚名戰派上用場的日期 */
    /** 心石試煉 */
    trials: Partial<Record<Breath, Trial>>;
    breathed: Partial<Record<Breath, string>>;
  };
  /** 所有物品共用一個背包，裝備穿上後仍留在這裡 */
  inventory: { item: string; count: number }[];
  equipment: Record<Slot, string | null>;
  /** 擺在龍巢的擺設，最多三件 */
  nest: string[];
  visitorLog: { nickname: string; action: string; at: string }[];
  workXpLog: { date: string; source: string; xp: number }[];
  /** 每日封頂計數（Asia/Taipei 日期界） */
  daily: { date: string; careXp: number; careBond: number; workXp: number; found: number; practiced: string[]; /** 今天和芬恩議價的結果 */ haggled: 'won' | 'lost' | null; /** 今天領過久別的氣息獎勵 */ rested: boolean; /** 今天在野外和練習的紀錄 */ wild: Wild };
  settings: {
    sound: boolean;
    reducedMotion: boolean;
    zhuyin: boolean;
    time: TimeMode;
    /** 英文配音 */
    voice: boolean;
    subtitle: Subtitle;
    /** 海語字卡 */
    sea: SeaStep;
    /** 主人存檔限定 */
    visitor?: {
      sparkDailyCap: number;
      sparkPerVisitorCap: number;
      leaderboardPublic: boolean;
      allowGuestSave: boolean;
    };
    /** 大地圖上會不會遇見失名者的影子（SPEC §2.11） */
    encounters: boolean;
    /** 影子多久出現一次；主人怕打斷太多，沒選過的走「偶爾」 */
    encounterRate?: EncounterRate;
    /** 換題時由希爾薇和龍選招，依存檔記住上次的選擇。 */
    autoSkills: boolean;
    /** 閱讀文字的大小 */
    text: TextSize;
    pace: Pace;
    /** 路上的話 */
    talk: TalkMode;
  };
  /** 對應 DB saves 列，寫入帶 baseRev 裁決（SPEC §2.17） */
  /** batches：最近結算過的動作批號，重送時用來避免重複給獎勵 */
  /** book：這本書自己的代號，隨機產生。只存在這臺裝置的東西靠它認書；舊存檔打開時補上（code.ts） */
  /** app：最後由哪一版遊戲寫的（edition.ts）；0.6.18 以前沒有記，是空字串 */
  sync: { rev: number; updatedAt: string; deviceId: string; batches: string[]; book: string; app: string };
}

/** 新手存檔預設值（dev-saves/newbie.json 與此對齊） */
export function defaultSave(playerName: string = UNNAMED.player, grade: Grade = 3, at: Date = new Date()): SaveData {
  const subjects = Object.fromEntries(
    SUBJECTS.map((s) => [s, { answered: 0, correct: 0, mastery: 0, reach: reachFrom(grade, { answered: 0, correct: 0 }), unitsDone: [] }]),
  ) as unknown as Record<Subject, SubjectProgress>;
  const now = at.toISOString();
  return {
    version: 3,
    player: { name: playerName, grade, coins: 50, mapPos: null },
    dragon: {
      name: UNNAMED.dragon, named: false,
      stage: 'hatchling',
      look: 'silver',
      breaths: [], essence: {}, hearts: {}, forms: [], arts: [],
      needs: { hunger: 80, energy: 80, mood: 70, bond: 10 },
      xp: 0,
      location: 'long-chao',
      locationSince: now,
      foundSince: null,
      sleeping: false,
      lastTick: now,
      lastAction: '剛醒來，眨了眨眼',
      actionCount: 0,
    },
    pet: { name: '' },
    sylvie: { knightXp: 0, battleXp: 0, level: 1, skills: [] },
    progress: {
      subjects,
      dailyStudy: [],
      lighthouses: 0, lampBase: null,
      questsDone: [],
      mapUnlocked: [],
      wrongBook: [], units: {}, review: {},
      seen: {},
      story: {}, endings: {},
      flags: [],
      restored: [],
      surveyed: [],
      walked: [], roads: {},
      explored: {}, marks: {}, talks: {},
      opened: [], plots: {}, grown: {}, helped: {}, chores: {}, mended: {},
      lifted: [], tempered: {},
      losses: {}, settled: {},
      trials: {},
      ember: false,
      tracked: null,
      breathed: {},
    },
    inventory: [{ item: 'star-berry', count: 3 }],
    equipment: bareSlots(),
    nest: [],
    visitorLog: [],
    workXpLog: [],
    daily: { date: '', careXp: 0, careBond: 0, workXp: 0, found: 0, practiced: [], haggled: null, rested: false, wild: fresh() },
    settings: { sound: true, reducedMotion: false, zhuyin: grade <= 3, time: 'standard', voice: true, subtitle: 'zh', sea: 'few', encounters: true, encounterRate: 'rare', autoSkills: true, text: 'medium', pace: 'line', talk: 'normal' },
    sync: { rev: 0, updatedAt: now, deviceId: 'dev', batches: [], book: '', app: '' },
  };
}
