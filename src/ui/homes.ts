/** 住下來的失名者住在哪裡：全圖的小圖和圖鑑的那一句都問這裡。名單在 haunts.json，翻開地圖或圖鑑那一頁才下載 */
import { gentleName } from '../../assets/gentle/display.ts';
import { visited } from '../engine/chart.ts';
import { hauntAt } from '../engine/roam/habitat.ts';
import { footing, rehome, type Settled } from '../engine/roam/index.ts';
import { whereabouts } from '../engine/roam/whereabouts.ts';
import { paceOf, type Pt } from '../engine/realm.ts';
import { settledIn } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { foeById, hostOf, kingdom, zones } from './content.ts';
import { realmFor, stampOf, stations } from './realm.ts';
import { kinds } from './wild.ts';

export interface Lodge extends Settled { name: string; /** 住在哪一帶：「石磨鎮西邊的山坡上」 */ where: string }

/** 住下來的每一隻，照遊戲裡站的位置；這一版不認得的、被白霧蓋住的不列。only 只算一種 */
export function lodges({ progress }: Pick<SaveData, 'progress'>, only?: string): Lodge[] {
  const r = realmFor(progress);
  const at = footing((x, y) => r.ground(x, y), paceOf), land = { at, habitat: (x: number, y: number) => hauntAt(r, x, y) };
  // 用孩子去過的地方說：城鎮，和蓋過木章的小站。還沒去過的名字不提早說出來
  const been = zones.filter((z) => !hostOf(z) && visited(z, progress)).map((z) => z.name);
  // 路重鋪過，小站跟著搬，方位要照搬過的位置說。沒重鋪時照原本的座標，說法一個字都不變
  const placed = r.whole.laid ? r.whole.stations : stations;
  const known = [...r.stops.filter((s) => been.includes(s.name)), ...placed.flatMap((s) => (progress.flags.includes(stampOf(s.id)) ? [{ name: s.name, at: s.at as Pt }] : []))];
  return settledIn(progress.settled).filter((s) => (!only || s.id === only) && kinds.some((k) => k.id === s.id)).flatMap((s): Lodge[] => {
    const home = rehome(s, land);
    if (r.fade(...home) > 0.01) return [];
    const { name, friend } = foeById(s.id);
    return [{ ...s, at: home, name: gentleName(s.id, friend ?? name), where: whereabouts(kingdom.geo, home, land.habitat(...home), known) }];
  });
}
