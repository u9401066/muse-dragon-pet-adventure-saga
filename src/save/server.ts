/**
 * 伺服器端結算：給 Muse space 的 server action 使用（docs/muse-tasks.md）。
 * 全是純函式，不碰資料庫；讀出一列 → 呼叫 → 寫回同一列，三步要在同一個交易裡。
 */
import { BREATHS } from '../engine/breath.ts';
import { z } from 'zod';
import type { WorkEvent } from '../engine/mastery.ts';
import { reflex } from '../engine/dragon.ts';
import { NAME_MAX, UNNAMED } from '../engine/names.ts';
import { apply, SERVER_ONLY, settle, type Content, type GameAction, type Refusal } from './actions.ts';
import { EDITION } from './edition.ts';
import { parseSave } from './schema.ts';
import { defaultSave, ENCOUNTER_RATES, PACES, ROOMS, SEA_STEPS, TALK_MODES, TEXT_SIZES, type RoomSlug, type SaveData } from './types.ts';

const text = z.string().min(1).max(80), point = z.tuple([z.number().finite(), z.number().finite()]);
const bare = <T extends string>(type: T) => z.object({ type: z.literal(type) });
/** 前端可以送的動作；roam、work 不在這裡，送來會整批退回 */
const breath = z.enum(BREATHS), yes = z.literal(true).optional();
const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('answer'), id: text, choice: z.number().int().min(0).max(9), drill: z.literal(true).optional(), strike: z.literal(true).optional(), road: yes, practice: yes }),
  z.object({ type: z.literal('dictate'), id: text, text: z.string().max(80) }),
  z.object({ type: z.literal('hand'), id: text, text: z.string().max(400), duel: z.boolean().optional(), road: yes, practice: yes }),
  z.object({ type: z.literal('autoSkills'), on: z.boolean() }),
  z.object({ type: z.literal('voice'), on: z.boolean() }), z.object({ type: z.literal('encounters'), on: z.boolean(), rate: z.enum(ENCOUNTER_RATES).optional() }), z.object({ type: z.literal('text'), size: z.enum(TEXT_SIZES) }), z.object({ type: z.literal('pace'), pace: z.enum(PACES) }),
  z.object({ type: z.literal('talk'), mode: z.enum(TALK_MODES) }), z.object({ type: z.literal('sea'), step: z.enum(SEA_STEPS) }), z.object({ type: z.literal('overheard'), id: text, version: z.string().max(20) }),
  z.object({ type: z.literal('bookmark'), key: text, mark: z.object({ q: z.number().int().min(0).max(30), y: z.number().int().min(0).max(999) }).nullable() }), z.object({ type: z.literal('subtitle'), mode: z.enum(['zh', 'both', 'en', 'listen']) }),
  z.object({ type: z.literal('win'), foe: text, road: yes, at: point.optional(), wet: yes, practice: yes }), z.object({ type: z.literal('look'), look: text }),
  z.object({ type: z.literal('lose'), foe: text, back: z.number().finite().min(0).max(1), road: yes }), z.object({ type: z.literal('ease'), pick: z.enum(['small', 'truce']) }), bare('ember'), bare('kindle'),
  z.object({ type: z.literal('survey'), place: text }),
  z.object({ type: z.literal('story'), chapter: text, beat: z.number().int().min(0).max(99), at: text.nullable(), turns: z.array(text).max(20).optional(), again: z.literal(true).optional() }),
  z.object({ type: z.literal('flag'), flag: text, chapter: text.optional() }),
  z.object({ type: z.literal('track'), quest: text.nullable() }),
  z.object({ type: z.literal('ending'), chapter: text, ending: text }),
  z.object({ type: z.literal('move'), zone: text, at: point, net: text.optional(), rest: yes, walked: z.array(point).max(4000).optional(), explored: z.array(point).max(900).optional(), road: z.object({ region: text, x: z.number().finite(), max: z.number().finite().min(0), depths: z.array(z.number().finite().min(0)).length(10) }).optional() }),
  z.object({ type: z.literal('found'), room: z.enum(ROOMS as [RoomSlug, ...RoomSlug[]]) }),
  z.object({ type: z.literal('plant'), zone: text, crop: text }), z.object({ type: z.literal('chore'), zone: text, id: text }), z.object({ type: z.literal('mend'), zone: text, share: z.number().int().min(0).max(9) }), z.object({ type: z.literal('harvest'), zone: text }), z.object({ type: z.literal('give'), zone: text, item: text }),
  z.object({ type: z.literal('grade'), grade: z.union([z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7)]) }),
  z.object({ type: z.literal('time'), mode: z.enum(['standard', 'relaxed', 'off']) }),
  z.object({ type: z.literal('sign'), name: z.string().min(1).max(NAME_MAX), first: z.literal(true).optional() }),
  z.object({ type: z.literal('callDragon'), name: z.string().min(1).max(NAME_MAX) }),
  z.object({ type: z.literal('sound'), on: z.boolean() }),
  z.object({ type: z.literal('feed'), item: text.optional() }),
  z.object({ type: z.literal('buy'), shop: text, item: text }), z.object({ type: z.literal('sell'), item: text }), z.object({ type: z.literal('haggle'), choice: z.number().int().min(0).max(9) }),
  z.object({ type: z.literal('equip'), item: text }), z.object({ type: z.literal('lift'), item: text }), z.object({ type: z.literal('temper'), item: text, with: z.array(text).max(4) }), z.object({ type: z.literal('place'), item: text }), z.object({ type: z.literal('use'), item: text }), z.object({ type: z.literal('open'), zone: text, object: text }),
  bare('pet'), bare('play'), bare('train'), bare('sleep'), bare('wake'), bare('tick'),
  z.object({ type: z.literal('learn'), who: z.enum(['sylvie', 'dragon']), skill: text }), z.object({ type: z.literal('unlearn'), who: z.enum(['sylvie', 'dragon']) }), z.object({ type: z.literal('layer'), breath }), z.object({ type: z.literal('evolve'), hearts: z.array(breath).max(5) }), z.object({ type: z.literal('reshape'), look: text, hearts: z.array(breath).max(5) }),
]);
/** id 每批唯一：網路逾時後重送同一批，不會重複給獎勵。fresh：這個位置還沒有存檔時用來開新檔 */
export const batchSchema = z.object({
  id: text, actions: z.array(actionSchema).max(200),
  fresh: z.object({ name: z.string().min(1).max(NAME_MAX), grade: z.number().int().min(2).max(7) }).optional(),
});
export interface Batch { id: string; actions: GameAction[]; fresh?: { name: string; grade: SaveData['player']['grade'] } | undefined }

