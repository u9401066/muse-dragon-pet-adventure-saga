/** 在專案根目錄跑 bun run content，再執行本檔。分開列出畫稿缺口與試玩版分包預算。 */
import { resolve } from 'node:path';
import { artPacks } from '../../../scripts/art-packs.ts';
import { packsOf } from '../../../scripts/list-content.ts';
import { ITEM, NPC, PORTRAIT, SCENE, TRACE } from '../../../src/ui/art-list.ts';

const root = resolve(import.meta.dir, '../../..');
const docs = (file: string) => Bun.file(resolve(root, 'docs', file + '.md')).text();
const scenes = [...(await docs('scene-list')).matchAll(/^\| `([^\x60]+--[^\x60]+)`[^|]*\| ([^|]+?) \|/gm)];
const trace = [...(await docs('trace-art-list')).matchAll(/^\| \d+ \| `([a-z0-9-]+)`/gm)];
const gear = [...(await docs('gear-art-list')).matchAll(/^\| `([a-z0-9-]+)` \| [^|]+ \| ([^|]+) \|/gm)];
const cast = 'noah dolly theo malu toby wendy sam mindy peter joseph sophie kober'.split(' ');
const strict = process.argv.includes('--complete');
let failed = false;
function check(title: string, ids: string[], index: Readonly<Record<string, string>>, required = true) {
  const unique = [...new Set(ids)];
  const missing = unique.filter(id => !index[id] || !Bun.file(index[id]!).size);
  console.log(title, unique.length - missing.length, '/', unique.length, process.argv.includes('--list') ? missing.join(' ') : '');
  if (required && strict && (!unique.length || missing.length)) failed = true;
}
const main = scenes.filter(s => /^(ch-|m\d)/.test(s[1]!));
check('主線章回頁', main.filter(s => s[2] === '章回頁').map(s => s[1]!), SCENE);
check('主線轉折與結局', main.filter(s => s[2] !== '章回頁').map(s => s[1]!), SCENE, false);
check('其他劇情插圖', scenes.filter(s => !main.includes(s)).map(s => s[1]!), SCENE, false);
check('回訪物件', trace.map(t => t[1]!), TRACE);
check('本批人物立繪', cast.map(id => id + '-neutral'), PORTRAIT);
check('本批人物三向', cast.flatMap(id => [id, id + '-side', id + '-back']), NPC);
check('新裝備', gear.map(g => g[1]!), ITEM);
const seen = new Map<string, string>();
for (const [, id, slot] of gear) {
  const file = ITEM[id!];
  if (!file) continue;
  const bytes = Buffer.from(await Bun.file(file).arrayBuffer());
  const big = ['劍', '盾', '披風', '鈴', '飾品', '額飾'].includes(slot!);
  const side = big ? 512 : 256;
  const hash = new Bun.CryptoHasher('sha256').update(bytes).digest('hex');
  // 本批用 ImageMagick 輸出的有損 WebP，透明通道另存 ALPH。
  if (bytes.toString('ascii', 12, 16) !== 'VP8X' || !(bytes[20]! & 16) ||
      bytes.readUIntLE(24, 3) + 1 !== side || bytes.readUIntLE(27, 3) + 1 !== side ||
      bytes.length > (big ? 80000 : 25000) || seen.has(hash)) {
    console.error('請核對裝備規格或重圖', id, seen.get(hash) ?? '');
    failed = true;
  }
  seen.set(hash, id!);
}
const art = artPacks(), packed = new Set(Object.values(art).flat());
const media = resolve(root, 'assets');
const loose = [...new Bun.Glob('**/*.{webp,mp3}').scanSync(media)].filter(f =>
  !/^(ref|maps\/(stamps|kingdom))\//.test(f) && !packed.has(resolve(media, f)));
const groups = Object.keys(art).length, content = Object.keys(packsOf()).length;
const count = groups + content + loose.length;
console.log('單檔', loose.length, '圖音包', groups, '內容包', content, '保守計數', count, '可再加', 479 - count);
if (count >= 480 || failed) process.exitCode = 1;
