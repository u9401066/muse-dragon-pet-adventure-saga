/** 街景立牌。tiles 是佔地格數，size 為原圖寬高，foot 是中央落點的高度比例。
 * windows 是距離落點向右與向上的地圖像素數。翻面時將第一個數取反。
 * door 為門楣及門檻的原圖 y 座標，僅供比例檢查。 */
import folk_01 from './folk-01.webp';
import folk_02 from './folk-02.webp';
import folk_03 from './folk-03.webp';
import folk_04 from './folk-04.webp';
import folk_05 from './folk-05.webp';
import folk_06 from './folk-06.webp';
import folk_07 from './folk-07.webp';
import folk_08 from './folk-08.webp';
import folk_09 from './folk-09.webp';
import folk_10 from './folk-10.webp';
import folk_11 from './folk-11.webp';
import folk_12 from './folk-12.webp';

export const common = [
  { url: folk_01, id: "folk-01", tiles: [2,1], size: [192,111], foot: 1, scale: 0.5, windows: [] },
  { url: folk_02, id: "folk-02", tiles: [2,1], size: [192,109], foot: 1, scale: 0.5, windows: [] },
  { url: folk_03, id: "folk-03", tiles: [2,1], size: [192,114], foot: 1, scale: 0.5, windows: [] },
  { url: folk_04, id: "folk-04", tiles: [2,1], size: [192,103], foot: 1, scale: 0.5, windows: [] },
  { url: folk_05, id: "folk-05", tiles: [2,1], size: [192,106], foot: 1, scale: 0.5, windows: [] },
  { url: folk_06, id: "folk-06", tiles: [2,1], size: [192,108], foot: 1, scale: 0.5, windows: [] },
  { url: folk_07, id: "folk-07", tiles: [2,1], size: [192,101], foot: 1, scale: 0.5, windows: [] },
  { url: folk_08, id: "folk-08", tiles: [2,1], size: [192,108], foot: 1, scale: 0.5, windows: [] },
  { url: folk_09, id: "folk-09", tiles: [2,1], size: [192,106], foot: 1, scale: 0.5, windows: [] },
  { url: folk_10, id: "folk-10", tiles: [2,1], size: [192,95], foot: 1, scale: 0.5, windows: [] },
  { url: folk_11, id: "folk-11", tiles: [2,1], size: [192,112], foot: 1, scale: 0.5, windows: [] },
  { url: folk_12, id: "folk-12", tiles: [2,1], size: [192,108], foot: 1, scale: 0.5, windows: [] },
] as const;
