/**
 * 種一塊地（docs/plots.md）。長大只看種下以後又答過幾題，不看日期：幾天沒來，它就停在原來的樣子，不會枯。
 * 純函式，不碰畫面。
 */
import type { Crop, Item, Plot, ZoneObject } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';

type Progress = SaveData['progress'];
/** 冒險到現在一共答過幾題，只增不減 */
export const answeredOf = (p: Pick<Progress, 'subjects'>): number => Object.values(p.subjects).reduce((n, s) => n + s.answered, 0);
export const RIPE = 3, YIELD = 3, THANKS = 5;
export type Growth = 0 | 1 | 2 | 3;
/** 0 剛種下、1 冒芽、2 長大、3 可以收 */
export const growthOf = (crop: Pick<Crop, 'steps'>, from: number, answered: number): Growth => crop.steps.filter((n) => answered - from >= n).length as Growth;
export const PLOT = 'my-plot';
export const cropItem = (id: string): string => `grown-${id}`;
/** 自己種的東西，也是能放進行囊的食物 */
export const foodOf = (c: Crop): Item => ({ id: cropItem(c.id), name: `自己種的${c.name}`, kind: 'food', price: 4, text: `${c.looks[3]}這是你自己種出來的。`, effect: c.food });
/** 地圖上的那一小塊地。有這種作物的圖就用，還沒有就用共用的 */
/** 這塊地用得到的每一張圖 */
export const plotSprites = (place: Plot, crops: readonly Crop[]): string[] => crops.filter((c) => place.crops.includes(c.id)).flatMap((c) => ([0, 1, 2, 3] as const).map((g) => plotObject(place, c, g).sprite));
export function plotObject(place: Plot, crop: Crop | undefined, grown: Growth): ZoneObject {
  return { id: PLOT, kind: 'clue', at: place.at, name: place.name, sprite: crop && grown ? `trace-plot-${crop.id}-${grown}|trace-plot-${grown}` : 'trace-plot-0', talk: [place.soil] };
}
