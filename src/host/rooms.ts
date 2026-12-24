/**
 * 房間接線（M-4）：各房開啟時 dragonIn(save, 房間)，here 才顯示幼龍與 line，
 * 不透露去向；點到牠送 {type:'found', room}，獎勵由 settleBatch 決定。
 * 龍巢互動同樣走 sendSave 送 feed/pet/play/train/sleep/wake。
 */
import { dragonIn } from '../save/server.ts';
import type { RoomSlug, SaveData } from '../save/types.ts';
import type { HostActions } from './actions.ts';

export type DragonPresence = ReturnType<typeof dragonIn>;
export async function presenceInRoom(a: HostActions, room: RoomSlug): Promise<DragonPresence> {
  const save = (await a.readSave(0)) as SaveData | null; // 城堡裡走動的是主人的第一本
  return save ? dragonIn(save, room) : { here: false as const };
}
const batch = (actions: unknown[]) => ({ id: crypto.randomUUID(), actions }) as never;
export const foundDragon = (a: HostActions, room: RoomSlug) => a.sendSave(0, batch([{ type: 'found', room }]));
export const nestAction = (a: HostActions, type: 'feed' | 'pet' | 'play' | 'train' | 'sleep' | 'wake') =>
  a.sendSave(0, batch([{ type }]));
