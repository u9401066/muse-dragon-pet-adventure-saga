/**
 * 痕跡圖的尺寸。沒列的照一般立牌：128 px 是 1 公尺，腳底就是圖的底邊。
 * 這裡的圖以每格 96 px 繪製，縮放是 .5（docs/codex-tasks.md〈七井礦場：搬走的人留下的地方〉）。
 */
export const fits = {
  // 室內的湯碗寬約 27 像素。室外的小石圈與泥鞋各占一格。
  'judge-bowl': { scale: .17, foot: .97 },
  'warm-place': { scale: .16, foot: .97 },
  'ugly-soup': { scale: .16, foot: .97 },
  'cold-pot': { scale: .2, foot: .97 },
  'cat-pot': { scale: .2, foot: .97 },
  'wheat-crack': { scale: .2, foot: .97 },
  'grass-shoes': { scale: .15, foot: .97 },
  // 晾鞋架留在一格內。杯碗和盆栽用一格內的桌面，窗框掛信要容得下木夾。
  'shoe-rails': { scale: .23, foot: .97 },
  'joanna-sprout': { scale: .19, foot: .97 },
  'four-seeds': { scale: .17, foot: .97 },
  'covered-tea': { scale: .2, foot: .97 },
  'two-lids': { scale: .21, foot: .97 },
  'waiting-bowl': { scale: .16, foot: .97 },
  'luo-letter': { scale: .24, foot: .97 },
  'todays-milk': { scale: .16, foot: .97 },
  // 四十一株麥苗沿用同一張原圖供對話放大，留在原本 42 像素的輪印內。
  'wheat-ankle': { scale: 42 / 384, foot: .97 },
  // 石頭上的字由程式直排，單位是原圖像素
  'old-shaft': { scale: .5, foot: 176 / 178, words: { text: '一號坑', x: 161, y: 116, size: 14, down: 15 } },
  'old-hoist': { scale: .5, foot: 62 / 64 },
  'old-cart-track': { scale: .5, foot: 68 / 70 },
  'empty-lodge': { scale: .5, foot: 221 / 226 },
  'spoil-heap': { scale: .5, foot: 145 / 147 },
  // 坐的東西照人的比例：人約 54 px 高，凳面到膝蓋。照一般立牌會比人還高
  stool: { scale: .13, foot: .97 },
  'stool-blanket': { scale: .15, foot: .97 },
  'stool-bowl': { scale: .14, foot: .97 },
  'stools-teapot': { scale: .15, foot: .97 },
};
