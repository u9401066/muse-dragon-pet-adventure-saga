/**
 * 這裡是哪一種棲地。只養一份：以 landform/ecology.ts 的 18 種為底，再疊上失名者多分出來的
 * （聚落、農田、舊田壟、舊河道、溼地、環形谷、白霧邊緣……），合起來是 haunts.json 用的 21 種。
 * 底下那張表有幾十 KB，所以這一檔不從 index.ts 匯出；走上大地圖才下載。
 */
import { crater } from '../landform/south.ts';
import { annualRain, habitatAt, habitatElevation, type Habitat } from '../landform/ecology.ts';
import type { Realm } from '../realm.ts';

type Base = Habitat['id'];
/** 代號、名字、底下是 ecology.ts 的哪幾種。空的是疊上去的，不看底下是什麼 */
export const HAUNTS = {
  1: { name: '終年雪地', on: ['frost'] }, 2: { name: '高山裸岩', on: ['frost', 'fir', 'pasture', 'dry', 'alpine', 'scrub'] }, 3: { name: '高原草原', on: ['pasture'] },
  4: { name: '雲霧林', on: ['cloud'] }, 5: { name: '針葉林', on: ['fir', 'dry'] }, 6: { name: '雨影盆地', on: ['dry'] },
  7: { name: '低地闊葉林', on: ['grove'] }, '7b': { name: '丘陵疏林', on: ['meadow'] },
  8: { name: '農田村邊', on: ['meadow', 'grove'] }, '8b': { name: '平原與舊田壟', on: ['meadow'] }, '8c': { name: '海風草坡', on: ['shore', 'meadow', 'dune'] },
  9: { name: '河岸溪谷', on: ['stream', 'ravine'] }, '9b': { name: '湖面', on: ['stream', 'ravine', 'frost', 'fir'] }, '9c': { name: '舊河道', on: ['meadow', 'grove', 'dry', 'silt', 'badland'] },
  10: { name: '溼地', on: ['shore', 'stream', 'meadow', 'grove', 'marsh', 'mudflat'] }, 11: { name: '潮間帶', on: ['shore', 'mudflat'] }, 12: { name: '海崖', on: ['shore'] },
  13: { name: '環形谷', on: [] }, 14: { name: '聚落', on: [] }, 15: { name: '航線', on: ['sea'] }, 16: { name: '白霧邊緣', on: [] },
} as const satisfies Record<string, { name: string; on: readonly Base[] }>;
export type Haunt = `${keyof typeof HAUNTS}`;
export const HAUNT_IDS = Object.keys(HAUNTS) as Haunt[];

const { hypot } = Math;
/** 多陡：公尺比公尺。底圖一公里（4 單位）一格，所以量左右各一公里 */
export const steepness = (x: number, y: number): number =>
  hypot(habitatElevation(x + 4, y) - habitatElevation(x - 4, y), habitatElevation(x, y + 4) - habitatElevation(x, y - 4)) / 2000;

export function hauntAt(r: Realm, x: number, y: number): Haunt {
  if (r.fade(x, y) > 0.02) return '16';
  if (!r.isLand(x, y)) return '15';
  if (r.isLake(x, y)) return '9b';
  let home = Infinity;
  for (const list of [r.stops, r.stations]) for (const { at } of list) home = Math.min(home, hypot(at[0] - x, at[1] - y));
  if (home < 3.2) return '14';
  if (hypot(x - crater.center[0], y - crater.center[1]) < 28) return '13';
  const base = habitatAt(r, x, y).id, z = habitatElevation(x, y), steep = steepness(x, y);
  const coast = r.coast.near(x, y, 32)?.d ?? 32;
  switch (base) {
    case 'frost': return z >= 3300 ? '1' : '2';
    case 'fir': return steep >= 0.2 ? '2' : '5';
    case 'pasture': return steep >= 0.2 ? '2' : '3';
    case 'cloud': return '4';
    case 'sea': return '15';
    case 'alpine': case 'scrub': return '2';
    case 'marsh': return '10';
    case 'mudflat': return coast < 3.2 ? '11' : '10';
    case 'silt': case 'badland': return '9c';
    case 'dune': return '8c';
    case 'stream': case 'ravine': case 'shore': case 'dry': case 'grove': case 'meadow': break;
    // ecology.ts 多一種，這裡就要說住誰，不然型別檢查不會過
    default: return base satisfies never;
  }
  // 河口和海邊的低地，水退得慢
  if (z < 12 && coast < 16 && coast > 3 && steep < 0.015) return '10';
  if (base === 'stream' || base === 'ravine') return '9';
  if (base === 'shore') return steep >= 0.05 ? '12' : z < 25 && coast < 3.2 ? '11' : '8c';
  if (r.dry.near(x, y, 8)) return '9c';
  // ecology.ts 的背風石坡，雨少的才是盆地；雨還夠的高地長的是針葉
  if (base === 'dry') return annualRain(x, y) < 850 ? '6' : '5';
  if (base === 'grove' && r.isWoods(x, y)) return '7';
  if (home < 16 && steep < 0.04) return '8';
  if (base === 'grove') return '7';
  return z < 200 && steep < 0.045 ? (coast < 32 ? '8c' : '8b') : '7b';
}
