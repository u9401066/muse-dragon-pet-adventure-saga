/**
 * 痕跡圖的尺寸。沒列的照一般立牌：128 px 是 1 公尺，腳底就是圖的底邊。
 * 這裡的圖以每格 96 px 繪製，縮放是 .5（docs/codex-tasks.md〈七井礦場：搬走的人留下的地方〉）。
 */
export const fits = {
  // 四十一株麥苗沿用同一張原圖供對話放大，留在原本 42 像素的輪印內。
  'wheat-ankle': { scale: 42 / 384, foot: .97 },
  // 石頭上的字由程式直排，單位是原圖像素
  'old-shaft': { scale: .5, foot: 176 / 178, words: { text: '一號坑', x: 161, y: 116, size: 14, down: 15 } },
  'old-hoist': { scale: .5, foot: 62 / 64 },
  'old-cart-track': { scale: .5, foot: 68 / 70 },
  'empty-lodge': { scale: .5, foot: 221 / 226 },
  'spoil-heap': { scale: .5, foot: 145 / 147 },
};
