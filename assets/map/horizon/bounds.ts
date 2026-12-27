/** 先定場外延伸格數。讀入城鎮圖表時，遠景和地形都會用到這幾個常數；數字由規則層決定。 */
import { SKYLINE } from '../../../src/engine/streets.ts';
export { NORTH, SIDE, SKYLINE, SOUTH } from '../../../src/engine/streets.ts';
/** 地面往北實際畫幾格：遠山落腳處再往後兩格，霧帶變淡的地方才不會透出底色。更北的都在遠景後面，不必畫 */
export const BED = SKYLINE + 2;
