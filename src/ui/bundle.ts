/** 圖片與語音分開管理。試玩單檔與普通網址沿用原值。 */
import { media } from '../../assets/runtime/media.ts';

export const urlNow = (src: string): string | undefined => media.urlNow(src);
export const urlOf = (src: string): Promise<string> => media.urlOf(src);
