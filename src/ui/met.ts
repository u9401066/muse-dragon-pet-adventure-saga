/** 認識希爾薇和小龍了沒有。還沒遇見以前，哪一個畫面都不能先畫出她們、提到她們 */
import { levelOf, STAGE_NAME } from '../engine/growth.ts';
import { dragonSpeaks } from '../engine/ponder.ts';
import { unmet } from '../engine/quest.ts';
import type { SaveData } from '../save/types.ts';
import { homeZone, zones } from './content.ts';

/** 還沒有旅伴。去過城外的舊存檔早就認識了，不會退回來 */
export const metNoOne = (p: SaveData['progress']): boolean => unmet(homeZone, p, zones);
/** 小龍在不在身邊：遇見了、孵出來了，也沒有離隊 */
export const dragonBeside = ({ progress, dragon }: SaveData): boolean => dragon.stage !== 'egg' && !metNoOne(progress) && dragonSpeaks(progress);
/** 這一本玩到多大了：看小龍長到哪裡；還沒遇見牠就不說 */
export const JUST = '才剛翻開';
export const farOf = ({ progress, dragon }: SaveData): string => metNoOne(progress) ? JUST : `${STAGE_NAME[dragon.stage]} ${levelOf(dragon.xp)} 級`;
