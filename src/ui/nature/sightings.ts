import { seasons, type Term } from '../../../assets/map/daylight/calendar.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { PART_NAME, partOf, type Part } from '../../engine/heavens.ts';
import type { Book } from '../../save/book.ts';
import { kingdom } from '../content.ts';

export const animals = {
  muntjac: '山羌', mikado: '帝雉', magpie: '臺灣藍鵲', egret: '小白鷺',
  dipper: '河烏', kingfisher: '翠鳥', 'night-heron': '黑冠麻鷺', 'leopard-cat': '石虎',
};
export type Animal = keyof typeof animals;
// 另四種鳥的王國俗名等劇本定稿，暫時用外觀稱呼。圖鑑正文再說明臺灣名稱。
const local:Partial<Record<Animal,string>> = {
  muntjac:'小吠鹿', mikado:'霧王雉', 'leopard-cat':'林邊貓', 'night-heron':'木頭爵士',
};
const sketch = {magpie:'長尾巴的藍鳥', egret:'白色的長腿鳥', dipper:'溪邊的褐色小鳥', kingfisher:'藍背橘肚的小鳥'};
export const animalName = (key:Animal) => local[key] ?? (key in sketch ? sketch[key as keyof typeof sketch] : animals[key]);
export type Sighting = { key: Animal; season: Term; part: Part; at: [number, number] };

const known = (key: string): key is Animal => Object.hasOwn(animals, key);
const onMap = (x: number, y: number) => x >= 0 && x < kingdom.size[0] && y >= 0 && y < kingdom.size[1];

function read(flag: string): Sighting | undefined {
  const [, key, season, part, x, y] = /^wild:([a-z-]+):([a-z]+):([a-z]+):(\d{1,4}\.\d{3}):(\d{1,4}\.\d{3})$/.exec(flag) ?? [];
  if (!key || !known(key) || !season || !Object.hasOwn(seasons, season) ||
      !part || !Object.hasOwn(PART_NAME, part) || !onMap(Number(x), Number(y))) return;
  return { key, season: season as Term, part: part as Part, at: [Number(x), Number(y)] };
}

/** 只保留每種動物初見的一筆，新近看見的排在前頭。舊的路牌、地景旗標仍只算走訪線索。 */
export function sightings(flags: readonly string[]): Sighting[] {
  const first = new Map<Animal, Sighting>();
  for (const flag of flags) {
    if (!flag.startsWith('wild:')) continue;
    const seen = read(flag);
    if (seen && !first.has(seen.key)) first.set(seen.key, seen);
  }
  return [...first.values()].reverse();
}

/** 和路牌一樣走既有的旗標存檔。只記王國裡的格子與天色，不寫裝置的時間或位置。 */
export function firstSight(book: Book, key: string, x: number, y: number) {
  if (!known(key) || !sun.term || !onMap(x, y)) return;
  const prefix = `wild:${key}:`;
  if (book.save.progress.flags.some(f => f.startsWith(prefix) && read(f))) return;
  const flag = `${prefix}${sun.term}:${partOf(sun.now)}:${x.toFixed(3)}:${y.toFixed(3)}`;
  if (!book.act({ type: 'flag', flag }).refused) return animalName(key);
}
