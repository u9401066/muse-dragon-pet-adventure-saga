/** 每個地區排好的街景資料（src/content/maps/streets/，由 bun scripts/streets.ts 產生） */
import { files } from '../../../src/content/maps/streets/index.ts';
import { streetSchema, type Street, type Zone } from '../../../src/content/schema.ts';
import { cellsOf, kindOf, porchOf } from '../../../src/engine/streets.ts';
import { sourcesOf } from './catalog.ts';

const streets = new Map(files.map((f) => { const s = streetSchema.parse(f); return [s.zone, s] as const; }));
const none: Street = { zone: '', houses: [], folk: [], groups: [] };
export const streetOf = (zone: string): Street => streets.get(zone) ?? none;
/** 這個地區的背景房屋和路人要用的圖 */
export const streetKeys = (zone: string): string[] => { const { houses, folk, groups } = streetOf(zone); return [...new Set([...sourcesOf([...houses, ...groups].map((h) => h.art)), ...folk.map((f) => `npc-${f.look}`)])]; };

const plots = new Map<string, ReadonlySet<string>>(), yards = new Map<string, ReadonlySet<string>>();
const memo = (store: Map<string, ReadonlySet<string>>, zone: string, make: () => Iterable<string>) => { let s = store.get(zone); if (!s) store.set(zone, s = new Set(make())); return s; };
/** 蓋了房子的格子，加上門前那一排：不再長樹石 */
export const plotsOf = (zone: string): ReadonlySet<string> => memo(plots, zone, () => streetOf(zone).houses.flatMap((h) => [...cellsOf(h), ...porchOf(h)].map((c) => c.join())));
/** 房子正前方兩列：只留矮草，高樹會被房子切掉一截 */
export const yardsOf = (zone: string): ReadonlySet<string> => memo(yards, zone, () => streetOf(zone).houses.flatMap((h) => {
  const [w, d] = kindOf(h.art).size;
  return Array.from({ length: (w + 2) * 2 }, (_, i) => `${h.at[0] - 1 + i % (w + 2)},${h.at[1] + d + Math.floor(i / (w + 2))}`);
}));
/** 給畫樹石的程式看的地圖：蓋了房子的格子和門前當成草地 */
export function cleared(zone: Zone): Zone {
  const cut = plotsOf(zone.id);
  return cut.size ? { ...zone, rows: zone.rows.map((row, r) => [...row].map((t, c) => (cut.has(`${c},${r}`) && /[#T]/.test(t) ? '.' : t)).join('')) } : zone;
}
