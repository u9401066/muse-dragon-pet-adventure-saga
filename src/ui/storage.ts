/** 試玩版的儲存位置：登入 claude.ai 時存在個人資料區，否則存在瀏覽器 */
import type { Backend } from '../save/book.ts';
import type { SaveData } from '../save/types.ts';
import { guarded } from './slot-lock.ts';
import { keep, setAside } from './vault.ts';

interface Snap { exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } }
interface Doc { get(): Promise<Snap>; set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
interface Host { use(name: 'db'): Promise<{ doc(path: string): Doc } | null>; use(name: 'user'): Promise<{ id(): Promise<string | null>; can?(what: 'data.write'): Promise<boolean | null> } | null> }

export const SLOTS = 3;
const key = (slot: number) => `dragon-book-${slot + 1}`;
const plain = (v: unknown): Record<string, unknown> => JSON.parse(JSON.stringify(v)) as Record<string, unknown>;

async function cloud(host: Host): Promise<Backend | null> {
  const [db, user] = await Promise.all([host.use('db'), host.use('user')]);
  const id = await user?.id();
  if (!db || !id) return null;
  // 用公開連結進來的人登入後也有編號，卻不能寫入：這時改存在裝置上，不能假裝存好了
  const may = await user?.can?.('data.write').catch(() => null) ?? null;
  if (may === false) return null;
  if (may === null) {
    try { await db.doc(`data/users/${id}/write-check`).set({ ok: true }); }
    catch (e) { if ((e as { code?: string }).code === 'invalid_argument') return null; }
  }
  const doc = (slot: number) => db.doc(`data/users/${id}/${key(slot)}`);
  return {
    where: 'cloud',
    async read(slot) {
      const snap = await doc(slot).get();
      if (snap.exists) return snap.data();
      // 快取說沒有不代表真的沒有，不可當成空白存檔
      if (snap.metadata.fromCache) throw new Error('資料庫還沒有回應');
      return null;
    },
    write: (slot, save) => doc(slot).set(plain(save)),
    remove: (slot) => doc(slot).delete(), aside: setAside,
  };
}
function device(): Backend | null {
  try {
    localStorage.setItem('dragon-test', '1'); localStorage.removeItem('dragon-test');
  } catch {
    // 滿到連幾個字都寫不進去，架上的書還讀得到：照樣用裝置，寫不進去由紙條說。讀也讀不到、或一本書都沒有，才放在記憶體裡，封面會先說存不起來
    try { if (Array.from({ length: SLOTS }, (_, i) => localStorage.getItem(key(i))).every((t) => t === null)) return null; } catch { return null; }
  }
  const read = (slot: number): unknown => {
    const text = localStorage.getItem(key(slot));
    if (text === null) return null;
    try { return JSON.parse(text) as unknown; } catch { return text; }
  };
  const put = (slot: number, save: SaveData) => {
    localStorage.setItem(key(slot), JSON.stringify(save));
    void keep(save, Array.from({ length: SLOTS }, (_, i) => /"book":"([0-9a-f]+)"/.exec(localStorage.getItem(key(i)) ?? '')?.[1] ?? ''));
  };
  return {
    where: 'device',
    read: async slot => read(slot),
    write: async (slot, save) => put(slot, save),
    remove: async slot => localStorage.removeItem(key(slot)), aside: setAside,
    commit: (slot, expected, next) => guarded(slot, () => {
      if (JSON.stringify(read(slot)) !== JSON.stringify(expected)) return false;
      if (next) put(slot, next);
      else localStorage.removeItem(key(slot));
      return true;
    }),
  };
}
function memory(): Backend {
  const m = new Map<number, unknown>();
  return { where: 'none', read: async (s) => m.get(s) ?? null, write: async (s, v) => { m.set(s, plain(v)); }, remove: async (s) => { m.delete(s); }, aside: null };
}

export async function openBackend(): Promise<Backend> {
  const host = (window as unknown as { claude?: Host }).claude;
  if (host?.use) {
    const found = await Promise.race([cloud(host).catch(() => null), new Promise<null>((ok) => setTimeout(() => ok(null), 10_000))]);
    if (found) return found;
  }
  return device() ?? memory();
}

/** 書頁邊的那句話：只留在這臺裝置，不進存檔 */
const MARGIN = 'dragon-book-margin';
export const margin = {
  read: (): string => { try { return localStorage.getItem(MARGIN) ?? ''; } catch { return ''; } },
  write: (text: string): void => { try { if (text) localStorage.setItem(MARGIN, text); else localStorage.removeItem(MARGIN); } catch { /* 存不了就只留在心裡 */ } },
};

/** 每一本上次存成檔案的時間：只記在這臺裝置，不進存檔。跟著書的代號走，刪掉再開新的一本不會接到舊日期 */
const FILED = 'dragon-filed', MOST = 12;
const filedAll = (): Record<string, string> => { try { const v: unknown = JSON.parse(localStorage.getItem(FILED) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, string> : {}; } catch { return {}; } };
export const filed = {
  /** 幾月幾日；沒有存過是 null。不是今年的才寫年份 */
  day: (book: string, now = new Date()): string | null => {
    const at = new Date(filedAll()[book] ?? NaN);
    return Number.isNaN(at.getTime()) ? null : at.toLocaleDateString('zh-TW', { ...(at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }), month: 'long', day: 'numeric' });
  },
  note: (book: string, now = new Date()): void => {
    const { [book]: _, ...rest } = filedAll();
    try { localStorage.setItem(FILED, JSON.stringify(Object.fromEntries([...Object.entries(rest), [book, now.toISOString()]].slice(-MOST)))); } catch { /* 沒地方記，檔案照樣存 */ }
  },
};
