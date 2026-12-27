import { existsSync, readFileSync } from 'node:fs';

/** 只查這次變更的城鎮。全圖、跨區資料或已刪除的檔案由 bun run quests 總檢。 */
export async function checkChanged(paths: readonly string[]) {
  const ids = new Set<string>();
  for (const path of paths) {
    if (!/^src\/content\/(maps|traces|quests)\/[^/]+\.json$/.test(path) || !existsSync(path)) continue;
    if (path.startsWith('src/content/maps/kingdom')) continue;
    const data = JSON.parse(readFileSync(path, 'utf8'));
    const id = path.startsWith('src/content/maps/') ? data.id : data.zone;
    if (typeof id === 'string') ids.add(id);
  }
  if (!ids.size) return;
  const { loadWorld, checkPlaces } = await import('../../../scripts/check-quests.ts');
  const world = loadWorld();
  let scenes = 0;
  const errors: string[] = [];
  for (const id of ids) {
    const result = checkPlaces(world, id);
    if (!result.scenes) errors.push('找不到地區 ' + id);
    scenes += result.scenes;
    for (const issue of result.problems) errors.push(issue.where + '　' + issue.what);
  }
  console.log('通道自檢涵蓋 ' + ids.size + ' 個地區、' + scenes + ' 種場面');
  if (errors.length) throw new Error(errors.join('\n'));
}
