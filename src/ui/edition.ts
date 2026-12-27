/** 換版：網站上是不是已經有新的一版、東西沒送到是為什麼（docs/packs.md「換版」） */
import { Gone, Unread } from '../../assets/runtime/steady.ts';
import { BUILD } from './version.ts';

type Look = () => Promise<{ build?: unknown }>;
let look: Look | null = null, last = -Infinity, known = false;
/** 只有網站版會設定來源（main-packs.ts）；其他地方永遠當作沒有新版 */
export const editionFrom = (l: Look | null): void => { look = l; last = -Infinity; known = false; };

const PATIENCE = 4000, GAP = 60_000;
const within = <T,>(job: Promise<T>): Promise<T> => Promise.race([job, new Promise<never>((_, no) => setTimeout(() => no(new Error('太久沒有回應')), PATIENCE))]);
/** 看一眼 version.json。平常一分鐘最多一次；urgent：東西剛抓不到，馬上要知道原因。看不到就當作沒有新版 */
export async function renewed(urgent = false, now = Date.now()): Promise<boolean> {
  if (!look || known || (!urgent && now - last < GAP)) return known;
  last = now;
  try { const { build } = await within(look()); known = typeof build === 'string' && build !== BUILD; } catch { /* 網路斷了，下次再看 */ }
  return known;
}

/** renewed：網站換了新的一版；gone：網站少了檔案；unread：收到了卻讀不懂；net：連不上 */
export type Fault = 'renewed' | 'gone' | 'unread' | 'net';
export const faultOf = async (e: unknown): Promise<Fault> => (await renewed(true) ? 'renewed' : e instanceof Gone ? 'gone' : e instanceof Unread ? 'unread' : 'net');

/** 重新打開。先把首頁拿一份新的，免得瀏覽器又端出留著的舊首頁 */
export async function reopen(): Promise<void> {
  try { await within(fetch(location.pathname + location.search, { cache: 'reload' })); } catch { /* 拿不到也照樣重新打開 */ }
  location.reload();
}
