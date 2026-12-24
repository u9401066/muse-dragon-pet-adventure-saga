/**
 * 排程接線（M-4/M-5）：space cron 觸發下列函式。
 * - 每 30 分鐘 roam：主人的第一本（slot 0）roamTick，同交易寫回。
 * - 每 2 小時 work：workTick，source 只寫功能名稱，不可寫信件/行程內容；
 *   已算過的項目由呼叫端以 seenKeys 去重（同一件事不重複送），每日上限 60 在函式內。
 */
import { roamTick, workTick } from '../save/server.ts';
import '../ui/packs-all.ts';
import { content } from '../ui/content.ts';
import type { WorkEvent } from '../engine/mastery.ts';
import type { HostDb } from './actions.ts';

export async function roamJob(db: HostDb, ownerId: string, now = new Date()): Promise<void> {
  await db.transaction(async (tx) => {
    const row = await tx.get(ownerId, 0);
    if (!row) return; // 還沒建檔就不跑
    const save = roamTick(JSON.parse(row.save), now, content);
    await tx.put({ playerId: ownerId, slot: 0, save: JSON.stringify(save), rev: save.sync.rev, updatedAt: save.sync.updatedAt });
  });
}

export interface WorkItem { key: string; source: string; events: WorkEvent[] }
export async function workJob(db: HostDb, ownerId: string, items: WorkItem[], seenKeys: Set<string>, now = new Date()): Promise<string[]> {
  const fresh = items.filter((i) => !seenKeys.has(i.key));
  if (!fresh.length) return [];
  await db.transaction(async (tx) => {
    const row = await tx.get(ownerId, 0);
    if (!row) return;
    let raw: unknown = JSON.parse(row.save);
    for (const i of fresh) raw = workTick(raw, i.source, i.events, now, content);
    const save = raw as { sync: { rev: number; updatedAt: string } };
    await tx.put({ playerId: ownerId, slot: 0, save: JSON.stringify(save), rev: save.sync.rev, updatedAt: save.sync.updatedAt });
  });
  fresh.forEach((i) => seenKeys.add(i.key)); // 呼叫端持久化 seenKeys（space 記下已算過項目）
  return fresh.map((i) => i.key);
}
/** space cron 設定參考：roam 每 30 分鐘、work 每 2 小時 */
export const SCHEDULES = { roam: '*/30 * * * *', work: '0 */2 * * *' } as const;
