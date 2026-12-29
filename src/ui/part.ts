/**
 * 抓一包程式（import()）。比起 steady 抓檔案，它有兩個毛病：資料停住時不成功也不失敗，要等瀏覽器自己放棄；失敗了也不說是斷線還是檔案不見。
 * 遊戲世界、翻開書以後的畫面、出題程式都經過這裡（docs/packs.md「先出封面，再抓遊戲世界」）。
 */
import { again, Broke, Cut, Gone, patience, Unread, within } from '../../assets/runtime/steady.ts';

/** 看一眼要多久（毫秒）；看不到就不看了 */
const GLANCE = 4000;
/** 程式抓不到時，各家瀏覽器都丟 TypeError，只能從字面認。送到了、跑起來才出錯的，也可能是 TypeError */
const UNSENT = /dynamically imported module|importing a module script|failed to fetch|networkerror|load failed/i;
/** 換成說得清楚的原因。網址寫在錯誤裡的瀏覽器（Chromium、Firefox）才看得出檔案不見、伺服器出錯；檔案明明在，卻沒有送到，就是在路上斷掉 */
export async function whyLost(e: unknown, what: string): Promise<Error> {
  const said = e instanceof Error ? e.message : String(e);
  if (e instanceof SyntaxError) return new Unread(`讀不懂${what}：${said}`);
  if (!(e instanceof TypeError && UNSENT.test(said))) return new Broke(`${what}送到了，跑起來出了錯：${said}`, { cause: e });
  const url = /https?:\/\/[^\s'"]+\.js/.exec(said)?.[0];
  const seen = url && await within(fetch(url, { method: 'HEAD', cache: 'no-store' }), GLANCE).catch(() => null);
  if (seen && !seen.ok) return seen.status === 404 ? new Gone(`網站上找不到${what}`) : new Broke(`網站送不出${what}：${seen.status}`, { cause: e });
  return new Cut(`${what}沒有送到`, { cause: e });
}

/**
 * 一包程式的門口：同時叫幾次只抓一次，抓不到不留著，下次再抓。超過一分鐘還沒來就說停住了，讓等的人有得選；真的到了照樣算數。
 * 一分鐘從開始抓的時候算，後來才來等的人不必從頭等。
 */
export function parcel<T>(what: string, get: () => Promise<T>): () => Promise<T> {
  let job: Promise<T> | null = null, since = 0;
  return () => {
    if (!job) {
      since = Date.now();
      job = again(() => get().catch(async (e: unknown) => { throw await whyLost(e, what); })).catch((e: unknown) => { job = null; throw e; });
    }
    return within(job, Math.max(patience.stall, since + patience.long - Date.now()), `${what}太久沒有送到`);
  };
}
