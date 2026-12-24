/** 產生離線校樣，直接讀取正式圖與候選檔，不寫入存檔。 */
import { partyArt } from './party.ts';
import { itemFileSchema } from '../../src/content/schema.ts';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '../..');
const assets: Record<string, string> = {};
async function embed(path: string) {
  const raw = await Bun.file(resolve(root, 'assets', path)).arrayBuffer();
  assets[path] = 'data:image/webp;base64,' + Buffer.from(raw).toString('base64');
}
for (const id of Object.keys(partyArt.actors))
  for (const suffix of ['', '-side', '-back']) await embed('map/' + id + suffix + '.webp');
await embed('map/ground-grass.webp');
const items = [];
for (const path of ['src/content/gear', 'src/content/items', 'assets/items/catalog/gear', 'assets/items/catalog/goods']) {
  const file = itemFileSchema.parse(await Bun.file(resolve(root, path + '.json')).json());
  for (const item of file.items) {
    if (!item.art || !existsSync(resolve(root, 'assets', item.art))) continue;
    await embed(item.art);
    items.push({ ...item, draft: path.startsWith('assets/') });
  }
}
const template = await Bun.file(resolve(import.meta.dir, 'party.template.html')).text();
const data = JSON.stringify({ ...partyArt, items, assets }).replaceAll('<', '\\u003c');
await Bun.write(resolve(root, 'dist/party.html'), template.replace('/*DATA*/', () => data));
console.log('已輸出 dist/party.html，共 ' + items.length + ' 件。');
