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
import ruinSnow from './ruin/b-snow.webp';
import snowCottage from './snow/cottage.webp';
import snowHut from './snow/hut.webp';
import snowLodge from './snow/lodge.webp';
import type { Sheet } from '../../../src/ui/world/props.ts';

/** sheet.ts 的一筆：佔幾格、腳底在圖高的比例、縮放。門窗已經關著、顏色已經淡一點，直接貼上去 */
export interface Drawn { url: string; id: string; tiles: readonly [number, number]; foot: number; scale: number }
const sheets: Readonly<Record<string, readonly Drawn[]>> = { common, city, ridge };
export const drawn: Readonly<Record<string, Drawn>> = Object.fromEntries(Object.entries(sheets).flatMap(([region, list]) => list.map((d) => [`${region}/${d.id}`, d])));

/** 暫借現有的房子。x 是離佔地中央幾像素，k 是大小，lift 往上挪（退到後面），lit 表示原圖的窗戶亮著，要先熄燈 */
export interface Piece { src: string; x?: number; k?: number; lift?: number; flip?: true; lit?: true }
const vacant = 'town-vacant', rose = 'town-rose', binder = 'town-binder', ivy = 'town-ivyinn', quay = 'town-quayinn', fisher = 'town-fisher',
  store = 'town-store', stable = 'town-stable', home = 'town-home', thatch = 'house-1', slate = 'house-2', long = 'street-house-a',
  scribe = 'detail-scribe-house', wall = 'stone-wall', fence = 'fence', barn = 'town-stores',
  // 雪屋是現有兩間房子改的（scripts/art/snow-houses.py）：沒有煙，也沒有觀星的銅頂。灰渡全鎮停住，煙囪不可以冒煙
  cottage = 'street-snow-cottage', hut = 'street-snow-hut', lodge = 'street-snow-lodge';
const LIT = new Set([binder, ivy, quay, home, scribe, cottage, hut, lodge]);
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
  // 銀脊山脈的雪天版還沒有圖。住家只用三間雪屋；穀倉沒有窗戶，不算住家，只當棚子
  'ridge/front-a-snow': one(cottage), 'ridge/front-b-snow': one(lodge), 'ridge/front-c-snow': one(hut), 'ridge/front-d-snow': one(lodge, { flip: true }),
  'ridge/side-a-snow': one(cottage, { k: 0.8 }), 'ridge/side-b-snow': one(lodge, { k: 0.8, flip: true }), 'ridge/side-c-snow': one(hut, { k: 0.8 }), 'ridge/empty-a-snow': one(hut), 'ridge/empty-b-snow': one(lodge), 'ridge/shed-snow': one(barn, { k: 0.66 }),
  'ridge/ruin-b-snow': one('street-ruin-b-snow'),
  'ridge/row-a-snow': row(cottage, lodge, hut), 'ridge/row-b-snow': row(lodge, hut, lodge), 'ridge/back-a-snow': back(cottage, lodge, hut), 'ridge/back-b-snow': back(lodge, cottage, lodge),
};

/** 空屋：圖前面多長一叢一叢的芒草和蕨，蓋住門口，顏色也暗一點。遠遠看得出很久沒有人進出。雪地不長草 */
export const overgrown: Readonly<Record<string, readonly Piece[]>> = Object.fromEntries(['ridge', 'wood', 'wind', 'river', 'bay'].flatMap((region) => (['a', 'b'] as const).map((v) => {
  const code = `${region}/empty-${v}`, side = v === 'a' ? 1 : -1, tuft = (src: string, x: number, k: number, lift: number, flip = false): Piece => ({ src, x: x * side, k, lift, ...(flip ? { flip: true as const } : {}) });
  return [code, [...(code in drawn ? [{ src: `street-${code}` }] : borrowed[code]!), tuft('town-reed', -52, 1, 4), tuft('town-fern', 46, 1, 2), tuft('town-reed', 2, 0.9, -2, true), tuft('town-fern', -22, 0.7, -6)]];
})));

export const hasArt = (code: string): boolean => code in drawn || code in borrowed;
/** 單間的房子借了哪一張圖。暫借期間兩個代號可能是同一間，相鄰時也要錯開 */
export const faceOf = (code: string): string => { const p = borrowed[code]; return code in drawn || p?.length !== 1 ? code : p[0]!.src; };
/** 畫這些代號要先載入哪些圖 */
export const sourcesOf = (codes: Iterable<string>): string[] => [...new Set([...codes].flatMap((c) => (overgrown[c] ?? (c in drawn ? [{ src: `street-${c}` }] : borrowed[c] ?? [])).map((p) => p.src)))];
/** 登記成地圖立牌，跟著地區的圖包走 */
export const streetSheets: Record<string, Sheet> = {
  [long]: { url: houseA, scale: 0.157, foot: 0.985 },
  'street-ruin-a': { url: ruinA, scale: 0.5 }, 'street-ruin-b': { url: ruinB, scale: 0.5 }, 'street-ruin-b-snow': { url: ruinSnow, scale: 0.5 },
  [cottage]: { url: snowCottage, scale: 0.46, chimney: [27, 125] }, [hut]: { url: snowHut, scale: 0.46 }, [lodge]: { url: snowLodge, scale: 0.45 },
  ...Object.fromEntries(Object.entries(drawn).map(([code, { url, foot, scale }]) => [`street-${code}`, { url, foot, scale }])),
};
