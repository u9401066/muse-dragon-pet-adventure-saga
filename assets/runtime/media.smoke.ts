import { expect, test } from 'bun:test';
import { resolve } from 'node:path';
import { zones } from '../../src/ui/content.ts';
import { spritesOf } from '../../src/ui/sprites.ts';
import { partySheets, SHEETS, townSheets } from '../../src/ui/world/props.ts';
import { artPacks } from '../../scripts/art-packs.ts';
import { limits, MediaCache } from './media.ts';
import { patience } from './steady.ts';

test('所有正式圖包及語音包可放入小容量快取', () => {
  for (const [name, files] of Object.entries(artPacks())) {
    const bytes = files.reduce((n, f) => n + Math.ceil(Bun.file(f).size / 3) * 4 + (f.endsWith('.mp3') ? 'data:audio/mpeg;base64,' : 'data:image/webp;base64,').length, 0);
    expect(bytes, name).toBeLessThanOrEqual(name.startsWith('voice-') ? limits.voice : limits.smallImage);
  }
});

test('跨區下載與讀圖共用同一次請求，回收最久未用的圖包時保留語音', async () => {
  const previous = globalThis.fetch, cache = new MediaCache(56, 30);
  let calls = 0;
  globalThis.fetch = (async (src: string) => {
    calls++;
    return Response.json(src.startsWith('packs/voice-') ? { 'line.mp3': 'QQ==' } : { 'plate.webp': 'QQ==' });
  }) as unknown as typeof fetch;
  try {
    const a = 'pack:a/plate.webp', b = 'pack:b/plate.webp', c = 'pack:c/plate.webp', voice = 'pack:voice-1/line.mp3';
    expect(await cache.urlOf('data:image/webp;base64,QQ==')).toBe('data:image/webp;base64,QQ==');
    await Promise.all([cache.warm(a, {}), cache.urlOf(a)]);
    expect(calls).toBe(1);
    await cache.urlOf(voice);
    await cache.urlOf(b);
    const loaded = cache.urlNow(a);
    await cache.urlOf(c);
    expect(cache.urlNow(b)).toBeUndefined();
    expect(cache.urlNow(voice)).toBe('data:audio/mpeg;base64,QQ==');
    expect(cache.urlNow(a)).toBe(loaded);
    expect(cache.snapshot().image.evicted).toBe(1);
    await cache.urlOf(b);
    expect(calls).toBe(5);
    expect(loaded).toBe('data:image/webp;base64,QQ==');
    expect(cache.snapshot().image.bytes).toBeLessThanOrEqual(56);
  } finally { globalThis.fetch = previous; }
});

test('省流量、弱網與離線跳過預取，斷線與壞包不會永久卡住', async () => {
  const previous = globalThis.fetch, cache = new MediaCache(30);
  const path = 'pack:test/t.webp', tries = patience.tries;
  patience.tries = 1;
  let n = 0;
  globalThis.fetch = (async () => {
    if (++n === 1) throw new Error('網路中斷');
    if (n === 2) return Response.json({});
    if (n === 3) return Response.json({ 't.webp': 'A'.repeat(48) });
    return Response.json({ 't.webp': 'QQ==' });
  }) as unknown as typeof fetch;
  try {
    for (const d of [{ onLine: false }, { connection: { saveData: true } }, { connection: { effectiveType: '3g' } }]) await cache.warm(path, d);
    expect(n).toBe(0);
    await cache.warm(path, {});
    await expect(cache.urlOf(path)).rejects.toThrow('空的');
    await expect(cache.urlOf(path)).rejects.toThrow('過大');
    expect(await cache.urlOf(path)).toBe('data:image/webp;base64,QQ==');
    expect(cache.snapshot()).toMatchObject({ downloads: 4, failures: 3, pending: 0 });
  } finally { globalThis.fetch = previous; patience.tries = tries; }
});

test('首段三城的隊伍與街景能同時放進一般圖包快取，沒有帶入後段專用圖包', () => {
  const packs = artPacks();
  const home = new Map(Object.entries(packs).flatMap(([name, files]) => files.map(f => [f, name] as const)));
  const tour = new Set<string>();
  for (const id of ['everlight', 'millstone', 'three-lamps-harbor']) {
    const zone = zones.find(z => z.id === id)!;
    const keys = [...partySheets(), ...townSheets(spritesOf(zone), zone.ground)];
    const names = new Set(keys.map(k => home.get(resolve(SHEETS[k]!.url))).filter((n): n is string => !!n));
    expect(names.has('map-links-' + id), id).toBe(true);
    expect(names.has('map-shared'), id).toBe(false);
    for (const name of names) tour.add(name);
  }
  const bytes = [...tour].flatMap(name => packs[name]!).reduce((n, f) =>
    n + Math.ceil(Bun.file(f).size / 3) * 4 + 'data:image/webp;base64,'.length, 0);
  expect(bytes).toBeLessThanOrEqual(limits.image);
});
