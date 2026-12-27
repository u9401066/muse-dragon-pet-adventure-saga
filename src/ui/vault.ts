/** 舊存檔的保險箱：每一本留最近玩過的五天，放在瀏覽器的資料庫，跟正在玩的那一份分開（docs/save-vault.md） */
import { levelOf } from '../engine/growth.ts';
import { packSave } from '../save/carry.ts';
import { keyOf, stale, type Kept } from '../save/keep.ts';
import type { SaveData } from '../save/types.ts';

const STORE = 'days';
let opened: Promise<IDBDatabase | null> | null = null;
function open(): Promise<IDBDatabase | null> {
  return opened ??= new Promise<IDBDatabase | null>((ok) => {
    try {
      const ask = indexedDB.open('dragon-vault', 1);
      ask.onupgradeneeded = () => { ask.result.createObjectStore(STORE); };
      ask.onsuccess = () => { ask.result.onversionchange = () => { ask.result.close(); opened = null; }; ok(ask.result); };
      ask.onerror = ask.onblocked = () => ok(null);
    } catch { ok(null); }
  });
}
const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error ?? new Error('資料庫沒有回應')); });
const store = (db: IDBDatabase, mode: IDBTransactionMode) => db.transaction(STORE, mode).objectStore(STORE);

const GAP = 60_000;
const last = new Map<string, number>();
/** 請瀏覽器不要自己清掉。火狐會跳出詢問，不在孩子玩的時候打擾 */
function stay(): void {
  if (/Firefox/.test(navigator.userAgent)) return;
  void navigator.storage?.persist?.().catch(() => false);
}

/** 留一份。壞了也不影響正在玩的存檔；一分鐘最多一次 */
export async function keep(save: SaveData, live: readonly string[], now = Date.now()): Promise<void> {
  try {
    const book = save.sync.book, zone = save.player.mapPos?.zone ?? '';
    if (!book || now - (last.get(book) ?? -GAP) < GAP) return;
    if (!last.size) stay();
    last.set(book, now);
    const db = await open();
    if (!db) return;
    const row: Kept = { book, at: save.sync.updatedAt, level: levelOf(save.dragon.xp), stage: save.dragon.stage, place: zone, text: await packSave(save) };
    await done(store(db, 'readwrite').put(row, keyOf(row)));
    const old = stale(await done(store(db, 'readonly').getAll() as IDBRequest<Kept[]>), new Date(now), live);
    for (const k of old) await done(store(db, 'readwrite').delete(k));
  } catch (e) { console.warn('備份沒有留成，正在玩的存檔不受影響', e); }
}
/** 留著的每一份，新的在前面 */
export async function kept(): Promise<Kept[]> {
  try {
    const db = await open();
    return db ? (await done(store(db, 'readonly').getAll() as IDBRequest<Kept[]>)).sort((a, b) => b.at.localeCompare(a.at)) : [];
  } catch { return []; }
}
/** 把一本書的舊存檔全部清掉 */
export async function forget(book: string): Promise<void> {
  const db = await open();
  if (!db) return;
  for (const k of await kept()) if (k.book === book) await done(store(db, 'readwrite').delete(keyOf(k)));
  last.delete(book);
}
