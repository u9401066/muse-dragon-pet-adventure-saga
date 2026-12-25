/** 在專案根目錄執行 bun assets/ref/item-staging/install.ts。先套用物品分包，避免試玩頁超出檔案數上限。 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const read = (file: string) => readFileSync(file, 'utf8');
if (!read('scripts/art-packs.ts').includes('goods-') || !existsSync('assets/items/icons/ItemIcon.tsx')) {
  throw new Error('請先依 assets/items/icons/README.md 套用物品分包。');
}
const files = ['items', 'goods/g3-3', 'goods/g5-2', 'goods/g5-3'].map(id => 'src/content/' + id + '.json');
const updates = files.map(file => ({ file, text: read(file) }));
const manifest = 'assets/MANIFEST.md', original = read(manifest);
const added: string[] = [];
const rows = read(import.meta.dir + '/MANIFEST.md').trim().split('\n');
if (rows.length !== 22) throw new Error('應有十三件材料和九份當地食物。');
const copies = rows.map(row => {
  const [, path, id] = /^\| `(items\/item-([a-z0-9-]+)\.webp)`/.exec(row)!;
  const src = import.meta.dir + '/item-' + id + '.webp', dest = 'assets/' + path;
  const hash = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
  if (!row.includes(hash(src)) || (existsSync(dest) && hash(src) !== hash(dest))) throw new Error('圖檔內容不符：' + src);
  const found = updates.find(u => u.text.includes('"id": "' + id + '"'));
  if (!found) throw new Error('找不到物品：' + id);
  const item = JSON.parse(found.text).items.find((i: { id: string }) => i.id === id);
  if (item.art && item.art !== path) throw new Error('物品已另有圖片：' + id);
  if (!item.art) {
    const mark = '"id": "' + id + '",';
    found.text = found.text.replace(mark, mark + (found.file.endsWith('/items.json') ? ' ' : '\n      ') + '"art": "' + path + '",');
  }
  if (!original.includes('`' + path + '`')) added.push(row);
  return { src, dest };
});
for (const { src, dest } of copies) if (!existsSync(dest)) copyFileSync(src, dest);
for (const { file, text } of updates) if (text !== read(file)) writeFileSync(file, text);
if (added.length) writeFileSync(manifest, original.trimEnd() + '\n' + added.join('\n') + '\n');
execFileSync('bun', ['run', 'content'], { stdio: 'inherit' });
