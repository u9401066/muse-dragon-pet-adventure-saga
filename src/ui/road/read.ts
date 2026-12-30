import { roadNotes } from '../../content/road-notes.ts';
import type { RoadListing, RoadPage } from '../realm.ts';

/** 走路只讀位置與動作，打開內容後才從同一份文字取得沿路、手札及地圖的見聞。 */
export function readRoad(page: RoadListing, withDragon: boolean): RoadPage {
  if (page.look !== undefined) return page;
  const text=roadNotes.get(page.id);
  if (!text) throw Error('找不到沿路見聞 '+page.id);
  if (!withDragon) {
    const {look,note,solo,again}=text;
    return {...page,look:solo??look,note,...(!solo && !again.includes('小龍') ? {again} : {})};
  }
  return {...page,...text};
}
