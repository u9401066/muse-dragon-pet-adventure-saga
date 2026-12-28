import { bridgeFlags } from '../content/crossings.ts';
/**
 * 遊戲進度的唯一入口：apply(存檔, 動作, 時間, 內容) → 新存檔與獲得的獎勵。
 * 動作只說「做了什麼」，獎勵一律在這裡計算；試玩版在頁面執行，
 * 正式版由 server action 以同一個函式重算，不採信前端的數字（SPEC §5）。
 */
import { choreReady, TIP } from '../engine/folk.ts';
import { RIPE, THANKS, YIELD, answeredOf, cropItem, growthOf } from '../engine/plots.ts';
import { REGALIA, regaliaState } from '../engine/regalia.ts';
import { mayEnd, mayMark } from '../engine/trigger.ts';
import type { Crop, Foe, GearSet, Haggle, Item, Shop } from '../content/schema.ts';
import type { Difficulty } from '../engine/battle.ts';
import { sylvieLevel } from '../engine/battle.ts';
import { gateOf, skillsOf, type Who } from '../engine/skilltree.ts';
import { breathOf, BREATHS, LOOKS, restedAirs, type Breath } from '../engine/breath.ts';
import { applyInteraction, clampNeeds, DECAY_PER_HOUR, decayNeeds, lifted, NEED_FLOOR, REST_FLOOR, REST_HOURS } from '../engine/dragon.ts';
import { deepEnough, doorOf, formOf, formsOf, grownFor, heartsFor, holds, LAYERS, spend, trialOf } from '../engine/hearts.ts';
import { cursed, forgeable, forgeNext, perksOf } from '../engine/gear.ts';
import { NAME_ROW } from '../engine/duel.ts';
import { ownName, tidy, UNNAMED } from '../engine/names.ts';
import { onShelf, volumeFlag } from '../engine/quest.ts';
import { AIR_XP, airOf, levelOf, lightsOf, nextStage } from '../engine/growth.ts';
import { gradeOf, reachAfter } from '../engine/reach.ts';
import { owedBy, reviewed, schedule, unitAfter } from '../engine/study.ts';
import { aids } from '../engine/roam/camp.ts';
import { settles } from '../engine/roam/settle.ts';
import { answered, fresh, inTown, lost, won } from '../engine/roam/spoils.ts';
import type { Settled } from '../engine/roam/who.ts';
import { applyAnswer, WORK_XP, workXpGain, type WorkEvent } from '../engine/mastery.ts';
import { ROOMS, type DragonStage, type Pace, type RoomSlug, type SaveData, type SeaStep, type Subject, type Subtitle, type TalkMode, type EncounterRate, type TextSize, type TimeMode } from './types.ts';

