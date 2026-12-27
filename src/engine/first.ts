/** 全書第一場戰鬥：贏過任何一場以前都算，輸了重打也一樣（docs/difficulty.md 第 2 節） */
import type { SaveData } from '../save/types.ts';

type Won = { progress: Pick<SaveData['progress'], 'restored'>; dragon: Pick<SaveData['dragon'], 'essence'> };
/** 贏過一場了沒有。找回名字、贏過路上的影子（氣息會熟一點）都算 */
export const wonOnce = ({ progress, dragon }: Won): boolean => progress.restored.length > 0 || Object.values(dragon.essence).some((n) => !!n);
/** 這一場還算不算第一場 */
export const firstFight = (save: Won): boolean => !wonOnce(save);
/** 打過一場了沒有，輸的也算 */
export const fought = (save: Won & { progress: Pick<SaveData['progress'], 'losses'> }): boolean => wonOnce(save) || Object.keys(save.progress.losses).length > 0;
