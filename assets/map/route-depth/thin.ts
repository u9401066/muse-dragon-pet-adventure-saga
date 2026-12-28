/** 影子只有 56 像素高，不必為它再解一次整張原圖。這裡記著背景順手縮好的小圖，跟著原圖一起回收 */
export const thin = new WeakMap<object, ImageBitmap>();
/** 影子最多畫到兩百多像素高，備這麼高就夠 */
export const CAST = 240;
