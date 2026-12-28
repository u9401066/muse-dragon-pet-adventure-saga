/** 畫面要問天氣，都從這裡問：時間、故事和除錯開關一次帶齊，雨絲、河水、水聲和小天空才不會各說各話（docs/sky.md） */
import { stillAt, weatherAt, type Pin, type Weather, type When } from '../../../src/engine/weather.ts';
import type { Sun } from './sun.ts';

export type Clock = Pick<Sun, 'term' | 'now' | 'day' | 'mode' | 'weather'> & { story?: readonly Pin[] };

const everywhere = [{ name: '全圖', at: [0, 0] as [number, number], r: Infinity }];
/** 除錯用：整張地圖固定成一種，蓋過故事 */
const forced: Record<NonNullable<Sun['weather']>, readonly Pin[]> = {
  rain: [{ id: 'debug-rain', where: everywhere, rain: 'some' }],
  dry: [{ id: 'debug-dry', where: everywhere, rain: 'none' }],
  still: [{ id: 'debug-still', where: everywhere, rain: 'none', still: true }],
};
const none: readonly Pin[] = [];
export const pinsOn = (c: Clock): readonly Pin[] => (c.weather ? forced[c.weather] : c.story ?? none);
export const timeOf = (c: Clock): When => ({ hour: c.now, day: c.day, term: c.term, mode: c.mode });

/** 王國地圖上的一點現在是什麼天氣 */
export const skyAt = (c: Clock, x: number, y: number): Weather => weatherAt(timeOf(c), x, y, pinsOn(c));
/** 只問停住了沒有。水面一格一格問，不必整份算 */
export const stopped = (c: Clock, x: number, y: number): boolean => stillAt(pinsOn(c), x, y);
