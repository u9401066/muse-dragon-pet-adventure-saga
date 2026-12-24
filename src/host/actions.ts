/**
 * Host server actions（M-2）：readSave / sendSave / removeSave。
 * player_id 一律取自 host 身分（ctx 注入），不接受前端傳入。
 * 交易介面由 space 提供：同一個交易內讀出 → settleBatch → 寫回；丟錯不寫入。
 */
import { settleBatch, type Batch } from '../save/server.ts';
import '../ui/packs-all.ts';
import { content } from '../ui/content.ts';
import type { SaveData } from '../save/types.ts';
import type { SaveRow } from './schema.ts';

export interface HostTx {
  get(playerId: string, slot: number): Promise<SaveRow | null>;
  put(row: SaveRow): Promise<void>; // upsert by (player_id, slot)
  delete(playerId: string, slot: number): Promise<void>;
}
export interface HostDb { transaction<T>(fn: (tx: HostTx) => Promise<T>): Promise<T> }
/** host 提供的身分；實作時由 space session 取得，勿用前端參數 */
export type Identity = () => Promise<string> | string;

const checkSlot = (slot: number) => { if (!Number.isInteger(slot) || slot < 0 || slot > 2) throw new Error('slot 須為 0–2'); };
const rowOf = (playerId: string, slot: number, save: SaveData): SaveRow =>
  ({ playerId, slot, save: JSON.stringify(save), rev: save.sync.rev, updatedAt: save.sync.updatedAt });

export function makeActions(db: HostDb, identity: Identity) {
  return {
    async readSave(slot: number): Promise<SaveData | null> {
      checkSlot(slot);
      const playerId = await identity();
      const row = await db.transaction((tx) => tx.get(playerId, slot));
      return row ? (JSON.parse(row.save) as SaveData) : null;
    },
    async sendSave(slot: number, batch: Batch): Promise<SaveData> {
      checkSlot(slot);
      const playerId = await identity();
      return db.transaction(async (tx) => {
        const row = await tx.get(playerId, slot);
        // settleBatch 丟錯（格式/前端送 roam,work 等）時交易不寫入
        const { save } = settleBatch(row ? JSON.parse(row.save) : null, batch, new Date(), content);
        await tx.put(rowOf(playerId, slot, save));
        return save;
      });
    },
    async removeSave(slot: number): Promise<void> {
      checkSlot(slot);
      const playerId = await identity();
      await db.transaction((tx) => tx.delete(playerId, slot));
    },
  };
}
export type HostActions = ReturnType<typeof makeActions>;
