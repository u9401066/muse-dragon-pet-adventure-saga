/** 旅伴什麼時候不在身邊。照主線走到哪裡算出來，不另外存旗標 */
import type { SaveData } from '../save/types.ts';

export type Mate = 'sylvie' | 'dragon';
/** 走完 after 這一幕就不在了，走完 until 那一幕又回來；沒有 until 就是不再同行 */
export interface Absence { who: Mate; after: string; until?: string }
export const ABSENCES: readonly Absence[] = [
  // 六年級下學期：希爾薇自己離開，暑假才走回來
  { who: 'sylvie', after: 'm6-fold-corner', until: 'm6-beside-the-gate' },
];
export const absent = (who: Mate, p: Pick<SaveData['progress'], 'story'>, list: readonly Absence[] = ABSENCES): boolean =>
  list.some((a) => a.who === who && !!p.story[a.after]?.ending && !(a.until && p.story[a.until]?.ending));