export type GameAction =
  /** choice 為題庫原始的選項索引 */
  /** drill：學科練習，只記學習紀錄與錯題，不給經驗和銅幣 */
  /** strike：從「寫錯的題」翻回去，第二次才答對。只劃掉那一條，不再記一次 */
  /** road、practice：在野外、和夥伴練習時答的，兩邊算同一個每日數字，愈多給愈少（engine/roam/spoils.ts） */
  | { type: 'answer'; id: string; choice: number; drill?: true; strike?: true; road?: true | undefined; practice?: true | undefined }
  /** 聽寫：id 為「listen:<劇本>/<節點>」 */
  | { type: 'dictate'; id: string; text: string }
  /** 動手題（docs/practice.md）：text 是把作答寫成的文字。只有學科練習會送，一律不給經驗和銅幣 */
  | { type: 'hand'; id: string; text: string; /** 在戰鬥裡作答，和平常的題目一樣有經驗 */ duel?: boolean | undefined; road?: true | undefined; practice?: true | undefined }
  /**
   * road：只長氣息，不算找回名字。沒有 at 的是故事裡分段打的那一場；有 at 的是在野外，at 是牠的家、wet 是家在水面上，
   * 每一種第一次贏的就住在那裡。practice：和復名過的或住下來的練習，不動圖鑑和落敗紀錄
   */
  | { type: 'win'; foe: string; road?: true | undefined; at?: [number, number] | undefined; wet?: true | undefined; practice?: true | undefined }
  /** 落敗；back 為這一場念回的真名比例，保留三分之一。road：在野外輸的，只記今天連輸幾場 */
  | { type: 'lose'; foe: string; back: number; road?: true | undefined }
  /** 野外連輸以後，在營火邊選的：先找小一點的練、先別讓牠們過來 */
  | { type: 'ease'; pick: 'small' | 'truce' }
  /** 在營火邊看懂了，得到餘燼；帶進下一場就用掉 */
  | { type: 'ember' } | { type: 'kindle' }
  | { type: 'survey'; place: string }
  | { type: 'story'; chapter: string; beat: number; at: string | null; /** 上次存檔之後走過的岔路 */ turns?: readonly string[] | undefined; /** 走完以後再走一次 */ again?: true | undefined }
  | { type: 'flag'; flag: string; /** 再走一次時選的，先記在這一篇；走完才算數 */ chapter?: string | undefined }
  /** 跟著哪一條支線走；null 回到主線 */
  | { type: 'track'; quest: string | null }
  | { type: 'ending'; chapter: string; ending: string }
  | { type: 'move'; zone: string; at: [number, number]; /** 大地圖的位置是照哪一份路網走的 */ net?: string | undefined; /** 在野外輸了，從營火邊回城。剛選的「先別讓牠們過來」要留著 */ rest?: true; walked?: [number, number][]; /** 這個地區走過的格子 */ explored?: [number, number][]; /** 走在長路上：走過最遠處與各條岔路的深度 */ road?: { region: string; x: number; max: number; depths: number[] } | undefined }
  /** item 省略時餵星莓 */
  | { type: 'feed'; item?: string | undefined } | { type: 'pet' } | { type: 'play' } | { type: 'train' } | { type: 'sleep' } | { type: 'wake' }
  /** 通過心石試煉的一層；第三層得到一顆心石 */
  | { type: 'layer'; breath: Breath }
  /** 吃下心石長大；hearts 為要用掉的幾顆不同心石，決定長成的樣子 */
  | { type: 'evolve'; hearts: Breath[] }
  /** 長大之後，再用心石換一種樣子收藏 */
  | { type: 'reshape'; look: string; hearts: Breath[] }
  | { type: 'buy'; shop: string; item: string } | { type: 'sell'; item: string }
  /** 今天的議價題，choice 為原始選項索引 */
  | { type: 'haggle'; choice: number }
  /** 穿上；已經穿著就脫下 */
  | { type: 'equip'; item: string }
  /** 技能樹：學一格；全部收回重點 */
  | { type: 'learn'; who: Who; skill: string }
  | { type: 'unlearn'; who: Who }
  /** 換上已解鎖的外觀 */
  | { type: 'look'; look: string }
  /** 贏了解咒戰，解開詛咒 */
  | { type: 'lift'; item: string }
  /** 在路砧加強一件裝備；with 是要用掉的材料，同一種用兩份就寫兩次 */
  | { type: 'temper'; item: string; with: string[] }
  /** 擺進龍巢；已經擺著就收起來 */
  | { type: 'place'; item: string }
  /** 用掉一個旅途用品 */
  | { type: 'use'; item: string }
  | { type: 'open'; zone: string; object: string }
  /** 在這個地方的那一小塊地撒種、收成；把收成送給一個人 */
  | { type: 'plant'; zone: string; crop: string }
  | { type: 'chore'; zone: string; id: string }
  /** 出一份錢一起蓋東西。share 是第幾份（從 0 算），連按兩下也只收一次 */
  | { type: 'mend'; zone: string; share: number }
  | { type: 'harvest'; zone: string }
  | { type: 'give'; zone: string; item: string }
  /** 在城堡某個房間找到牠 */
  | { type: 'found'; room: RoomSlug }
  /** 以下只能由伺服器排程發出，不接受前端呼叫 */
  | { type: 'roam'; room: RoomSlug; line: string }
  | { type: 'work'; source: string; events: WorkEvent[] }
  | { type: 'time'; mode: TimeMode }
  /** 讀到第幾卷。讀完一卷自動往下；決定下一站和哪些對手標「困難」，與題目深淺無關 */
  | { type: 'grade'; /** 讀到第幾卷；三年級到國一 */ grade: 3 | 4 | 5 | 6 | 7 }
  /** 把自己的名字簽在書上；first 是第一次報名字，已經有自己的名字就不改 */
  | { type: 'sign'; name: string; first?: true | undefined }
  /** 替冒險裡的龍取名字，或換一個 */
  | { type: 'callDragon'; name: string }
  | { type: 'sound'; on: boolean }
  | { type: 'voice'; on: boolean }
  | { type: 'encounters'; on: boolean; rate?: EncounterRate }
  | { type: 'autoSkills'; on: boolean }
  | { type: 'text'; size: TextSize }
  | { type: 'pace'; pace: Pace }
  /** 路上的話多久一次 */
  | { type: 'talk'; mode: TalkMode }
  /** 路上聽見的一段話說完了；version 是當時的說法。沒有獎勵 */
  | { type: 'overheard'; id: string; version: string }
  /** 長文的書籤；mark 為 null 是讀完了，拿掉 */
  | { type: 'bookmark'; key: string; mark: { q: number; y: number } | null }
  | { type: 'subtitle'; mode: Subtitle }
  | { type: 'sea'; step: SeaStep }
  | { type: 'tick' };

/** 大地圖有多大 */
const REALM = [1200, 1680] as const;
/** 存檔裡住下來的，換成 engine/roam 用的樣子 */
export const settledIn = (settled: SaveData['progress']['settled']): Settled[] => Object.entries(settled).map(([id, { at, wet }]) => ({ id, at, ...(wet && { wet }) }));

export const SERVER_ONLY: readonly GameAction['type'][] = ['roam', 'work'];

