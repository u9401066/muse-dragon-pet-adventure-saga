// 只供開發驗收。使用遊戲自己的選圖、安心顯示及疊字元件，不把試閱頁打包進遊戲。
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { originalAllowed } from '../../gentle/scenes.ts';
import { setGentle } from '../../gentle/mode.ts';
import { taleArt } from '../../../src/ui/art.ts';
import { Plate } from '../../../src/ui/Plate.tsx';

const paths = process.argv.slice(2);
assert(paths.length && new Set(paths).size === paths.length, '請指定不重複的劇情插圖路徑');
const frames = [];
for (const file of paths) {
  const match = /^assets\/scenes\/([a-z0-9-]+)--([a-z0-9-]+)\.webp$/.exec(file);
  assert(match, file);
  const [, chapter, at] = match;
  const source = ['quests', 'story', 'roads'].map(dir => `src/content/${dir}/${chapter}.json`).find(existsSync);
  assert(source, '缺劇本 '+file);
  const node = JSON.parse(readFileSync(source, 'utf8')).nodes[at!];
  assert(node, '缺節點 '+file);
  setGentle(false);
  const src = taleArt(chapter!, at!);
  assert(src === resolve(file), '未接上指定原圖 '+file);
  setGentle(true);
  const gentle = taleArt(chapter!, at!);
  assert.equal(gentle === src, originalAllowed(chapter+'--'+at), '安心顯示選圖不符 '+file);
  for (const url of new Set([src, gentle])) {
    if (!url) continue; // 安心顯示尚未核定替代圖時採純文字。
    assert(existsSync(url), '缺圖 '+url);
    const html = renderToStaticMarkup(createElement(Plate, { src: url }));
    assert(html.includes(`src="${url}"`), '圖框未接上 '+file);
    const ink = html.includes('<svg');
    if (url !== src) assert(!ink, '安心遠景誤用原圖疊字 '+file);
    frames.push({ file, url, html, ink, told: ['line','narration'].includes(node.type) });
  }
}
const test = Bun.spawnSync(['node', import.meta.dir+'/plates.cjs'], {
  stdin: Buffer.from(JSON.stringify(frames)), stdout:'inherit', stderr:'inherit',
});
if (!test.success) process.exit(1);
console.log('原圖', paths.length, '張，另測安心替代圖', frames.length-paths.length, '次');
