/**
 * 路跟著故事打開：哪一條路還沒開，只在這裡決定。名單是 content/maps/kingdom-openings.json，沒寫在上面的路一開始就開。
 * 大地圖、全圖、等高線圖、帶路、沿路走、岩壁讓路、失名者巢、搭船、驛馬、量測都用 Realm.without() 收好的那一份，不要各自再判斷。
 */
import type { SaveData } from '../save/types.ts';
import { volumeFlag } from './quest.ts';

/** story：哪一段故事打開它。during 讀到就開，after 讀完才開。volume：那段故事在第幾卷 */
export interface Opening { story: string; when: 'during' | 'after'; volume: number }
/** 路的代號（Realm.roadIds）→ 什麼時候開 */
export type Openings = Readonly<Record<string, Opening>>;
type Progress = Pick<SaveData['progress'], 'story' | 'flags'>;

/** 已經讀到更後面的卷，也算開了：舊版可以直接從後面的卷讀起，支線也可能沒做，路不能因此永遠不開 */
const later = (p: Progress, volume: number): boolean => [4, 5, 6, 7].some((v) => v > volume && p.flags.includes(volumeFlag(v)));
export const isOpen = (o: Opening, p: Progress): boolean => {
  const s = p.story[o.story];
  return (o.when === 'after' ? !!s?.ending : !!s) || later(p, o.volume);
};
/** 這一本存檔還沒打開的路 */
export const shutIn = (list: Openings, p: Progress): Set<string> => new Set(Object.keys(list).filter((id) => !isOpen(list[id]!, p)));
/** 讀完第幾卷時還沒打開的路，量每個年級的里程用 */
export const shutAfter = (list: Openings, volume: number): Set<string> => new Set(Object.keys(list).filter((id) => list[id]!.volume > volume));
