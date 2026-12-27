/** 旅伴什麼時候不在身邊。照主線走到哪裡算出來，不另外存旗標 */
import type { SaveData } from '../save/types.ts';

export type Mate = 'sylvie' | 'dragon';
/** 走完 after 這一幕就不在了，走完 until 那一幕又回來；沒有 until 就是不再同行 */
export interface Absence { who: Mate; after: string; until?: string }
export const ABSENCES: readonly Absence[] = [
  // 六年級下學期：希爾薇自己離開，暑假才走回來
  { who: 'sylvie', after: 'm6-fold-corner', until: 'm6-beside-the-gate' },
  // 國一上學期：小龍背了太多名字，躺在晚梨村休息；把名字都寫下來以後才起來
  { who: 'dragon', after: 'm7-fog-bell-silent', until: 'm7-read-the-road' },
  // 國一暑假：希爾薇從外面把門關上。整套書讀完以後，回頭逛的時候她又在隊伍裡
  { who: 'sylvie', after: 'm7-close-from-outside', until: 'm7-pick-up-the-pen' },
];
export const absent = (who: Mate, p: Pick<SaveData['progress'], 'story'>, list: readonly Absence[] = ABSENCES): boolean =>
  list.some((a) => a.who === who && !!p.story[a.after]?.ending && !(a.until && p.story[a.until]?.ending));
/** 有旅伴不在身邊：委託和路邊故事都是大家一起走的，先收起來，人回來了再接著做。進度不動 */
export const apart = (p: Pick<SaveData['progress'], 'story'>): boolean => absent('sylvie', p) || absent('dragon', p);
/** 這條委託現在是不是先收著：標了 solo 的本來就沒有希爾薇，她不在的時候照樣可以接 */
export const shelved = (q: { solo?: true | undefined }, p: Pick<SaveData['progress'], 'story'>): boolean => absent('dragon', p) || (absent('sylvie', p) && !q.solo);
