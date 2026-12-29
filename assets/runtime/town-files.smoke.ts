import { afterEach, expect, test } from 'bun:test';
import { giveBack, lend } from '../../tests/kit/borrow.ts';
import { loadDrawn, loadSheet, TownFiles, townOrder } from '../../src/ui/world/sheet.ts';
import { MediaCache } from './media.ts';

afterEach(giveBack);

/** 走舊手機的載法，讓兩種立牌與地面都實際取到 Blob 網址。 */
function page() {
  const calls: string[] = [];
  lend('Image', class {
    onload?: () => void;
    set src(_url: string) { this.onload?.(); }
  });
  lend('fetch', async (src: string) => {
    calls.push(src);
    if (src === 'lost' && calls.length === 1) return new Response(null, { status: 404 });
    return new Response(src === 'house' ? '12345678' : '1234');
  });
  return calls;
}

test('看開場先抓圖，進城讀地面和隊伍不重抓，取出就還掉額度，超額和換版照常下載', async () => {
  const calls = page(), files = new TownFiles(8);
  await Promise.all(['floor', 'hero', 'floor'].map(url => files.keep(url)));
  await files.keep('roof?v=1');
  await loadDrawn('floor', false, files);
  await loadSheet('hero', 0, files);
  await loadDrawn('roof?v=1', false, files);
  expect(calls).toEqual(['floor', 'hero', 'roof?v=1', 'roof?v=1']);
  await files.keep('roof?v=1');
  await loadDrawn('roof?v=2', false, files);
  await loadDrawn('roof?v=1', false, files);
  await loadSheet('hero', 0, files);
  expect(calls.slice(4)).toEqual(['roof?v=1', 'roof?v=2', 'hero']);
});

test('開場略過時沿用還在抓的圖，中止不會留下晚到的圖，失敗下次能重試', async () => {
  const calls = page(), files = new TownFiles(8);
  await expect(files.keep('lost')).rejects.toThrow('404');
  await loadSheet('lost', 0, files);
  await Promise.all([files.keep('door'), loadDrawn('door', false, files)]);
  await loadDrawn('door', false, files);
  await files.keep('tower');
  const late = files.keep('street');
  files.clear();
  await late;
  await loadDrawn('tower', false, files);
  await loadDrawn('street', false, files);
  expect(calls).toEqual(['lost', 'lost', 'door', 'door', 'tower', 'street', 'tower', 'street']);
});

test('單檔版和已取得的網址不再下載', async () => {
  const calls = page(), files = new TownFiles();
  for (const src of ['data:image/webp;base64,QQ==', 'blob:sprite']) {
    await files.keep(src);
    await loadSheet(src, 0, files);
  }
  expect(calls).toEqual([]);
});

test('額度滿時小圖可以接替大圖，不會把一整排路人的圖都擋在外面', async () => {
  const calls = page(), files = new TownFiles(8);
  for (const url of ['house', 'child', 'guard']) await files.keep(url);
  await loadDrawn('house', false, files);
  await loadDrawn('child', true, files);
  await loadDrawn('guard', true, files);
  expect(calls).toEqual(['house', 'child', 'guard', 'house']);
});

test('小快取依同包排隊，不會前一張屋頂才被收掉就為同包的窗戶重抓', async () => {
  const urls = ['pack:a/roof.webp', 'pack:b/roof.webp', 'pack:a/window.webp', 'pack:b/window.webp'];
  const cache = new MediaCache(55);
  lend('fetch', async () => Response.json({ 'roof.webp': 'QQ==', 'window.webp': 'Qg==' }));
  const order = townOrder(urls, url => url);
  expect(order).toEqual([urls[0]!, urls[2]!, urls[1]!, urls[3]!]);
  for (const url of order) await cache.urlOf(url);
  expect(cache.snapshot()).toMatchObject({ downloads: 2, hits: 2, image: { evicted: 1 } });
  const web = ['img/foo.webp', 'img/bar.webp', 'img/foo.webp'];
  expect(townOrder(web, url => url)).toBe(web);
});
