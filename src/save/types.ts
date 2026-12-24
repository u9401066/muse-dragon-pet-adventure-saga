/**
 * 存檔型別（草稿版，依 SPEC.md §3 資料模型）
 *
 * 存檔真相在 host 端 DB（SQLite + Drizzle），本型別為 API 組裝回傳的
 * 全量快照；localStorage 只作離線快取與訪客 token（ARCHITECTURE.md）。
 * version 遞增必附遷移函數與 smoke test，舊存檔不得遺失。
 */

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

/** 城堡九房（幼龍漫遊範圍，龍巢為家） */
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

export type DragonStage =
  | 'egg'
  | 'hatchling'
  | 'juvenile'
  | 'young'
  | 'adult'
  | 'ancient';

export type Lineage = 'flame' | 'star' | 'guardian';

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
  unitsDone: string[];
}

/** 適用年級：2＝練習場、3–6＝國小、7＝國一（WORLD §8） */
export type Grade = 2 | 3 | 4 | 5 | 6 | 7;

export interface SaveData {
  version: 1;
  player: { name: string; grade: Grade; coins: number };
  dragon: {
    name: string;
    stage: DragonStage;
    lineage: Lineage | null;
    needs: DragonNeeds;
    xp: number;
    location: RoomSlug;
    locationSince: string; // ISO8601 +08:00
    sleeping: boolean;
    lastTick: string;
    lastAction: string; // 最近行為台詞
    actionCount: number;
  };
  /** 希爾薇成長（工作線加成，SPEC §2.6） */
  sylvie: { knightXp: number; battleXp: number; level: number; skills: string[] };
  progress: {
    subjects: Record<Subject, SubjectProgress>;
    /** 家長報告近 7 日 */
    dailyStudy: { date: string; answered: number; correct: number }[];
    lighthouses: number;
    questsDone: string[];
    mapUnlocked: string[];
    wrongBook: string[]; // 題目 id
  };
  inventory: { item: string; count: number }[];
  visitorLog: { nickname: string; action: string; at: string }[];
  workXpLog: { date: string; source: string; xp: number }[];
  settings: {
    sound: boolean;
    reducedMotion: boolean;
    zhuyin: boolean;
    /** 主人存檔限定 */
    visitor?: {
      sparkDailyCap: number;
      sparkPerVisitorCap: number;
      leaderboardPublic: boolean;
      allowGuestSave: boolean;
    };
  };
  /** 對應 DB saves 列，寫入帶 baseRev 裁決（SPEC §2.17） */
  sync: { rev: number; updatedAt: string; deviceId: string };
}

/** 新手存檔預設值（dev-saves/newbie.json 與此對齊） */
export function defaultSave(playerName = '小騎士', grade: Grade = 3): SaveData {
  const subjects = Object.fromEntries(
    SUBJECTS.map((s) => [s, { answered: 0, correct: 0, mastery: 0, unitsDone: [] }]),
  ) as unknown as Record<Subject, SubjectProgress>;
  const now = new Date().toISOString();
  return {
    version: 1,
    player: { name: playerName, grade, coins: 50 },
    dragon: {
      name: '小傢伙',
      stage: 'hatchling',
      lineage: null,
      needs: { hunger: 80, energy: 80, mood: 70, bond: 10 },
      xp: 0,
      location: 'long-chao',
      locationSince: now,
      sleeping: false,
      lastTick: now,
      lastAction: '剛醒來，眨了眨眼',
      actionCount: 0,
    },
    sylvie: { knightXp: 0, battleXp: 0, level: 1, skills: [] },
    progress: {
      subjects,
      dailyStudy: [],
      lighthouses: 0,
      questsDone: [],
      mapUnlocked: [],
      wrongBook: [],
    },
    inventory: [{ item: 'star-berry', count: 3 }],
    visitorLog: [],
    workXpLog: [],
    settings: { sound: true, reducedMotion: false, zhuyin: grade <= 3 },
    sync: { rev: 0, updatedAt: now, deviceId: 'dev' },
  };
}
