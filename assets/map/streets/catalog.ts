/**
 * 街景的圖（docs/street-art-list.md）：代號 → 圖。**只有這個檔知道哪個代號用哪張圖。**
 *
 * 直接吃 Codex 每一夾的 sheet.ts。新的一區到了只要兩行：
 *   import { wood } from './wood/sheet.ts';
 *   const sheets = { common, city, ridge, wood };
 * 有正式圖的代號會自動換掉暫借的房子，地圖資料不必動。一區全部到齊以後，把 borrowed 裡那一區整段刪掉。
 */
import { city } from './city/sheet.ts';
import { common } from './common/sheet.ts';
import { ridge } from './ridge/sheet.ts';
import houseA from '../house-a.webp';
import ruinA from './ruin/a.webp';
import ruinB from './ruin/b.webp';
import type { Sheet } from '../../../src/ui/world/props.ts';

/** sheet.ts 的一筆：佔幾格、腳底在圖高的比例、縮放。門窗已經關著、顏色已經淡一點，直接貼上去 */
export interface Drawn { url: string; id: string; tiles: readonly [number, number]; foot: number; scale: number }
const sheets: Readonly<Record<string, readonly Drawn[]>> = { common, city, ridge };
export const drawn: Readonly<Record<string, Drawn>> = Object.fromEntries(Object.entries(sheets).flatMap(([region, list]) => list.map((d) => [`${region}/${d.id}`, d])));

/** 暫借現有的房子。x 是離佔地中央幾像素，k 是大小，lift 往上挪（退到後面），lit 表示原圖的窗戶亮著，要先熄燈 */
export interface Piece { src: string; x?: number; k?: number; lift?: number; flip?: true; lit?: true }
const vacant = 'town-vacant', rose = 'town-rose', binder = 'town-binder', ivy = 'town-ivyinn', quay = 'town-quayinn', fisher = 'town-fisher',
  store = 'town-store', stable = 'town-stable', home = 'town-home', thatch = 'house-1', slate = 'house-2', long = 'street-house-a',
  scribe = 'detail-scribe-house', wall = 'stone-wall', fence = 'fence', barn = 'town-stores', cottage = 'town-cottage', dome = 'town-dome';
const LIT = new Set([binder, ivy, quay, home, scribe, cottage, dome]);
const one = (src: string, more: Partial<Piece> = {}): Piece[] => [{ src, ...(LIT.has(src) ? { lit: true as const } : {}), ...more }];
/** 三間連在一起：中間那間退後一點，屋頂才有高低 */
const row = (a: string, b: string, c: string): Piece[] => [...one(b, { k: 0.88, lift: 12 }), ...one(a, { x: -90, k: 0.86 }), ...one(c, { x: 90, k: 0.86, flip: true })];
/** 後排：下半截會被前排遮住 */
const back = (a: string, b: string, c: string): Piece[] => [...one(b, { k: 0.94, lift: 10 }), ...one(a, { x: -124, k: 0.9 }), ...one(c, { x: 124, k: 0.9, flip: true })];
/** 一區：四種臨街、兩種轉角、兩種空屋、一間棚子 */
const region = (id: string, front: readonly [string, string, string, string], side: readonly [string, string], empty: readonly [string, string], shed: string, walls: readonly [string, string] = [wall, fence]): Record<string, Piece[]> => {
  const [a, b, c, d] = front, name = (k: string) => `${id}/${k}`;
  return {
    [name('front-a')]: one(a), [name('front-b')]: one(b), [name('front-c')]: one(c), [name('front-d')]: one(d),
    [name('side-a')]: one(side[0], { k: 0.86 }), [name('side-b')]: one(side[1], { k: 0.86 }),
    [name('row-a')]: row(a, b, c), [name('row-b')]: row(d, c, a), [name('back-a')]: back(b, d, a), [name('back-b')]: back(c, a, b),
    [name('empty-a')]: one(empty[0]), [name('empty-b')]: one(empty[1], { flip: true }),
    [name('shed')]: one(shed, { k: 0.66 }),
    [name('wall-a')]: one(walls[0], { k: 1.5 }), [name('wall-b')]: one(walls[1], { k: 1.45 }),
  };
};
/** 不住人的房子：羊舍、船屋、柴草棚；破屋是現有的圖改的（scripts/art/ruins.py）。各區共用 */
const wild = (id: string, barn: Piece[], shed = 'street-ridge/shed'): Record<string, Piece[]> => ({ [`${id}/barn-a`]: barn, [`${id}/barn-b`]: one(shed, { k: 1.35 }), [`${id}/ruin-a`]: one('street-ruin-a'), [`${id}/ruin-b`]: one('street-ruin-b') });
const byre = one(stable, { k: 0.9 });
export const borrowed: Readonly<Record<string, readonly Piece[]>> = {
  ...region('wood', [binder, ivy, scribe, slate], [vacant, home], [vacant, long], stable),
  ...region('wind', [thatch, vacant, long, slate], [thatch, vacant], [vacant, slate], store),
  ...region('river', [thatch, rose, long, slate], [rose, thatch], [vacant, 'street-ridge/empty-b'], stable),
  ...region('bay', [quay, fisher, long, slate], [fisher, quay], [vacant, fisher], stable),
  ...wild('ridge', byre), ...wild('wood', byre, 'street-city/shed'), ...wild('wind', byre), ...wild('river', byre), ...wild('bay', one('town-shipyard', { k: 0.85 })),
  // 銀脊山脈的雪天版還沒有圖。借積雪的石屋、穀倉和圓頂屋
  'ridge/front-a-snow': one(cottage), 'ridge/front-b-snow': one(barn), 'ridge/front-c-snow': one(dome), 'ridge/front-d-snow': one(cottage, { flip: true }),
  'ridge/side-a-snow': one(cottage, { k: 0.8 }), 'ridge/side-b-snow': one(dome, { k: 0.8, flip: true }), 'ridge/empty-a-snow': one(barn), 'ridge/empty-b-snow': one(barn, { flip: true }),
  'ridge/row-a-snow': row(cottage, barn, cottage), 'ridge/row-b-snow': row(barn, cottage, barn), 'ridge/back-a-snow': back(cottage, barn, dome), 'ridge/back-b-snow': back(barn, cottage, barn),
};

export const hasArt = (code: string): boolean => code in drawn || code in borrowed;
/** 單間的房子借了哪一張圖。暫借期間兩個代號可能是同一間，相鄰時也要錯開 */
export const faceOf = (code: string): string => { const p = borrowed[code]; return code in drawn || p?.length !== 1 ? code : p[0]!.src; };
/** 畫這些代號要先載入哪些圖 */
export const sourcesOf = (codes: Iterable<string>): string[] => [...new Set([...codes].flatMap((c) => (c in drawn ? [`street-${c}`] : (borrowed[c] ?? []).map((p) => p.src))))];
/** 登記成地圖立牌，跟著地區的圖包走 */
export const streetSheets: Record<string, Sheet> = {
  [long]: { url: houseA, scale: 0.157, foot: 0.985 },
  'street-ruin-a': { url: ruinA, scale: 0.5 }, 'street-ruin-b': { url: ruinB, scale: 0.5 },
  ...Object.fromEntries(Object.entries(drawn).map(([code, { url, foot, scale }]) => [`street-${code}`, { url, foot, scale }])),
};
