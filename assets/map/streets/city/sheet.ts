/** 街景立牌。tiles 是佔地格數，size 為原圖寬高，foot 是中央落點的高度比例。
 * windows 是距離落點向右與向上的地圖像素數。翻面時將第一個數取反。
 * door 為門楣及門檻的原圖 y 座標，僅供比例檢查。 */
import front_a from './front-a.webp';
import front_b from './front-b.webp';
import front_c from './front-c.webp';
import front_d from './front-d.webp';
import side_a from './side-a.webp';
import side_b from './side-b.webp';
import empty_a from './empty-a.webp';
import empty_b from './empty-b.webp';
import shed from './shed.webp';
import alley from './alley.webp';
import row_a from './row-a.webp';
import row_b from './row-b.webp';
import back_a from './back-a.webp';
import back_b from './back-b.webp';
import wall_a from './wall-a.webp';
import wall_b from './wall-b.webp';
import field_a from './field-a.webp';
import field_b from './field-b.webp';
import field_c from './field-c.webp';
import far from './far.webp';

export const city = [
  { url: front_a, id: "front-a", tiles: [3,2], size: [288,284], foot: 1, scale: 0.5, windows: [[1,103],[-36,45],[36,45]], door: [152,274] },
  { url: front_b, id: "front-b", tiles: [3,2], size: [288,322], foot: 1, scale: 0.5, windows: [[-34,110],[1,111],[38,111],[-38,45],[36,45]], door: [189,311] },
  { url: front_c, id: "front-c", tiles: [3,2], size: [288,385], foot: 1, scale: 0.5, windows: [[2,152],[-20,106],[2,107],[22,106]], door: [257,379] },
  { url: front_d, id: "front-d", tiles: [3,2], size: [288,235], foot: 1, scale: 0.5, windows: [[-37,51],[-3,51]], door: [103,225] },
  { url: side_a, id: "side-a", tiles: [2,3], size: [192,312], foot: 1, scale: 0.5, windows: [[-30,96],[-12,96],[-22,133],[14,95],[26,90]], door: [182,304] },
  { url: side_b, id: "side-b", tiles: [2,3], size: [192,304], foot: 1, scale: 0.5, windows: [[-15,97],[15,84]], door: [173,295] },
  { url: empty_a, id: "empty-a", tiles: [3,2], size: [288,317], foot: 1, scale: 0.5, windows: [[-26,102],[27,104]], door: [186,308] },
  { url: empty_b, id: "empty-b", tiles: [3,2], size: [288,253], foot: 1, scale: 0.5, windows: [[-39,52],[35,52]], door: [113,235] },
  { url: shed, id: "shed", tiles: [2,2], size: [192,177], foot: 1, scale: 0.5, windows: [] },
  { url: alley, id: "alley", tiles: [2,2], size: [192,244], foot: 1, scale: 0.5, windows: [[-42,98],[41,96]] },
  { url: row_a, id: "row-a", tiles: [6,2], size: [576,350], foot: 1, scale: 0.5, windows: [[-99,108],[12,116],[96,90],[-50,58]], door: [212,334] },
  { url: row_b, id: "row-b", tiles: [6,2], size: [576,305], foot: 1, scale: 0.5, windows: [[-127,99],[-97,101],[-63,102],[-7,111],[76,87],[96,87],[46,47],[127,52]], door: [174,296] },
  { url: back_a, id: "back-a", tiles: [8,2], size: [768,168], foot: 1, scale: 0.5, windows: [[-148,21],[-52,26],[59,22],[161,23]] },
  { url: back_b, id: "back-b", tiles: [8,2], size: [768,148], foot: 1, scale: 0.5, windows: [[-157,15],[-84,20],[-3,17],[78,17],[161,20]] },
  { url: wall_a, id: "wall-a", tiles: [3,1], size: [288,126], foot: 1, scale: 0.5, windows: [] },
  { url: wall_b, id: "wall-b", tiles: [3,1], size: [288,126], foot: 1, scale: 0.5, windows: [] },
  { url: field_a, id: "field-a", tiles: [4,3], size: [384,288], foot: 1, scale: 0.5, windows: [] },
  { url: field_b, id: "field-b", tiles: [4,3], size: [384,288], foot: 1, scale: 0.5, windows: [] },
  { url: field_c, id: "field-c", tiles: [4,3], size: [384,288], foot: 1, scale: 0.5, windows: [] },
  { url: far, id: "far", tiles: [12,3], size: [1152,168], foot: 1, scale: 0.5, windows: [] },
] as const;
