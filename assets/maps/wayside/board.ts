/** 把小動物的圖裱在木牌上，避免把蟹、蛙直接畫得跟人一樣高。 */
const K = 4, W = 66, H = 60;
/** 木牌連腳的高度，公尺 */
export const BOARD = 1.9;
/** 道路巡檢用裝裱後的外框，不用畫紙的長寬比。 */
export const BOARD_ASPECT = W / H;

export function boardOf(pic: HTMLImageElement): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = W * K; el.height = H * K;
  const g = el.getContext('2d')!;
  g.scale(K, K);
  const box = (fill: string, x: number, y: number, w: number, h: number) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
  for (const x of [11, 50]) { box('#3f291d', x, 11, 6, 47); box('#966234', x + 1, 12, 3, 45); }
  box('#442516', 2, 3, 62, 48); box('#a57240', 3, 4, 60, 45); box('#ecd4a1', 6, 6, 54, 41);
  g.imageSmoothingQuality = 'high';
  const width = Math.min(50, 41 * pic.naturalWidth / pic.naturalHeight);
  g.drawImage(pic, (W - width) / 2, 6, width, width * pic.naturalHeight / pic.naturalWidth);
  box('#452c19', 0, 0, 66, 5); box('#ca9b5a', 1, 0, 64, 2);
  return el;
}
