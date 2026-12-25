/** 攤位跟著支線角色進出，不畫進可重用的地板。偏移量以地圖像素計，光線與遮擋交給場景。 */
export const stands: Readonly<Record<string, { x: number; y: number }>> = {
  'th-joan': { x: -12, y: -11 },
  'th-took': { x: 42, y: -13 },
  'md-thorne': { x: 33, y: -9 },
};
export const standKeys = Object.keys(stands).map(id => 'detail-' + id);
