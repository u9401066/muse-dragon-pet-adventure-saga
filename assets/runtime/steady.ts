/**
 * 不怕斷線的下載：一段時間完全沒有新資料就放棄這一次，隔一下再試。
 * 只要資料還在進來，慢也不會被中斷；找不到檔案（404）再試也沒有用，直接回報。
 */
export const patience = { tries: 4, stall: 12_000, wait: 500 };
/** 檔案不在網站上，再試也沒有用 */
export class Gone extends Error {}
/** 收到了，內容卻讀不懂：不是連不上 */
export class Unread extends Error {}
const rest = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

async function once(url: string, how?: RequestInit): Promise<Blob> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined, quit: (e: Error) => void = () => undefined;
  const stalled = new Promise<never>((_, no) => { quit = no; });
  stalled.catch(() => undefined);
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => { quit(new Error(`下載 ${url} 太久沒有回應`)); stop.abort(); }, patience.stall); };
  alive();
  try {
    const res = await Promise.race([fetch(url, { ...how, signal: stop.signal }), stalled]);
    if (!res.ok) throw new (res.status === 404 ? Gone : Error)(`下載 ${url} 失敗：${res.status}`);
    const type = res.headers.get('content-type') ?? '';
    if (!res.body) return await Promise.race([res.blob(), stalled]);
    const reader = res.body.getReader(), parts: BlobPart[] = [];
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), stalled]);
      if (done) break;
      alive(); parts.push(value as BlobPart);
    }
    return new Blob(parts, { type });
  } finally { clearTimeout(timer); }
}

export const steady = (url: string, how?: RequestInit): Promise<Blob> => again(() => once(url, how));
/** 失敗就隔一下再試，次數照 patience */
export async function again<T>(job: () => Promise<T>): Promise<T> {
  for (let n = 1; ; n++) {
    try { return await job(); } catch (e) {
      if (e instanceof Gone || n >= patience.tries) throw e;
      await rest(patience.wait * 2 ** (n - 1));
    }
  }
}
export const steadyJson = async (url: string): Promise<unknown> => {
  const text = await (await steady(url)).text();
  try { return JSON.parse(text); } catch { throw new Unread(`讀不懂 ${url}`); }
};
