/** 畫面要問天氣，都從這裡問：時間、故事和除錯開關一次帶齊，雨絲、河水、水聲和小天空才不會各說各話（docs/sky.md） */
import { snowCover } from '../../../src/engine/landform/snow.ts';
import { lyingAt, snowTerm, sourceAt, stillAt, weatherAt, weatherMix, type Layer, type Pin, type Term, type Weather, type When } from '../../../src/engine/weather.ts';
import type { Sun } from './sun.ts';

export type Clock = Pick<Sun, 'term' | 'now' | 'day' | 'mode' | 'weather'> & { story?: readonly Pin[]; /** 換天氣的途中才有（sun.ts「tell」） */ layers?: readonly Layer[] | null };

const everywhere = [{ name: '全圖', at: [0, 0] as [number, number], r: Infinity }];
/** 除錯用：整張地圖固定成一種，蓋過故事 */
const forced: Record<NonNullable<Sun['weather']>, readonly Pin[]> = {
  rain: [{ id: 'debug-rain', where: everywhere, rain: 'some' }],
  dry: [{ id: 'debug-dry', where: everywhere, rain: 'none' }],
  still: [{ id: 'debug-still', where: everywhere, rain: 'none', still: true }],
  fog: [{ id: 'debug-fog', where: everywhere, rain: 'none', fog: 'thick' }],
  snow: [{ id: 'debug-snow', where: everywhere, rain: 'none', fog: 'none', snow: true }],
  wind: [{ id: 'debug-wind', where: everywhere, rain: 'none', fog: 'none', wind: 'strong' }],
};
/** 網址上寫的是不是這幾種 */
export const isForced = (name: string | null): name is keyof typeof forced => !!name && name in forced;
const none: readonly Pin[] = [];
export const pinsOn = (c: Pick<Clock, 'weather' | 'story'>): readonly Pin[] => (c.weather ? forced[c.weather] : c.story ?? none);
export const timeOf = (c: Clock): When => ({ hour: c.now, day: c.day, term: c.term, mode: c.mode });

/** 正在從一份天氣換成另一份。除錯固定的那一種不換 */
const turning = (c: Clock): readonly Layer[] | null => (c.weather ? null : c.layers ?? null);

/** 王國地圖上的一點現在是什麼天氣 */
export function skyAt(c: Clock, x: number, y: number): Weather { const layers = turning(c); return layers ? weatherMix(timeOf(c), x, y, layers) : weatherAt(timeOf(c), x, y, pinsOn(c)); }
/** 河源現在的樣子，給河水用。和雨絲同一份，換天氣時也一起慢慢換 */
export function sourceOn(c: Clock, path: Parameters<typeof sourceAt>[1], down: number): ReturnType<typeof sourceAt> {
  const t = timeOf(c), layers = turning(c);
  if (!layers) return sourceAt(t, path, down, pinsOn(c));
  let rain = 0, strength = 0, age = -Infinity;
  for (const { story, w } of layers) { const s = sourceAt(t, path, down, story); rain += w * s.rain; strength += w * s.strength; ({ age } = s); }
  return { rain, strength, age };
}
/** 只問停住了沒有。水面一格一格問，不必整份算 */
export const stopped = (c: Clock, x: number, y: number): boolean => stillAt(pinsOn(c), x, y);
/** 故事說這裡積了多少雪，0 到 1 */
export const lyingOn = (c: Clock, x: number, y: number): number => lyingAt(pinsOn(c), x, y);
/** 山上現在照哪一季的雪線 */
export const whiteOn = (c: Pick<Clock, 'term' | 'weather' | 'story'>): Term => snowTerm(c.term, pinsOn(c));
/** 這一點、這個高度積了幾成雪：季節和故事都算進去 */
export const snowOn = (c: Clock, x: number, y: number, z: number): number => snowCover(x, y, z, whiteOn(c), lyingOn(c, x, y));
/** 故事改了地面的哪裡：積雪和水。同一個字串就是地面沒有變，不必重畫 */
export const laidOn = (c: Pick<Clock, 'term' | 'weather' | 'story'>): string => [whiteOn(c) === (c.term ?? 'first') ? '' : 'white', ...new Set(pinsOn(c).flatMap((p) => (p.lying || p.water ? p.where.map(({ at, r }) => [p.lying ? 'snow' : '', p.water ?? '', ...at, r].join()) : [])))].join(';');