/** 結算需要查的內容；查不到就不給獎勵 */
export interface Content {
  question(id: string): { subject: Subject; difficulty: Difficulty; answer: number; /** 所屬單元 */ unit?: string | undefined; /** 補對以後，隔幾天會再遇到 */ again?: boolean | undefined; /** 聽寫題的答案 */ word?: string | undefined; /** 動手題判定對錯 */ judge?: ((text: string) => boolean) | undefined } | undefined;
  foe(id: string): (Pick<Foe, 'level' | 'kind'> & Partial<Pick<Foe, 'inscription'>>) | undefined;
  /** 住在野外的種類；born 是只在野外遇見、故事裡沒有的。還沒下載名單時沒有這一項 */
  wild?(foe: string): { born: boolean } | undefined;
  /** 結局的獎勵；不存在的結局回傳 undefined */
  ending(chapter: string, ending: string): (Loot & { quest?: boolean }) | undefined;
  /** 這一篇的選擇會立下的旗標；別篇也會立的不算 */
  marks?(chapter: string): readonly string[];
  item(id: string): Item | undefined;
  /** 走完這些故事應該要有的非賣裝備。後來才加上的，舊存檔下次打開時補給 */
  owed?(done: readonly string[]): string[];
  sets?: readonly GearSet[];
  shop(id: string): Shop | undefined;
  chest(zone: string, object: string): Loot | undefined;
  /** 這個地方的地能種什麼 */
  plot?(zone: string): readonly Pick<Crop, 'id' | 'steps'>[] | undefined;
  /** 這個地方有沒有這件可以幫的忙 */
  chore?(zone: string, id: string): boolean;
  /** 這個地方一起蓋的東西，每一份要幾枚銅幣 */
  mend?(zone: string): readonly number[] | undefined;
  /** 某一天的議價題 */
  haggle(date: string, grade: number): Haggle;
  /** 對手復名後留下的材料 */
  leaves?(foe: string): string | undefined;
  /** 有沒有這一段路上的話、這一種說法 */
  talk?(id: string, version: string): boolean;
}
export interface Loot { coins: number; items: string[] }

export interface Gains { /** 得到的心石 */ heart?: Breath | undefined; /** 練到的氣息；level 是剛升到的等級 */ air?: { breath: Breath; xp: number; level: number | null } | undefined; xp: number; berries: number; coins: number; items: string[]; level: number | null; stage: DragonStage | null; /** 今天在野外和練習答對很多題了，這一題起給得比較少；一天只有一次，希爾薇說一句 */ tired?: true | undefined }
export type Refusal = 'no-berry' | 'full' | 'sleeping' | 'tired' | 'not-tired' | 'not-here' | 'not-ready' | 'poor' | 'owned' | 'full-nest' | 'cursed' | 'marked' | 'unknown';
export interface Result { save: SaveData; gains: Gains; refused: Refusal | null }

export const BERRY = 'star-berry';
export const CARE = { bondPerDay: 5, fullAt: 95, tiredAt: 15, sleepPerHour: 20, wakeAt: 80 } as const;
export const REWARD = { answer: { 1: 5, 2: 10, 3: 20 }, winPerLevel: 10, winBerries: 2, practiceBerries: 1, layerXp: 10, restedBerries: 1, answerCoins: 1, winCoinsPerLevel: 5, practiceCoins: 5, surveyCoins: 5, haggleXp: 10, surveyXp: 10, surveyBerries: 1, endingXp: 150, endingBerries: 5, questXp: 60, questBerries: 2, liftXp: 60, liftCoins: 20 } as const;

