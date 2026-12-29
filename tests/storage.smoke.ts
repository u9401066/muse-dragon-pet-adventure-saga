/** 存檔放哪裡：能寫入帳號才用雲端，否則存在裝置上 */
import { afterEach, describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Book } from '../src/save/book.ts';
import { parseSave } from '../src/save/schema.ts';
import { defaultSave } from '../src/save/types.ts';
import { content } from '../src/ui/content.ts';
import { openBackend } from '../src/ui/storage.ts';
import { Title } from '../src/ui/Title.tsx';
import { setAside } from '../src/ui/vault.ts';
import { drawer, giveBack, hush, lend } from './kit/borrow.ts';

const none = () => {};

afterEach(giveBack);

function visit(may: boolean | null | undefined, refuse?: string) {
  const rows = new Map<string, unknown>(), local = new Map<string, string>();
  lend('localStorage', drawer(local));
  const db = { doc: (path: string) => ({
    get: async () => ({ exists: rows.has(path), data: () => rows.get(path), metadata: { fromCache: false } }),
    set: async (d: unknown) => { if (refuse) throw { code: refuse }; rows.set(path, d); },
    delete: async () => { rows.delete(path); },
  }) };
  const user = { id: async () => 'u1', ...(may === undefined ? {} : { can: async () => may }) };
  lend('window', { claude: { use: async (n: string) => (n === 'db' ? db : user) } });
  return { rows, local };
}

test('可以寫入帳號的人存在雲端', async () => {
  visit(true);
  expect((await openBackend()).where).toBe('cloud');
});
test('用公開連結進來、不能寫入的人改存在裝置上，而且真的存得進去', async () => {
  const { local } = visit(false);
  const b = await openBackend();
  expect(b.where).toBe('device');
  await b.write(0, { hello: 1 } as never);
  expect(local.get('dragon-book-1')).toContain('hello');
});
test('本機舊快照不能刪掉或蓋掉另一頁的新進度，空位也只能被搬入一次', async () => {
  visit(false);
  const b = await openBackend(), s = defaultSave('小風', 3);
  const next = { ...s, sync: { ...s.sync, rev: 2 } };
  expect(await b.commit!(0, null, s)).toBe(true);
  const snap = await b.read(0);
  expect(await b.commit!(0, snap, next)).toBe(true);
  expect(await b.commit!(0, null, s)).toBe(false);
  expect(await b.commit!(0, snap, null)).toBe(false);
  expect(await b.commit!(0, snap, s)).toBe(false);
  expect(await b.read(0)).toEqual(next);
  const old = new Book(b, 0, next, content, none);
  expect(await b.commit!(0, next, null)).toBe(true);
  expect(await old.saveNow()).toBe(false);
  expect(await b.read(0)).toBeNull();
  old.close();
});
test('平台說不準時先試寫一次；被拒絕就存在裝置上', async () => {
  visit(null, 'invalid_argument');
  expect((await openBackend()).where).toBe('device');
  visit(undefined);
  expect((await openBackend()).where).toBe('cloud');
});
describe('裝置滿到連幾個字都寫不進去', () => {
  const full = (books: Record<string, unknown>, read = true) => {
    const { local } = visit(false);
    for (const [k, v] of Object.entries(books)) local.set(k, JSON.stringify(v));
    lend('localStorage', { ...drawer(local, true), ...(!read && { getItem: () => { throw new Error('不能用'); } }) });
    return local;
  };
  test('架上的書照樣看得到、可以繼續；寫不進去會說，原來那本不動', async () => {
    const save = defaultSave('測試', 3), local = full({ 'dragon-book-1': save }), before = local.get('dragon-book-1'), b = await openBackend();
    expect(b.where).toBe('device');
    const slots = await Promise.all([0, 1, 2].map(async (i) => { const raw = await b.read(i); return raw ? { save: parseSave(raw) } : null; }));
    const page = renderToStaticMarkup(createElement(Title, { slots, where: b.where, ready: true, failed: null, onAgain: none, error: false, onOpen: none, onNew: none, onDrawn: none, onAhead: none, onLettered: none, onPractice: none, onNovel: none, onTruth: none, onRemove: async () => true, onRetry: none, onTake: null }));
    expect(page).toContain('繼續'); expect(page).toContain('讀取存檔'); expect(page).not.toContain('這裡無法保存進度');
    hush(); const book = new Book(b, 0, slots[0]!.save, content, none, undefined, 60_000);
    for (let i = 0; i < 3; i++) await book.saveNow();
    book.close();
    expect([book.state, book.stuck, local.get('dragon-book-1')]).toEqual(['failed', true, before]);
    // 刪掉一本騰出位置，也做得到
    await b.remove(0); expect(local.has('dragon-book-1')).toBe(false);
  });
  test('一本書都沒有，或連讀都不行：放在記憶體裡，封面先說存不起來', async () => {
    full({}); expect((await openBackend()).where).toBe('none');
    full({ 'dragon-book-1': {} }, false); expect((await openBackend()).where).toBe('none');
  });
});
test('帳號和裝置兩種地方，都收得了要蓋過的原文', async () => {
  visit(true); expect((await openBackend()).aside).toBe(setAside);
  visit(false); expect((await openBackend()).aside).toBe(setAside);
});
test('只是一時連不上，不會把雲端的書換成裝置上的空書架', async () => {
  visit(null, 'unavailable');
  expect((await openBackend()).where).toBe('cloud');
});

test('一本壞掉，另外兩本照常讀得到，壞掉的原文也還在', async () => {
  const { local } = visit(false);
  local.set('dragon-book-1', '{"ok":1}'); local.set('dragon-book-2', '{"player":'); local.set('dragon-book-3', '{"ok":3}');
  const b = await openBackend();
  expect(await Promise.all([0, 1, 2].map((i) => b.read(i)))).toEqual([{ ok: 1 }, '{"player":', { ok: 3 }]);
  expect(() => parseSave('{"player":')).toThrow();
  expect(local.get('dragon-book-2')).toBe('{"player":');
});
