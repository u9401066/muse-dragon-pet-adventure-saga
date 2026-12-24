/** 本機交件驗收。bun run assets/items/catalog/check.ts [--list] */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { itemFileSchema, shopFileSchema, type Item } from '../../../src/content/schema.ts';

const root = resolve(import.meta.dir, '../../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');
const errors: string[] = [];
const official = new Map<string, Item>();
const ids = new Map<string, string>();
const names = new Map<string, string>();
const sold = new Set<string>();
const manifest = new Map<string, { size: number; sha: string }>();

for (const line of read('assets/MANIFEST.md').split('\n')) {
  const [, path, , , size, sha] = line.split('|').map(cell => cell.trim().replaceAll('`', ''));
  if (!path?.startsWith('items/item-')) continue;
  if (manifest.has(path)) errors.push(`${path} 在 MANIFEST 重複登記`);
  manifest.set(path, { size: Number(size), sha: sha ?? '' });
}

// Bun 只解析 WebP 的匯入位置。尚未交圖時也能核對圖示與試穿的登記。
Bun.plugin({
  name: 'catalog-art',
  setup(build) {
    build.onResolve({ filter: /\.webp$/ }, a => ({ path: resolve(a.resolveDir, a.path), namespace: 'art' }));
    build.onLoad({ filter: /.*/, namespace: 'art' }, a => ({ loader: 'object', exports: { default: a.path } }));
  },
});
const { iconOf } = await import('../../../src/ui/item-art.ts');
const { wardrobe } = await import('../../../src/ui/battle-art.ts');
const battle = new Map(wardrobe.map(g => [g.id, g.url]));

async function checkImage(path: string, file: string) {
  const bytes = readFileSync(file);
  const entry = manifest.get(path);
  if (!entry) errors.push(`${path} 未登記 MANIFEST`);
  else if (entry.size !== bytes.length || entry.sha !== createHash('sha256').update(bytes).digest('hex'))
    errors.push(`${path} 位元組數或 SHA-256 與 MANIFEST 不符`);
  if (bytes.length > 80 * 1024) errors.push(`${path} 超過 80 KB`);
  const meta = await new Bun.Image(bytes).metadata().catch(() => null);
  if (meta?.format !== 'webp' || meta.width !== 512 || meta.height !== 512) {
    errors.push(`${path} 必須是 512×512 WebP`);
    return;
  }
  // 有損 WebP 在 VP8X 旗標記錄透明通道，無損 VP8L 則在尺寸後一位。
  const chunk = bytes.toString('ascii', 12, 16);
  if (!(chunk === 'VP8X' && (bytes[20]! & 16)) && !(chunk === 'VP8L' && (bytes[24]! & 16)))
    errors.push(`${path} 缺透明通道`);
}

function unique(index: Map<string, string>, key: string, label: string) {
  const prior = index.get(key);
  if (prior) errors.push(`${label} 與 ${prior} 重複使用「${key}」`);
  index.set(key, label);
}

async function checkCatalog(path: string, scope: '正式' | '候選', group: '商品' | '裝備') {
  const candidate = scope === '候選';
  const data = JSON.parse(read(path));
  const result = itemFileSchema.safeParse(data);
  if (!result.success) {
    for (const issue of result.error.issues) errors.push(`${path} / ${issue.path.join('.')}　${issue.message}`);
    return;
  }
  const { items } = result.data;
  let drawn = 0, listed = 0, gifts = 0;
  for (const item of items) {
    const { id, kind, art, name, price } = item;
    const tag = `${path} / ${id}`;
    unique(ids, id, tag);
    unique(names, name.trim().normalize('NFKC'), tag);
    if ((kind === 'gear') !== (group === '裝備')) errors.push(`${tag} 放錯目錄，種類為 ${kind}`);
    if (!candidate) official.set(id, item);
    const expected = `items/item-${id}.webp`;
    const file = resolve(root, 'assets', expected);
    if (art !== undefined && art !== expected) errors.push(`${tag} 應使用 ${expected}`);
    const states = [];
    if (existsSync(file)) {
      await checkImage(expected, file);
      drawn++;
      states.push(art ? '已繪' : '待填 art');
    } else states.push('待繪');
    if (!candidate) {
      const icon = iconOf(item);
      if (icon.startsWith('data:')) states.push('待接圖示');
      else if (icon !== file) errors.push(`${tag} 圖示接錯檔案`);
      if (kind === 'gear') {
        if (!battle.has(id)) states.push('待接試穿');
        else if (battle.get(id) !== file) errors.push(`${tag} 試穿接錯檔案`);
      }
    }
    if (price === null) { gifts++; states.push('非賣品'); }
    else if (sold.has(id)) { listed++; states.push('已上架'); }
    else states.push('待上架');
    if (process.argv.includes('--list') || states.some(s => s.startsWith('待接') || s === '待填 art'))
      console.log(`  ${id} ${name}　${states.join('、')}`);
  }
  const total = items.length;
  console.log(`[${scope}${group}] 共 ${total} 件，已繪 ${drawn}，待繪 ${total - drawn}，已上架 ${listed}，待上架 ${total - listed - gifts}，非賣品 ${gifts}`);
}

const { shops } = shopFileSchema.parse(JSON.parse(read('src/content/shops.json')));
for (const shop of shops) {
  if (new Set(shop.stock).size !== shop.stock.length) errors.push(`${shop.name} 的貨單有重複品項`);
  for (const id of shop.stock) sold.add(id);
}
await checkCatalog('src/content/items.json', '正式', '商品');
await checkCatalog('src/content/gear.json', '正式', '裝備');
await checkCatalog('assets/items/catalog/goods.json', '候選', '商品');
await checkCatalog('assets/items/catalog/gear.json', '候選', '裝備');
for (const id of sold) {
  if (!official.has(id)) errors.push(`貨單中的 ${id} 尚未加入正式資料`);
  else if (official.get(id)!.price === null) errors.push(`貨單列出非賣品 ${id}`);
}
for (const error of errors) console.error(error);
if (errors.length) process.exitCode = 1;
