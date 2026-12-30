/** 物品圖示。有圖的自動登記在 art-list.ts（bun run content），沒有的用下面的墨線圖示 */
import type { Item } from '../content/schema.ts';
import { ITEM } from './art-list.ts';
import { dataUri } from './world/figures.ts';

const I = '#3a2817';
const svg = (body: string) => dataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96"><g stroke="${I}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g></svg>`);
const ICON: Record<string, string> = {
  helm: svg('<path d="M10 28q0-20 14-20t14 20v12H28V28h-8v12H10z" fill="#c9ced8"/><path d="M24 8V4M10 28h28" />'),
  armor: svg('<path d="M12 10l8-3q4 5 8 0l8 3 4 10-6 3v18H14V23l-6-3z" fill="#c9ced8"/><path d="M24 14v27M14 27h20" stroke-width="1.4"/>'),
  gloves: svg('<path d="M14 42V26l-5-7 4-3 5 6V9h4v11-13h4v13-11h4v12-8h4v17l-5 7v3z" fill="#b8674a"/><path d="M14 37h18" stroke-width="1.4"/>'),
  boots: svg('<path d="M16 6h13v20l11 8v8H14z" fill="#8a6a3e"/><path d="M15 14h14M14 37h26" stroke-width="1.4"/>'),
  belt: svg('<path d="M4 19h40v11H4z" fill="#8a5a34"/><path d="M18 15h13v19H18z" fill="#e2b84f"/><path d="M22 20h5v9h-5z" fill="#8a5a34"/>'),
  ring: svg('<circle cx="24" cy="30" r="13" fill="#e2b84f"/><circle cx="24" cy="30" r="8" fill="#f4e7c6"/><path d="M18 11l6-6 6 6-6 7z" fill="#8f2d1b"/>'),
  crest: svg('<path d="M5 20q19 12 38 0" stroke-width="3"/><path d="M24 14l7 11-7 13-7-13z" fill="#5f8fb0"/><circle cx="10" cy="22" r="2.500" fill="#e2b84f"/><circle cx="38" cy="22" r="2.500" fill="#e2b84f"/>'),
  material: svg('<path d="M8 32l8-12 13-3 11 9-4 13H13z" fill="#a9a08c"/><path d="M16 20l6 9 14 1M22 29l-3 10" stroke-width="1.4"/>'),
  keepsake: svg('<path d="M12 7h22l4 5v29H12z" fill="#f0dfb4"/><path d="M17 17h15M17 23h15M17 29h9" stroke-width="1.4"/><circle cx="31" cy="35" r="4" fill="#8f2d1b"/>'),
  weapon: svg('<path d="M35 5l7-1-1 7-21 22-6-6z" fill="#dfe3ea"/><path d="M38 8L18 29" stroke-width="1"/><path d="M10 23l14 14M14 33l-7 7 2 2 7-7" fill="#b78b32"/>'),
  shield: svg('<path d="M24 5l16 5q1 23-16 33Q7 33 8 10z" fill="#b8ab8e"/><path d="M24 5v38M8 20h32" stroke-width="1.4"/><circle cx="24" cy="20" r="4" fill="#b78b32"/>'),
  charm: svg('<path d="M10 6q14 12 28 0" /><path d="M24 13v6"/><circle cx="24" cy="30" r="11" fill="#e7c676"/><path d="M24 23l3 7-3 7-3-7z" fill="#8f2d1b" stroke-width="1.4"/>'),
  cape: svg('<path d="M15 8q9 6 18 0l9 32q-18 6-36 0z" fill="#9c2b26"/><path d="M18 12l-4 27M30 12l4 27M24 13v28" stroke-width="1.2"/><circle cx="24" cy="11" r="3" fill="#e7c676"/>'),
  bell: svg('<path d="M24 6v4M12 34q3-4 3-12 0-12 9-12t9 12q0 8 3 12z" fill="#e2b84f"/><path d="M12 34h24"/><circle cx="24" cy="38" r="3.500" fill="#8a6a2a"/>'),
  hint: svg('<path d="M12 40L30 5l7 4-19 35z" fill="#e6d2a2"/><path d="M29 12l4 2M26 18l4 2M23 24l4 2" stroke-width="1.400"/><path d="M20 30l4 2" stroke="#8f2d1b" stroke-width="3"/>'),
  heal: svg('<path d="M11 20h26l-3 20q-10 4-20 0z" fill="#b8674a"/><path d="M9 16h30v5H9z" fill="#e6d2a2"/><path d="M18 11q-3-3 0-6M25 11q-3-3 0-6M32 11q-3-3 0-6" stroke-width="1.400"/>'),
  home: svg('<path d="M8 30q2-14 16-16 16 0 17 14-2 12-17 12T8 30z" fill="#b8ab8e"/><path d="M18 33v-8l6-5 6 5v8z" fill="#ffd873" stroke-width="1.500"/>'),
  food: svg('<path d="M9 26h30q-2 15-15 15T9 26z" fill="#e6d2a2"/><path d="M13 26q2-12 11-12t11 12z" fill="#c98a4a"/>'),
  decor: svg('<path d="M12 42h24l-3-18H15z" fill="#b8674a"/><path d="M24 24q-12-4-9-15 10 2 9 15 0-14 10-15 1 12-10 15z" fill="#7f8f62"/>'),
};
/** 優先用同名專圖。同類材料也可以在內容檔指定已經打包的圖。 */
export function iconOf(item: Item): string {
  const shared = item.art?.slice('items/item-'.length, -'.webp'.length);
  return ITEM[item.id] ?? (shared && ITEM[shared]) ?? ICON[item.kind === 'gear' ? item.slot : item.kind === 'tool' ? item.use : item.kind]!;
}
export const slotIcon = (slot: string): string => ICON[slot]!;
