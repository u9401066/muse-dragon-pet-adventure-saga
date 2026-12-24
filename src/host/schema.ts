/** saves 表（M-2）：每位玩家最多三本，主鍵 (player_id, slot)。space 以 Drizzle 建表；repo 不綁 DB 連線。 */
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const saves = sqliteTable('saves', {
  playerId: text('player_id').notNull(),
  slot: integer('slot').notNull(), // 0–2
  save: text('save').notNull(), // SaveData JSON 字串
  rev: integer('rev').notNull(), // 與 save.sync.rev 同步，供查詢/除錯
  updatedAt: text('updated_at').notNull(), // ISO8601
}, (t) => [primaryKey({ columns: [t.playerId, t.slot] })]);

export type SaveRow = typeof saves.$inferSelect;
