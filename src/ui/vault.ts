/** 舊存檔的保險箱：每一本留最近玩過的五天，放在瀏覽器的資料庫，跟正在玩的那一份分開（docs/save-vault.md） */
import { levelOf } from '../engine/growth.ts';
import { packSave } from '../save/carry.ts';
import { keyOf, stale, type Kept } from '../save/keep.ts';
import type { SaveData } from '../save/types.ts';
import { metNoOne } from './met.ts';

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
    const row: Kept = { book, at: save.sync.updatedAt, level: levelOf(save.dragon.xp), stage: save.dragon.stage, unmet: metNoOne(save.progress), place: zone, text: await packSave(save) };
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
/** 收起來的原文：讀不懂，或是更新的遊戲寫的那一份 */
export interface Aside { slot: number; at: string; text: string }
const ASIDE = 'dragon-aside', MOST = 6;
/** 另外用一個小資料庫。保險箱的格式不動，遊戲退回上一版時照樣打得開 */
const asideDb = (): Promise<IDBDatabase | null> => new Promise((ok) => {
  try {
    const ask = indexedDB.open(ASIDE, 1);
    ask.onupgradeneeded = () => { ask.result.createObjectStore(STORE, { autoIncrement: true }); };
    ask.onsuccess = () => ok(ask.result); ask.onerror = ask.onblocked = () => ok(null);
  } catch { ok(null); }
});
const asideHere = (): Aside[] => { try { return JSON.parse(localStorage.getItem(ASIDE) ?? '[]') as Aside[]; } catch { return []; } };
export const textOf = (raw: unknown): string => (typeof raw === 'string' ? raw : JSON.stringify(raw));
/** 把原文收好；真的寫進去了才算數，收不好會丟出錯誤。資料庫不能用時，放在存檔旁邊 */
export async function setAside(slot: number, raw: unknown, now = new Date()): Promise<void> {
  const row: Aside = { slot, at: now.toISOString(), text: textOf(raw) }, same = (a: Aside) => a.slot === slot && a.text === row.text, db = await asideDb();
  if (!db) { const all = asideHere(); if (!all.some(same)) localStorage.setItem(ASIDE, JSON.stringify([...all, row].slice(-2))); return; }
  try {
    const all = await done(store(db, 'readonly').getAll() as IDBRequest<Aside[]>), keys = await done(store(db, 'readonly').getAllKeys());
    if (all.some(same)) return;
    await new Promise<void>((ok, no) => {
      const box = store(db, 'readwrite'), tx = box.transaction;
      tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error ?? new Error('原文收不進去'));
      box.add(row);
      for (const k of keys.slice(0, Math.max(0, keys.length + 1 - MOST))) box.delete(k);
    });
  } finally { db.close(); }
}
/** 收起來的原文，新的在前面 */
export async function asides(): Promise<Aside[]> {
  const db = await asideDb();
  try { return [...asideHere(), ...(db ? await done(store(db, 'readonly').getAll() as IDBRequest<Aside[]>) : [])].sort((a, b) => b.at.localeCompare(a.at)); } catch { return []; } finally { db?.close(); }
}
export async function dropAsides(): Promise<void> {
  try { localStorage.removeItem(ASIDE); } catch { /* 本來就沒有 */ }
  const db = await asideDb();
  try { if (db) await done(store(db, 'readwrite').clear()); } finally { db?.close(); }
}
/** 把一本書的舊存檔全部清掉 */
export async function forget(book: string): Promise<void> {
  const db = await open();
  if (!db) return;
  for (const k of await kept()) if (k.book === book) await done(store(db, 'readwrite').delete(keyOf(k)));
  last.delete(book);
}
