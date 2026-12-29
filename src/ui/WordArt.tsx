import { ITEM, STATION } from './art-list.ts';
import { taleArt } from './art.ts';
import { Plate } from './Plate.tsx';
import reef from '../../assets/map/span080/forks/black-reef.webp';

/** 只納入逐張看過的圖，安心模式仍需套用原場景的替代規則。 */
const illustrations: Partial<Record<string, [string | undefined, string]>> = {
  get 棧橋(): [string | undefined, string] { return [taleArt('ch-g3-harbor-bowl', 't01'), '碼頭邊的棧橋從岸邊伸向水面']; },
  礁石: [reef, '黑色礁石露出水面，旁邊泛起浪花'],
  茶亭: [STATION['free-tea'], '木亭的屋簷下擺著茶壺和茶碗'],
  燈罩: [ITEM['old-lantern-nightlight'], '玻璃燈罩圍著燭火，外面有金屬框'],
};

export function WordArt({ word, small }: { word: string; small?: boolean }) {
  const art = Object.hasOwn(illustrations, word) ? illustrations[word] : undefined;
  if (!art?.[0]) return null;
  if (small) return <span className="word-thumb" role="img" aria-label={art[1]}><Plate src={art[0]} /></span>;
  return <figure><Plate src={art[0]} /><figcaption>{art[1]}</figcaption></figure>;
}
