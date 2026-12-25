/** 對話立繪與小說頁插圖。圖放進資料夾後執行 bun run content 就會登記；沒有半身立繪的人物改用專屬小圖 */
import horse from '../../assets/foes/lost-courier-horse-restored.webp';
import cups from '../../assets/foes/tankard-imp-blank.webp';
import imp from '../../assets/foes/tankard-imp-restored.webp';
import { AVATARS } from './avatars.ts';
import { PORTRAIT, SCENE } from './art-list.ts';

/** 劇本用通用小人登場的人物（cast），在這裡對到他自己的立繪代號。清單見 docs/portrait-list.md */
export const PEOPLE: Readonly<Record<string, string>> = {
  湯瑪: 'thomas', 葛蘭: 'glenn', 巴特: 'bart', 芬恩: 'finn', 燭匠: 'clerk', 蘿絲: 'rose', 小布: 'boy', 米菈: 'mira',
  抱著書的女孩: 'book-girl', 坐窗邊的男孩: 'window-boy', 綁辮子的女孩: 'braid-girl',
  信使馬: 'lost-courier-horse-restored', 疊起來的錫杯: 'tankard-imp-blank', 酒杯小妖: 'tankard-imp-restored',
  瑪莎: 'martha', 漢克: 'hank', 安諾: 'anno', 蒂莉: 'tilly', 歐文: 'shipwright',
  葛妲: 'shepherd', 席恩: 'cian', 魯本: 'ruben', 妮莎: 'nisha', 艾克: 'ike', 阿石: 'cairn-man',
  托本: 'torben', 揹籃子的男人: 'torben', 艾妲: 'ada', 杜根: 'dugan', 沃恩: 'hunter',
  諾拉: 'apprentice', 賽勒斯: 'cyrus', 貝絲: 'bess', 墨婆婆: 'granny-ink', 奧提斯: 'otis', 蓓卡: 'becca', 柏恩: 'bern',
  哈洛: 'innkeeper', 老信使: 'old-courier', 多恩: 'dorn', 潔米: 'jamie', 佩拉: 'pella', 羅文: 'rowan', 老客人: 'benno', 瑪琳: 'marin',
  布蘭: 'bran', 茉莉: 'molly', 老師: 'teacher', 皮普: 'pip', 希爾薇: 'sylvie',
};
/** 在地圖上變成可交談對象的失名者也沿用本來的樣子。 */
const COMPANIONS: Readonly<Record<string, string>> = {
  'lost-courier-horse-restored': horse, 'tankard-imp-blank': cups, 'tankard-imp-restored': imp,
};
export const avatarOf = (code: string): string | undefined => AVATARS[code] ?? COMPANIONS[code];

/** 沒有這個表情時，依序改用相近的 */
const NEAR: Readonly<Record<string, readonly string[]>> = {
  smile: ['gentle', 'excited', 'moved'], gentle: ['smile', 'moved'], excited: ['smile', 'gentle'],
  sad: ['weary', 'moved'], surprised: ['moved'], determined: [], hungry: [], weary: ['sad'], exposed: ['weary', 'sad'],
};
/** code 為立繪代號 */
export const portraitOf = (code: string, expr = 'neutral'): string | undefined => {
  for (const e of [expr, ...(NEAR[expr] ?? []), 'neutral']) { const art = PORTRAIT[`${code}-${e}`]; if (art) return art; }
  return undefined;
};
/** 劇本裡的說話者 → 立繪代號。用通用小人登場的人一定要查名字，免得兩個人共用一張臉 */
export const faceOf = (speaker: string, cast?: Readonly<Record<string, string | undefined>>): string => { const name = cast?.[speaker]; return name ? PEOPLE[name] ?? '' : speaker; };

/** 劇情插圖：assets/scenes/<章節編號>--<節點>.webp。小說頁、閱讀、旁白與台詞都能放，沒有圖就只顯示文字 */
export const taleArt = (chapter: string, node: string): string | undefined => SCENE[`${chapter}--${node}`];
