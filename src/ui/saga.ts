/** 主線的來龍去脈：這一幕為什麼來、走完知道了什麼、還有什麼沒解開。文字在 content/narration */
import { files } from '../content/narration/index.ts';
import { type ActNote, narrationFileSchema } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { chapterTitle, quests } from './content.ts';
import { questZones } from '../content/catalog.ts';

/** 依遊玩順序排好 */
export const acts: readonly (ActNote & { id: string; /** 第幾卷 */ volume: number })[] = files.flatMap((f, i) => Object.entries(narrationFileSchema.parse(f).acts).map(([id, a]) => ({ id, volume: i + 3, ...a })));
export const actNote = (id: string): ActNote | undefined => acts.find((a) => a.id === id);
export const actTitle = (id: string): string => questZones.find((q) => q.id === id)?.title ?? quests.find((q) => q.questId === id)?.title ?? chapterTitle(id);
/** 走完的每一幕。只列真的走完的，不會先說出後面的事 */
export const told = (p: SaveData['progress']) => acts.filter((a) => p.story[a.id]?.ending);
/** 每一卷的書名（docs/outline-full.md） */
export const VOLUME: Record<number, string> = { 3: '地圖上的空白', 4: '好心的大人', 5: '桌上的五份紀錄', 6: '對證', 7: '寫回那一頁' };
