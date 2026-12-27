/** 存檔放哪裡：能寫入帳號才用雲端，否則存在裝置上 */
import { afterEach, expect, test } from 'bun:test';
import { parseSave } from '../src/save/schema.ts';
import { openBackend } from '../src/ui/storage.ts';

const g = globalThis as unknown as { window?: unknown; localStorage?: unknown };
const kept = { window: g.window, localStorage: g.localStorage };
afterEach(() => { Object.assign(g, kept); });

function visit(may: boolean | null | undefined, refuse?: string) {
  const rows = new Map<string, unknown>(), local = new Map<string, string>();
  g.localStorage = { getItem: (k: string) => local.get(k) ?? null, setItem: (k: string, v: string) => local.set(k, v), removeItem: (k: string) => local.delete(k) };
  const db = { doc: (path: string) => ({
    get: async () => ({ exists: rows.has(path), data: () => rows.get(path), metadata: { fromCache: false } }),
    set: async (d: unknown) => { if (refuse) throw { code: refuse }; rows.set(path, d); },
    delete: async () => { rows.delete(path); },
  }) };
  const user = { id: async () => 'u1', ...(may === undefined ? {} : { can: async () => may }) };
  g.window = { claude: { use: async (n: string) => (n === 'db' ? db : user) } };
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
test('平台說不準時先試寫一次；被拒絕就存在裝置上', async () => {
  visit(null, 'invalid_argument');
  expect((await openBackend()).where).toBe('device');
  visit(undefined);
  expect((await openBackend()).where).toBe('cloud');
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
