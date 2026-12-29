/** 跨分頁只鎖最後一次比對與同步寫入，備份、解碼和玩家選擇都在外面等。
 * 沒有 Web Locks 的舊瀏覽器用 IndexedDB 的讀寫交易排隊，交易本身不存玩家資料。 */
let opened: Promise<IDBDatabase> | undefined;
function queue(): Promise<IDBDatabase> {
  return opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('dragon-slot-queue', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('slots');
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); opened = undefined; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function guarded(slot: number, commit: () => boolean): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request('dragon-book-' + (slot + 1), commit);
  }
  // 離線測試環境，或停用了資料庫的瀏覽器，仍在同一個同步步驟比對原文。
  if (typeof indexedDB === 'undefined') return commit();
  const db = await queue().catch(() => { opened = undefined; return null; });
  if (!db) return commit();
  return new Promise<boolean>((resolve, reject) => {
    const tx = db.transaction('slots', 'readwrite');
    tx.onabort = () => reject(tx.error);
    const request = tx.objectStore('slots').get(slot);
    request.onsuccess = () => {
      try { resolve(commit()); } catch (err) { reject(err); }
    };
  });
}
