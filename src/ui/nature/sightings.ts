import { seasons, type Term } from '../../../assets/map/daylight/calendar.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { PART_NAME, partOf, type Part } from '../../engine/heavens.ts';
import type { Book } from '../../save/book.ts';
import { kingdom } from '../content.ts';

export const animals = {
  'black-bear':'臺灣黑熊',
  'sika':'臺灣梅花鹿',
  'civet':'白鼻心',
  'farmland-frog':'諸羅樹蛙',
  'salamander':'臺灣山椒魚',
  'fish-owl':'黃魚鴞',
  'grey-faced-buzzard':'灰面鵟鷹',
  'nightjar':'南亞夜鷹',
  'swallow':'家燕',
  'tea-leafhopper':'小綠葉蟬',
  'honeybees':'蜜蜂',
  'dwarf-crow':'小紫斑蝶',
  'aquatic-firefly':'黃緣螢',
  'black-winged-firefly':'黑翅螢',
  'spoonbill':'黑面琵鷺',
  'fiddler':'臺灣旱招潮',
  'hermit-crabs':'寄居蟹',
  'oyster':'牡蠣',
  'anemones':'海葵',
  'milkfish':'虱目魚',
  'green-turtle':'綠蠵龜',
  'humpback-dolphin':'臺灣白海豚',
  muntjac: '山羌', mikado: '帝雉', magpie: '臺灣藍鵲', egret: '小白鷺',
  dipper: '河烏', kingfisher: '翠鳥', 'night-heron': '黑冠麻鷺', 'leopard-cat': '石虎',
};
export type Animal = keyof typeof animals;
// 初見與夥伴都用王國俗名，圖鑑內頁再對照臺灣名稱。
const local:Record<Animal,string> = {
  'black-bear':'月牙熊',
  'sika':'白花鹿',
  'civet':'白鼻客',
  'farmland-frog':'青衣鼓手',
  'salamander':'山泉客',
  'fish-owl':'溪谷貓頭鷹',
  'grey-faced-buzzard':'過境鷹',
  'nightjar':'石灘客',
  'swallow':'剪尾燕',
  'tea-leafhopper':'茶芽客',
  'honeybees':'採花娘',
  'dwarf-crow':'紫衣蝶',
  'aquatic-firefly':'水燈螢',
  'black-winged-firefly':'林燈螢',
  'spoonbill':'飯匙鳥',
  'fiddler':'揮手蟹',
  'hermit-crabs':'借屋蟹',
  'oyster':'石頭蚵',
  'anemones':'潮池花',
  'milkfish':'銀梭魚',
  'green-turtle':'青殼客',
  'humpback-dolphin':'白背豚',
  muntjac:'小吠鹿', mikado:'霧王雉', 'leopard-cat':'林邊貓', 'night-heron':'木頭爵士',
  magpie:'長尾一家', egret:'白鷺', dipper:'蹲蹲鳥', kingfisher:'藍箭鳥',
};
export const animalName = (key:Animal) => local[key];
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