const KEEP = 20;
const bump = (save: SaveData, now: Date, batches = save.sync.batches): SaveData =>
  ({ ...save, sync: { ...save.sync, rev: save.sync.rev + 1, updatedAt: now.toISOString(), batches, app: EDITION } });

/** 結算前端送來的一批動作。raw 為資料庫裡的存檔（沒有就給 null）；格式不對會丟出錯誤，資料庫不要寫入 */
export function settleBatch(raw: unknown, input: unknown, now: Date, content: Content): { save: SaveData; refused: (Refusal | null)[] } {
  const batch = batchSchema.parse(input) as Batch;
  if (!raw && !batch.fresh) throw new Error('找不到這本存檔');
  let save = raw ? parseSave(raw) : defaultSave(batch.fresh!.name, batch.fresh!.grade, now);
  if (save.sync.batches.includes(batch.id)) return { save, refused: [] };
  const refused = batch.actions.map((a) => {
    if (SERVER_ONLY.includes(a.type)) throw new Error(`前端不能送出 ${a.type}`);
    const r = apply(save, a, now, content);
    save = r.save;
    return r.refused;
  });
  // 還沒有代號的書，拿第一批的編號當代號
  if (!save.sync.book) save = { ...save, sync: { ...save.sync, book: batch.id } };
  return { save: bump(save, now, [...save.sync.batches, batch.id].slice(-KEEP)), refused };
}

/** 每 30 分鐘排程：結算需求、決定牠去哪個房間（SPEC §2.3） */
export function roamTick(raw: unknown, now: Date, content: Content, rng: () => number = Math.random): SaveData {
  // 沒有人在玩的時候才輪到這裡，照離開的下限結算
  const save = apply(settle(parseSave(raw), now, true), { type: 'tick' }, now, content).save, { needs, location, locationSince, sleeping } = save.dragon;
  if (sleeping) return bump(save, now);
  const stayed = now.getTime() - Date.parse(locationSince) >= 85 * 60_000; // 約三次排程
  let room = location;
  if (stayed || rng() < 0.6) {
    const want: RoomSlug | null = needs.hunger < 35 ? 'jiao-yi-ting' : needs.energy < 35 ? 'cheng-bao-shu-fang' : needs.mood < 35 ? 'long-chao' : null;
    const others = ROOMS.filter((r) => r !== location);
    room = want && want !== location ? want : others[Math.min(others.length - 1, Math.floor(rng() * others.length))]!;
  }
  return bump(apply(save, { type: 'roam', room, line: reflex(needs, rng).line }, now, content).save, now);
}

/** 工作經驗：source 用功能名稱（例如「議事廳」），不要寫入信件或行程內容 */
export const workTick = (raw: unknown, source: string, events: WorkEvent[], now: Date, content: Content): SaveData =>
  bump(apply(parseSave(raw), { type: 'work', source, events }, now, content).save, now);

/** 龍巢原型（space 現有資料）搬進新存檔：只搬名字、需求與互動次數，等級從新規則重新累積。名字放在 pet，不改孩子給冒險龍取的名字 */
export function adoptPet(save: SaveData, old: unknown): SaveData {
  const n = z.number().min(0).max(100).catch(70);
  const pet = z.object({ name: z.string().min(1).max(NAME_MAX).catch(save.pet.name), hunger: n, energy: n, mood: n, bond: n, actionCount: z.number().int().min(0).catch(0) }).parse(old);
  return { ...save, pet: { ...save.pet, name: pet.name }, dragon: { ...save.dragon, actionCount: pet.actionCount, needs: { hunger: pet.hunger, energy: pet.energy, mood: pet.mood, bond: pet.bond } } };
}

/** 各房間查詢：只回答「在不在這裡」，不透露去向 */
export const dragonIn = (save: SaveData, room: RoomSlug) => save.dragon.location === room
  ? { here: true as const, stage: save.dragon.stage, name: save.pet.name || UNNAMED.dragon, line: save.dragon.lastAction, sleeping: save.dragon.sleeping, reward: save.dragon.foundSince !== save.dragon.locationSince }
  : { here: false as const };
