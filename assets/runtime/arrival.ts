/** 地區圖包依檔名排序。只預備一張主線圖、兩位人物的普通立繪，其餘由對話的下一句決定。
 * 先選定再過濾已讀名單，重訪就不會繼續把整區的圖載完。 */
export function arrivalImages(files: readonly string[]) {
  const first = files.find(src => /(?:^|\/)scenes\/ch-/.test(src));
  const faces = files.filter(src => /(?:^|\/)portraits\/[^/]+-neutral\.webp(?:[?#]|$)/.test(src)).slice(0, 2);
  return first ? [first, ...faces] : faces;
}
