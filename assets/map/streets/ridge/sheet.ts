/** 街景立牌。tiles 是佔地格數，size 為原圖寬高，foot 是中央落點的高度比例。
 * windows 是距離落點向右與向上的地圖像素數。翻面時將第一個數取反。
 * door 為門楣及門檻的原圖 y 座標，僅供比例檢查。 */
import front_a from './front-a.webp';
import front_b from './front-b.webp';
import front_c from './front-c.webp';
import front_d from './front-d.webp';
import side_a from './side-a.webp';
import side_b from './side-b.webp';
import row_a from './row-a.webp';
import row_b from './row-b.webp';
import back_a from './back-a.webp';
import back_b from './back-b.webp';
import empty_a from './empty-a.webp';
import empty_b from './empty-b.webp';
import shed from './shed.webp';
import alley from './alley.webp';
import wall_a from './wall-a.webp';
import wall_b from './wall-b.webp';
import field_a from './field-a.webp';
import field_b from './field-b.webp';
import field_c from './field-c.webp';
import far from './far.webp';

export const ridge = [
  { url: front_a, id: "front-a", tiles: [3,2], size: [288,332], foot: 1, scale: 0.5, windows: [[-4,96],[12,96],[13,135]], door: [205,327] },
  { url: front_b, id: "front-b", tiles: [3,2], size: [288,323], foot: 1, scale: 0.5, windows: [[-26,114],[35,113]], door: [159,281] },
  { url: front_c, id: "front-c", tiles: [3,2], size: [288,382], foot: 1, scale: 0.5, windows: [[-3,137],[-3,91]], door: [255,377] },
  { url: front_d, id: "front-d", tiles: [3,2], size: [288,246], foot: 1, scale: 0.5, windows: [[-44,49],[-20,51],[0,51]], door: [113,235] },
  { url: side_a, id: "side-a", tiles: [2,3], size: [192,300], foot: 1, scale: 0.5, windows: [[-18,93],[19,68],[34,59]], door: [172,294] },
  { url: side_b, id: "side-b", tiles: [2,3], size: [192,308], foot: 1, scale: 0.5, windows: [[-17,101],[3,131],[27,93],[30,55]], door: [178,300] },
  { url: row_a, id: "row-a", tiles: [6,2], size: [576,341], foot: 1, scale: 0.5, windows: [[-101,97],[-37,104],[-5,115],[26,104],[93,91]], door: [206,328] },
  { url: row_b, id: "row-b", tiles: [6,2], size: [576,324], foot: 1, scale: 0.5, windows: [[-111,102],[-73,103],[-6,111],[66,85],[114,85]], door: [188,310] },
  { url: back_a, id: "back-a", tiles: [8,2], size: [768,177], foot: 1, scale: 0.5, windows: [[-161,20],[-51,24],[52,26],[154,25]] },
  { url: back_b, id: "back-b", tiles: [8,2], size: [768,133], foot: 1, scale: 0.5, windows: [[-168,15],[-88,14],[-1,13],[82,11],[170,16]] },
  { url: empty_a, id: "empty-a", tiles: [3,2], size: [288,287], foot: 1, scale: 0.5, windows: [[-27,93],[30,94]], door: [157,279] },
  { url: empty_b, id: "empty-b", tiles: [3,2], size: [288,244], foot: 1, scale: 0.5, windows: [[-35,44],[41,46]], door: [113,235] },
  { url: shed, id: "shed", tiles: [2,2], size: [192,166], foot: 1, scale: 0.5, windows: [] },
  { url: alley, id: "alley", tiles: [2,2], size: [192,233], foot: 1, scale: 0.5, windows: [[-26,79],[25,79]] },
  { url: wall_a, id: "wall-a", tiles: [3,1], size: [288,96], foot: 1, scale: 0.5, windows: [] },
  { url: wall_b, id: "wall-b", tiles: [3,1], size: [288,128], foot: 1, scale: 0.5, windows: [] },
  { url: field_a, id: "field-a", tiles: [4,3], size: [384,288], foot: 1, scale: 0.5, windows: [] },
  { url: field_b, id: "field-b", tiles: [4,3], size: [384,288], foot: 1, scale: 0.5, windows: [] },
  { url: field_c, id: "field-c", tiles: [4,3], size: [384,288], foot: 1, scale: 0.5, windows: [] },
  { url: far, id: "far", tiles: [12,3], size: [1152,206], foot: 1, scale: 0.5, windows: [] },
] as const;