export const taipeiDate = (now: Date): string => new Date(now.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
export const countOf = (save: SaveData, item: string): number => save.inventory.find((i) => i.item === item)?.count ?? 0;
export const berries = (save: SaveData): number => countOf(save, BERRY);
/** 聽寫只看字母，不計大小寫與前後空白 */
/** 店裡的貨；不給地區時列出全部當地貨 */
export const stockOf = (shop: Shop, zone?: string): string[] => [...(zone ? shop.local?.[zone] ?? [] : Object.values(shop.local ?? {}).flat()), ...shop.stock];
export const spelled = (s: string): string => s.trim().toLowerCase().replaceAll('’', "'");
export const NEST_MAX = 3;
/** 議價成功當天九折，無條件進位 */
export const priceFor = (save: SaveData, shop: Shop, item: Item, now: Date): number =>
  Math.ceil((item.price ?? 0) * (shop.haggle && save.daily.date === taipeiDate(now) && save.daily.haggled === 'won' ? 0.9 : 1));
/** 賣價為定價的一半；非賣品不能賣 */
export const resale = (item: Item): number => Math.floor((item.price ?? 0) / 2);

/** 依離開的時間結算需求；不足 15 分鐘先不算，免得四捨五入誤差累積。時鐘倒退時只重設起點 */
export function settle(save: SaveData, now: Date, away = now.getTime() - Date.parse(save.dragon.lastTick) >= REST_HOURS * 3600_000): SaveData {
  const hours = (now.getTime() - Date.parse(save.dragon.lastTick)) / 3600_000, floor = away ? REST_FLOOR : NEED_FLOOR;
  if (hours >= 0 && hours < 0.25) return save;
  let { needs, sleeping } = save.dragon;
  if (hours > 0) {
    const { energy } = needs, nap = sleeping ? Math.min(hours, Math.max(0, CARE.wakeAt - energy) / CARE.sleepPerHour) : 0;
    needs = decayNeeds(needs, hours, floor);
    if (sleeping) {
      // 睡著時回復精力，睡飽自動醒來，之後才開始消耗
      needs = lifted(clampNeeds({ ...needs, energy: energy + nap * CARE.sleepPerHour - (hours - nap) * DECAY_PER_HOUR.energy }, NEED_FLOOR), floor);
      sleeping = nap === hours;
    }
  }
  return { ...save, dragon: { ...save.dragon, needs, sleeping, lastTick: now.toISOString() } };
}

/** 打開一本存檔時：0.6.17 以前寫的（沒記版本）可能餓到底了，先照顧好，只有這一次。讀檔本身不改動任何一項 */
export const tended = (save: SaveData): SaveData => (save.sync.app ? save : { ...save, dragon: { ...save.dragon, needs: lifted(save.dragon.needs) } });

/** 錯題本裡，臨時出的題（每題都不一樣）最多留這麼多，滿了先放掉最舊的；題庫的題不限 */
export const MADE_WRONG = 500;
export function noted(book: readonly string[], id: string): string[] {
  const next = [...book, id], over = next.filter((x) => x.includes('-gen-')).length - MADE_WRONG;
  let drop = Math.max(0, over);
  return drop ? next.filter((x) => !(x.includes('-gen-') && drop-- > 0)) : next;
}

export function apply(before: SaveData, action: GameAction, now: Date, content: Content): Result {
  const save = structuredClone(settle(before, now));
  const { dragon, progress } = save, today = taipeiDate(now);
  const gains: Gains = { xp: 0, berries: 0, coins: 0, items: [], level: null, stage: null };
  const refuse = (refused: Refusal): Result => ({ save: before, gains, refused });
  if (save.daily.date !== today) save.daily = { date: today, careXp: 0, careBond: 0, workXp: 0, found: 0, practiced: [], haggled: null, rested: false, wild: fresh() };
  const add = (list: string[], v: string): boolean => (list.includes(v) ? false : (list.push(v), true));

  /** 替哪一種失名者喚名，就練到哪一種氣息 */
  const breathe = (b: Breath, xp: number): void => {
    const was = airOf(dragon.essence, b);
    dragon.essence = { ...dragon.essence, [b]: (dragon.essence[b] ?? 0) + xp };
    const now = airOf(dragon.essence, b);
    gains.air = { breath: b, xp, level: now > was ? now : null };
  };
  const give = (item: string, n: number): void => {
    const row = save.inventory.find((i) => i.item === item);
    if (row) row.count += n; else save.inventory.push({ item, count: n });
    save.inventory = save.inventory.filter((i) => i.count > 0 || i.item === BERRY);
  };
  const loot = (l: Loot): void => { gains.coins += l.coins; for (const id of l.items) { give(id, 1); gains.items.push(id); } };
  /** 照顧只調整龍巢狀態，保留舊存檔的 daily.careXp 欄位，不折算為冒險經驗。 */
  const care = (kind: 'pet' | 'play' | 'train' | 'feed', food?: Extract<Item, { kind: 'food' }>['effect']): void => {
    const { bond } = dragon.needs, next = applyInteraction(dragon.needs, kind, food);
    const up = Math.max(0, Math.min(next.bond - bond, CARE.bondPerDay - save.daily.careBond));
    dragon.needs = { ...next, bond: bond + up };
    save.daily.careBond += Math.ceil(up);
    dragon.actionCount++;
  };

  switch (action.type) {
    case 'answer': case 'dictate': case 'hand': {
      const q = content.question(action.id);
      // 每一種題只收自己那一種作答，動手題不會被當成選擇題算
      if (!q || action.type !== (q.judge ? 'hand' : q.word !== undefined ? 'dictate' : 'answer')) return refuse('unknown');
      dragon.sleeping = false; // 要出門就會醒來
      const right = action.type === 'hand' ? q.judge!(action.text) : action.type === 'dictate' ? spelled(action.text) === spelled(q.word!) : action.choice === q.answer, times = progress.seen[action.id] ?? 0, missed = progress.wrongBook.indexOf(action.id);
      if (action.type === 'answer' && action.strike) { if (right && missed >= 0) progress.wrongBook.splice(missed, 1); break; }
      const mine = progress.subjects[q.subject], depth = gradeOf(action.id);
      // 沒看過的題才拿來估程度；重做同一題不算
      const reach = depth && !times && missed < 0 ? reachAfter(mine.reach, mine.answered, right, depth, q.difficulty, action.type === 'answer' ? 0.25 : 0) : mine.reach;
      progress.subjects[q.subject] = { ...applyAnswer(mine, right, q.difficulty, { wrongBookRetry: missed >= 0 }), reach };
      if (q.unit) progress.units = { ...progress.units, [q.unit]: unitAfter(progress.units[q.unit], right) };
      const owed = q.again && missed < 0 ? owedBy(progress.review, action.id, (id) => content.question(id)) : undefined;
      if (owed) progress.review = reviewed(progress.review, owed, right, today);
      let day = progress.dailyStudy.find((d) => d.date === today);
      if (!day) { day = { date: today, answered: 0, correct: 0 }; progress.dailyStudy = [...progress.dailyStudy, day].slice(-7); }
      day.answered++;
      if (right) {
        day.correct++;
        // 同一題第二次答對減半，第三次起四分之一
        gains.xp = Math.max(1, Math.floor(REWARD.answer[q.difficulty] / [1, 2, 4][Math.min(times, 2)]!));
        // 現出的數學題每次都不同，記下來只會讓存檔一直變大
        if (!action.id.includes('-gen-')) progress.seen[action.id] = times + 1;
        if (times === 0) { if (action.type === 'dictate') gains.berries = 1; else gains.coins = REWARD.answerCoins; }
        if (action.type === 'hand' && !action.duel || action.type === 'answer' && action.drill) { gains.xp = 0; gains.coins = 0; }
        // 每日數字只管獎勵；程度、複習和寫錯的題照舊
        if (action.type !== 'dictate' && (action.road || action.practice) && gains.xp > 0) {
          const paid = answered(save.daily.wild, gains.xp);
          save.daily.wild = paid.wild; gains.xp = paid.xp; gains.coins = Math.min(gains.coins, paid.coins);
          if (paid.tired) gains.tired = true;
        }
        if (missed >= 0) { progress.wrongBook.splice(missed, 1); if (q.again) progress.review = schedule(progress.review, action.id, today); }
      } else if (missed < 0) progress.wrongBook = noted(progress.wrongBook, action.id);
      break;
    }
    case 'win': {
      const foe = content.foe(action.foe);
      if (!foe || (action.road && action.practice)) return refuse('unknown');
      const breath = breathOf(foe.kind), big = foe.inscription?.length === NAME_ROW * 2 ? 2 : 1;
      if (action.road && !action.at) { breathe(breath, AIR_XP.road); break; }
      if (action.road && action.at) {
        const kind = content.wild ? content.wild(action.foe) : { born: false }, [x, y] = action.at;
        if (!kind || !(x >= 0 && x <= REALM[0] && y >= 0 && y <= REALM[1])) return refuse('unknown');
        const next = won(save.daily.wild, 'road'), home = settles(settledIn(progress.settled), action.foe, { home: action.at, wet: !!action.wet });
        save.daily.wild = next.wild;
        if (home) progress.settled[action.foe] = { at: [home.at[0], home.at[1]], on: today, wet: !!home.wet };
        // 只在野外遇見的那幾種，第一次照正式的復名；別種的第一次留給故事
        if (!kind.born || progress.restored.includes(action.foe)) { breathe(breath, next.air); break; }
      }
      if (action.practice && !progress.restored.includes(action.foe) && !progress.settled[action.foe]) return refuse('unknown');
      if (!action.practice) delete progress.losses[action.foe];
      // 和龍巢的推薦同一條規則。剛叫回名字的也算夥伴，但第一次喚名的時候還沒有夥伴，不算
      const friends = progress.restored.flatMap((id) => { const f = content.foe(id); return f ? [{ id, kind: f.kind }] : []; });
      const { level } = foe, rested = restedAirs(save, friends.length ? [...friends, { id: action.foe, kind: foe.kind }] : [], today).includes(breath);
      if (!action.practice && add(progress.restored, action.foe)) {
        breathe(breath, AIR_XP.first * big);
        gains.xp = REWARD.winPerLevel * level;
        gains.berries = REWARD.winBerries;
        gains.coins = REWARD.winCoinsPerLevel * level;
        save.sylvie.battleXp += gains.xp;
        save.sylvie.level = sylvieLevel(save.sylvie.knightXp, save.sylvie.battleXp);
      } else if (add(save.daily.practiced, action.foe)) { gains.berries = REWARD.practiceBerries; gains.coins = REWARD.practiceCoins; breathe(breath, AIR_XP.practice * big); }
      else if (action.practice) { const next = won(save.daily.wild, 'practice'); save.daily.wild = next.wild; breathe(breath, next.air); }
      else breathe(breath, AIR_XP.again);
      // 第一次復名，以及每天第一次練習，都會留下一份材料
      if (gains.coins > 0) { const left = content.leaves?.(action.foe); if (left) loot({ coins: 0, items: [left] }); }
      // 請久沒用的氣息回來，不用扣分催孩子練弱科
      if (rested) { gains.berries += REWARD.restedBerries; save.daily.rested = true; }
      progress.breathed[breath] = today;
      break;
    }
    case 'lose': {
      const [, rite, id] = /^(?:(curse|heart):)?(.*)$/.exec(action.foe)!;
      if (!bridgeFlags.has(action.foe) && !(action.foe === `curse:${REGALIA}` ? regaliaState(progress) === 'ready' : rite === 'heart' ? BREATHS.includes(id as Breath) : rite ? content.item(id!) : content.foe(id!))) return refuse('unknown');
      // 野外輸的不混進故事裡同一種對手的紀錄
      if (action.road) { save.daily.wild = lost(save.daily.wild); break; }
      const old = progress.losses[action.foe];
      progress.losses[action.foe] = { times: (old?.times ?? 0) + 1, kept: Math.max(old?.kept ?? 0, Math.min(1, Math.max(0, action.back)) / 3) };
      break;
    }
    case 'ease': {
      const { wild } = save.daily;
      if (!aids(wild.lost, false).includes(action.pick)) return refuse('not-ready');
      save.daily.wild = { ...wild, ...(action.pick === 'small' ? { easy: true } : { calm: true }) };
      break;
    }
    case 'ember': progress.ember = true; break;
    case 'kindle': progress.ember = false; break;
    case 'survey':
      if (add(progress.surveyed, action.place)) { gains.xp = REWARD.surveyXp; gains.berries = REWARD.surveyBerries; gains.coins = REWARD.surveyCoins; }
      break;
    case 'story': {
      const old = progress.story[action.chapter], { beat, at, turns = [] } = action;
      if (!action.again && !mayMark(old, beat)) return refuse('unknown');
      if (!action.again) progress.story[action.chapter] = { ...old, beat, at, ending: old?.ending ?? null, turns: [...(old?.turns ?? []), ...turns] };
      // 再走一次：另外記，走完以前不動原來的結果
      else if (old?.ending) old.again = { beat, at, turns: [...(old.again?.turns ?? []), ...turns], flags: old.again?.flags ?? [] };
      else return refuse('unknown');
      break;
    }
    case 'flag': {
      if (!action.chapter && bridgeFlags.has(action.flag)) delete progress.losses[action.flag];
      const run = action.chapter && progress.story[action.chapter]?.again;
      if (action.chapter && !run) return refuse('unknown');
      add(run ? run.flags : progress.flags, action.flag);
      break;
    }
    case 'track': progress.tracked = action.quest; break;
    case 'ending': {
      const reward = content.ending(action.chapter, action.ending);
      if (!reward || !mayEnd(progress.story[action.chapter])) return refuse('unknown');
      const { again, ...last } = progress.story[action.chapter] ?? {}, { beat = 0, turns = [], ending = null } = { ...last, ...again };
      // 換結局以前，先留住原來的
      for (const e of [ending, action.ending]) if (e) add(progress.endings[action.chapter] ??= [], e);
      // 上一次的選擇立下的旗標換成這一次的，兩種結果不會同時亮著
      if (again) { const mine = content.marks?.(action.chapter) ?? []; progress.flags = [...new Set([...progress.flags.filter((f) => !mine.includes(f)), ...again.flags])]; }
      // 第一次走完就移到最後面：story 的順序等於完成的先後，鎮民才會說起最近這件事（quest.ts「changedTalk」）
      if (ending === null) delete progress.story[action.chapter];
      progress.story[action.chapter] = { beat: beat + 1, at: null, ending: action.ending, turns };
      progress.lighthouses = lightsOf(save);
      if (add(progress.questsDone, action.chapter)) { gains.xp = reward.quest ? REWARD.questXp : REWARD.endingXp; gains.berries = reward.quest ? REWARD.questBerries : REWARD.endingBerries; loot(reward);
        // 一起走完的路，希爾薇也會成長；工作線（knightXp）是另外加的
        save.sylvie.battleXp += gains.xp;
        save.sylvie.level = sylvieLevel(save.sylvie.knightXp, save.sylvie.battleXp);
      }
      break;
    }
    case 'move':
      // 自己從大地圖走進城鎮才算到了下一座；在城裡走動、輸了從營火邊回城都不算，剛選好的還在
      if (!action.rest && save.player.mapPos?.zone === 'kingdom' && action.zone !== 'kingdom') save.daily.wild = inTown(save.daily.wild);
      save.player.mapPos = { zone: action.zone, at: action.at, ...(action.net && { net: action.net }) };
      if (action.walked) progress.walked = action.walked;
      if (action.explored) progress.explored[action.zone] = action.explored;
      if (action.road) {
        // 走過的地方只會增加，不會因為回頭而重新起霧
        const { region, x, max, depths } = action.road, old = progress.roads[region];
        progress.roads[region] = { x, off: 0, max: Math.max(old?.max ?? 0, max), depths: depths.map((d, i) => Math.max(old?.depths[i] ?? 0, d)) };
      }
      break;
    case 'feed': {
      if (dragon.sleeping) return refuse('sleeping');
      const id = action.item ?? BERRY, food = content.item(id);
      if (food?.kind !== 'food') return refuse('unknown');
      if (countOf(save, id) < 1) return refuse('no-berry');
      if (dragon.needs.hunger >= CARE.fullAt) return refuse('full');
      give(id, -1);
      care('feed', food.effect);
      break;
    }
    case 'buy': {
      const shop = content.shop(action.shop), item = content.item(action.item);
      if (!shop || !stockOf(shop).includes(action.item) || !item?.price || !onShelf(item, progress)) return refuse('unknown');
      if (item.kind === 'gear' && countOf(save, item.id) > 0) return refuse('owned');
      const cost = priceFor(save, shop, item, now);
      if (save.player.coins < cost) return refuse('poor');
      gains.coins = -cost;
      give(item.id, 1);
      break;
    }
    case 'sell': {
      const item = content.item(action.item);
      if (!item?.price || countOf(save, item.id) < 1) return refuse('unknown');
      if (cursed(item, progress.lifted)) return refuse('cursed');
      if (progress.tempered[item.id]) return refuse('marked');
      if (Object.values(save.equipment).includes(item.id) || (save.nest.includes(item.id) && countOf(save, item.id) < 2)) return refuse('owned');
      give(item.id, -1);
      gains.coins = resale(item);
      break;
    }
    case 'haggle': {
      if (save.daily.haggled) return refuse('unknown');
      const right = content.haggle(today, save.player.grade).answer === action.choice;
      save.daily.haggled = right ? 'won' : 'lost';
      progress.subjects.english = applyAnswer(progress.subjects.english, right, 1);
      if (right) gains.xp = REWARD.haggleXp;
      break;
    }
    case 'equip': {
      const item = content.item(action.item);
      if (item?.kind !== 'gear' || countOf(save, item.id) < 1) return refuse('unknown');
      // 詛咒沒解開就脫不下來，也不能換上別件
      if (cursed(content.item(save.equipment[item.slot] ?? ''), progress.lifted)) return refuse('cursed');
      save.equipment[item.slot] = save.equipment[item.slot] === item.id ? null : item.id;
      break;
    }
    case 'learn': {
      const gate = gateOf(save, action.who, action.skill);
      if (gate !== 'ready') return refuse(gate === null ? 'unknown' : 'not-ready');
      // 順便把舊存檔裡已經不算數的清掉
      const now = [...skillsOf(save, action.who).map((s) => s.id), action.skill];
      if (action.who === 'sylvie') save.sylvie.skills = now; else save.dragon.arts = now;
      break;
    }
    case 'unlearn':
      if (action.who === 'sylvie') save.sylvie.skills = []; else save.dragon.arts = [];
      break;
    case 'look':
      if (!formsOf(save).some((l) => l.id === action.look)) return refuse('unknown');
      dragon.look = action.look;
      break;
    case 'lift':
      if (action.item === REGALIA ? regaliaState(progress) !== 'ready' : countOf(save, action.item) < 1 || !cursed(content.item(action.item), progress.lifted)) return refuse('unknown');
      progress.lifted.push(action.item);
      delete progress.losses[`curse:${action.item}`];
      gains.xp = REWARD.liftXp; gains.coins = REWARD.liftCoins;
      break;
    case 'temper': {
      const item = content.item(action.item), times = progress.tempered[action.item] ?? 0, need = forgeable(item) ? forgeNext(item, times) : undefined;
      if (!need || !forgeable(item) || countOf(save, item.id) < 1 || action.with.length !== need.materials) return refuse('unknown');
      if (cursed(item, progress.lifted)) return refuse('cursed');
      if (action.with.some((id) => content.item(id)?.kind !== 'material' || countOf(save, id) < action.with.filter((x) => x === id).length)) return refuse('unknown');
      if (save.player.coins < need.coins) return refuse('poor');
      for (const id of action.with) give(id, -1);
      gains.coins = -need.coins;
      progress.tempered[item.id] = times + 1;
      break;
    }
    case 'place': {
      const item = content.item(action.item), i = save.nest.indexOf(action.item);
      if (i >= 0) { save.nest.splice(i, 1); break; }
      if (item?.kind !== 'decor' || countOf(save, item.id) < 1) return refuse('unknown');
      if (save.nest.length >= NEST_MAX) return refuse('full-nest');
      save.nest.push(item.id);
      break;
    }
    case 'use':
      if (content.item(action.item)?.kind !== 'tool' || countOf(save, action.item) < 1) return refuse('unknown');
      give(action.item, -1);
      break;
    case 'open': {
      const inside = content.chest(action.zone, action.object);
      if (!inside || !add(progress.opened, `${action.zone}/${action.object}`)) return refuse('unknown');
      loot(inside);
      break;
    }
    case 'plant': {
      const kinds = content.plot?.(action.zone), had = progress.plots[action.zone]?.crop;
      // 種著已經沒有的作物，地就算空著，可以重種
      if (kinds?.some((c) => c.id === had) || !kinds?.some((c) => c.id === action.crop)) return refuse('unknown');
      progress.plots[action.zone] = { crop: action.crop, from: answeredOf(progress) };
      break;
    }
    case 'harvest': {
      const mine = progress.plots[action.zone], crop = content.plot?.(action.zone)?.find((c) => c.id === mine?.crop);
      if (!mine || !crop) return refuse('unknown');
      if (growthOf(crop, mine.from, answeredOf(progress)) < RIPE) return refuse('not-ready');
      delete progress.plots[action.zone];
      progress.grown[crop.id] = (progress.grown[crop.id] ?? 0) + 1;
      loot({ coins: 0, items: Array.from({ length: YIELD }, () => cropItem(crop.id)) });
      break;
    }
    case 'give':
      if (!action.item.startsWith(cropItem('')) || !content.plot?.(action.zone) || countOf(save, action.item) < 1) return refuse('unknown');
      give(action.item, -1);
      progress.helped[action.zone] = (progress.helped[action.zone] ?? 0) + 1;
      gains.coins += THANKS;
      break;
    case 'chore': {
      const done = progress.chores[action.id], answered = answeredOf(progress);
      if (!content.chore?.(action.zone, action.id)) return refuse('unknown');
      if (!choreReady(done, answered)) return refuse('not-ready');
      progress.chores[action.id] = { times: (done?.times ?? 0) + 1, from: answered };
      progress.helped[action.zone] = (progress.helped[action.zone] ?? 0) + 1;
      gains.coins += TIP;
      break;
    }
    case 'mend': {
      const paid = progress.mended[action.zone] ?? 0, cost = content.mend?.(action.zone)?.[paid];
      if (cost === undefined || action.share !== paid) return refuse('unknown');
      if (save.player.coins < cost) return refuse('poor');
      gains.coins = -cost;
      progress.mended[action.zone] = paid + 1;
      progress.helped[action.zone] = (progress.helped[action.zone] ?? 0) + 1;
      break;
    }
    case 'pet': care('pet'); break; // 睡著也可以輕輕摸
    case 'play': case 'train':
      if (dragon.sleeping) return refuse('sleeping');
      if (dragon.needs.energy < CARE.tiredAt) return refuse('tired');
      care(action.type);
      break;
    case 'sleep':
      if (dragon.needs.energy >= CARE.wakeAt) return refuse('not-tired');
      dragon.sleeping = true;
      break;
    case 'wake': dragon.sleeping = false; break;
    case 'found': {
      if (action.room !== dragon.location || dragon.foundSince === dragon.locationSince) return refuse('not-here');
      dragon.foundSince = dragon.locationSince;
      save.daily.found++;
      dragon.needs.bond = Math.min(100, dragon.needs.bond + 1);
      break;
    }
    case 'roam':
      if (!ROOMS.includes(action.room)) return refuse('unknown');
      if (action.room !== dragon.location) { dragon.location = action.room; dragon.locationSince = now.toISOString(); }
      dragon.lastAction = action.line;
      break;
    case 'work': {
      // 工作只讓希爾薇變強，不給小龍經驗（SPEC §2.6）
      if (action.events.some((e) => !(e in WORK_XP))) return refuse('unknown');
      const { gained } = workXpGain(action.events, save.daily.workXp);
      save.daily.workXp += gained;
      save.sylvie.knightXp += gained;
      save.sylvie.level = sylvieLevel(save.sylvie.knightXp, save.sylvie.battleXp);
      if (gained) save.workXpLog = [...save.workXpLog, { date: today, source: action.source, xp: gained }].slice(-60);
      break;
    }
    case 'evolve': {
      const next = nextStage(save);
      if (!next?.ready || action.hearts.length !== heartsFor(next.stage) || !holds(dragon.hearts, action.hearts)) return refuse('not-ready');
      const look = formOf(action.hearts);
      if (!look || !grownFor(look, next.stage) || !deepEnough(save, next.stage, action.hearts)) return refuse('not-ready');
      dragon.hearts = spend(dragon.hearts, action.hearts);
      dragon.stage = gains.stage = next.stage;
      add(dragon.forms, look.id); dragon.look = look.id;
      break;
    }
    case 'reshape': {
      const look = LOOKS.find((l) => l.id === action.look);
      if (!look || formOf(action.hearts) !== look || !grownFor(look, dragon.stage) || dragon.forms.includes(look.id)) return refuse('unknown');
      if (!holds(dragon.hearts, action.hearts) || !deepEnough(save, look.from, action.hearts)) return refuse('not-ready');
      dragon.hearts = spend(dragon.hearts, action.hearts);
      dragon.forms.push(look.id); dragon.look = look.id;
      break;
    }
    case 'layer': {
      const b = action.breath, trial = trialOf(save, b);
      if (doorOf(save, b, today) !== 'open') return refuse('not-ready');
      delete progress.losses[`heart:${b}`];
      gains.xp = REWARD.layerXp * (trial.layer + 1);
      breathe(b, AIR_XP.layer);
      progress.breathed[b] = today;
      if (trial.layer + 1 < LAYERS) { progress.trials[b] = { ...trial, layer: trial.layer + 1 }; break; }
      progress.trials[b] = { layer: 0, won: trial.won + 1, last: today };
      dragon.hearts = { ...dragon.hearts, [b]: (dragon.hearts[b] ?? 0) + 1 };
      gains.heart = b;
      break;
    }
    case 'time': save.settings.time = action.mode; break;
    case 'grade': save.player.grade = action.grade; add(progress.flags, volumeFlag(action.grade)); progress.lighthouses = lightsOf(save); break;
    case 'sign': { const name = tidy(action.name); if (name && !(action.first && ownName(save.player.name, UNNAMED.player))) save.player.name = name; break; }
    case 'callDragon': { const name = tidy(action.name); if (name) { save.dragon.name = name; save.dragon.named = true; } break; }
    case 'voice': save.settings.voice = action.on; break;
    case 'autoSkills': save.settings.autoSkills = action.on; break;
    case 'encounters':
      save.settings.encounters = action.on;
      if (action.rate) save.settings.encounterRate = action.rate;
      break;
    case 'text': save.settings.text = action.size; break;
    case 'pace': save.settings.pace = action.pace; break;
    case 'talk': save.settings.talk = action.mode; break;
    case 'overheard':
      if (!content.talk?.(action.id, action.version)) return refuse('unknown');
      progress.talks[action.id] ??= action.version; // 第一次聽見的說法留著
      break;
    case 'bookmark': if (action.mark) progress.marks[action.key] = action.mark; else delete progress.marks[action.key]; break;
    case 'subtitle': save.settings.subtitle = action.mode; break;
    case 'sea': save.settings.sea = action.step; break;
    case 'sound': save.settings.sound = action.on; break;
    case 'tick':
      loot({ coins: 0, items: (content.owed?.(Object.keys(progress.story).filter((id) => progress.story[id]!.ending)) ?? []).filter((id) => countOf(save, id) === 0) });
      break;
  }

  const level = levelOf(dragon.xp);
  dragon.xp += gains.xp;
  if (levelOf(dragon.xp) > level) gains.level = levelOf(dragon.xp);
  save.player.coins += gains.coins;
  // 同一次獎勵可能同時有固定星莓與物品欄裡的星莓，只加一次。買賣不經過獎勵欄。
  if (gains.berries > 0 || gains.items.includes(BERRY)) {
    gains.berries += perksOf(save.equipment, content.item, progress.lifted, content.sets, save.sylvie).berry;
    if (gains.berries) give(BERRY, gains.berries);
  }
  return { save, gains, refused: null };
}
