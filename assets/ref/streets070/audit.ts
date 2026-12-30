/** 從專案根目錄執行 bun assets/ref/streets070/audit.ts。僅檢查美術與接點，不改圖。 */
import assert from 'node:assert/strict';
import { city } from '../../map/streets/city/sheet.ts';
import { ridge } from '../../map/streets/ridge/sheet.ts';
import { common } from '../../map/streets/common/sheet.ts';
import { dimensions } from '../../../scripts/webp.ts';

const names = ['front-a', 'front-b', 'front-c', 'front-d', 'side-a', 'side-b', 'row-a', 'row-b',
  'back-a', 'back-b', 'empty-a', 'empty-b', 'shed', 'alley', 'wall-a', 'wall-b', 'field-a', 'field-b', 'field-c', 'far'];
const seen = new Set<string>();
const manifest = await Bun.file('assets/MANIFEST.md').text();
for (const [area, list] of Object.entries({ city, ridge, common })) {
  const expected = area === 'common' ? Array.from({ length: 12 }, (_, i) => 'folk-' + String(i + 1).padStart(2, '0')) : names;
  assert.deepEqual(list.map(item => item.id).sort(), [...expected].sort(), area);
  let bytes = 0, pixels = 0, lights = 0;
  for (const item of list) {
    const path = 'map/streets/' + area + '/' + item.id + '.webp';
    const file = Bun.file('assets/' + path);
    const data = Buffer.from(await file.bytes()), sha = new Bun.CryptoHasher('sha256').update(data).digest('hex');
    assert(!seen.has(sha) && manifest.includes(sha), path);
    seen.add(sha);
    const [w,h] = dimensions(data)!;
    // 柴棚也會借給其他城鎮作為大穀倉，改以四倍密度製版，佔地仍是兩格。
    const density = area === 'ridge' && item.id === 'shed' ? 4 : 2;
    assert(w === item.tiles[0] * 48 * density && item.scale === 1/density && item.foot === 1, path);
    if ('door' in item) assert((item.door[1] - item.door[0]) * item.scale === 61 && item.door[1] <= h, path);
    const { exitCode, stdout } = Bun.spawnSync(['magick', '-limit', 'thread', '1', 'assets/' + path, '-alpha', 'extract', '-depth', '8', 'gray:-']);
    assert.equal(exitCode, 0);
    assert.equal(stdout.length, w*h, path);
    assert(stdout.includes(0) && stdout.includes(255), path);
    const alpha = (x: number, y: number) => stdout[y * w + x] ?? 0;
    for (const [dx,dy] of item.windows) {
      assert(alpha(w / 2 + dx * 2, h - dy * 2) > 180, path + ' 的窗光落在屋外');
      lights++;
    }
    if (/^(row|back|wall)-/.test(item.id)) {
      for (const x of [0,w-1]) {
        let join = 0;
        for (let y = h - 10; y >= 0; y--) {
          if (alpha(x,y) < 128) break;
          join++;
        }
        assert(join >= 20, path + ' 側邊未接到牆身');
      }
    }
    pixels += w*h;
    bytes += file.size;
  }
  console.log(area, list.length, '張，', bytes, '位元組，', pixels * 4, '未壓縮 RGBA 位元組，', lights, '扇窗');
}
