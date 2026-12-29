/** 換版：網站上是不是已經有新的一版、東西沒送到是為什麼（docs/packs.md「換版」） */
import { Broke, Cut, Gone, Stalled, Unread, within } from '../../assets/runtime/steady.ts';
import { BUILD } from './version.ts';

type Look = () => Promise<{ build?: unknown }>;
let look: Look | null = null, last = -Infinity, known = false, lookup = 0;
/** 只有網站版會設定來源（main-packs.ts）；其他地方永遠當作沒有新版 */
export const editionFrom = (l: Look | null): void => { lookup++; look = l; last = -Infinity; known = false; };

const PATIENCE = 4000, GAP = 60_000;
/** 看一眼 version.json；看不到就是 null，不知道有沒有新版 */
async function see(now: number, live = () => true): Promise<boolean | null> {
  if (!look) return null;
  last = now;
  const mine = ++lookup;
  try {
    const { build } = await look();
    const newer = typeof build === 'string' && build !== BUILD;
    if (mine === lookup && live()) known = newer;
    return newer;
  } catch { return null; }
}
/** 封面和鎮上的小紙條用：一分鐘最多看一次，看不到就下次再說。沒有人在等，慢一點回來也算數（剛打開時手機很忙） */
export async function renewed(now = Date.now()): Promise<boolean> {
  if (!known && now - last >= GAP) await see(now);
  return known;
}

/** renewed：網站換了新的一版；gone：網站少了檔案；unread：收到了卻讀不懂；slow：停在半路，沒有成功也沒有失敗；cut：這一份沒送到，別的送得到，說不準是誰的錯；broken：網路是通的，是遊戲自己出錯；net：連不上 */
export type Fault = 'renewed' | 'gone' | 'unread' | 'slow' | 'cut' | 'broken' | 'net';
/** 這時「重新打開」幫得上忙：換了版；停住的那一包再抓只會等到同一次；程式自己出錯或讀不懂，再試多半一樣；有的瀏覽器會記住失敗的那一次，再試過（tries）也沒有用 */
export const reopens = (fault: Fault, tries: number): boolean => fault === 'renewed' || fault === 'slow' || fault === 'broken' || fault === 'unread' || tries > 0;
/**
 * 東西剛抓不到，馬上再看一次版本檔，不拿以前看到的來猜：早就有新版，這一次也可能只是斷線。
 * 版本檔問不到或讀不懂，就是網路的問題：連上要先登入的無線網路，每一份檔案拿到的都是登入頁，看起來像內容亂掉。
 * 版本檔問得到，也要看這一份是怎麼沒的：在路上斷掉（Cut）的不下定論，那麼小的檔案過得去，不表示大的也過得去。
 * 沒有版本檔可問的（單機版），看不出原因就照舊說斷線。
 */
export const faultOf = (e: unknown): Promise<Fault> => faultDuring(e, () => true);
export async function faultDuring(e: unknown, live: () => boolean): Promise<Fault> {
  const asked = !!look, newer = await within(see(Date.now(), live), PATIENCE).catch(() => null);
  if (newer) return 'renewed';
  if (e instanceof Gone) return 'gone';
  if (e instanceof Stalled) return 'slow';
  if (asked && newer === null) return 'net';
  if (e instanceof Unread) return 'unread';
  if (e instanceof Broke) return 'broken';
  return !asked ? 'net' : e instanceof Cut ? 'cut' : 'broken';
}

/** 重新打開。先把首頁拿一份新的，免得瀏覽器又端出留著的舊首頁；拿不到就不動，不然還能玩的遊戲會變成瀏覽器的錯誤頁 */
export async function reopen(): Promise<boolean> {
  try { if (!(await within(fetch(location.pathname + location.search, { cache: 'reload' }), PATIENCE)).ok) return false; } catch { return false; }
  location.reload();
  return true;
}

export const UNKEPT = '這裡存不起來。重新打開，這本書就會不見。', UNSAVED = '現在存不進去，等一下再按一次。', AWAY = '現在連不上，等一下再試。';
/** 在地圖或封面按返回時說的話。存不起來的地方，離開以前要先講明白 */
export const parting = (risky: boolean): string => (risky ? '這裡存不起來，離開以後這本書就會不見。再按一次就離開' : '再按一次就離開');
/** 換上新的一版：先存檔再重新打開。不能重新打開就回傳原因。risky：書只放在記憶體裡（存檔位置是 none，寫入也會說成功） */
export async function changeover(risky: boolean, save: (() => Promise<boolean>) | null, open = reopen): Promise<string | null> {
  if (risky) return UNKEPT;
  if (save && !await save()) return UNSAVED;
  return await open() ? null : AWAY;
}
