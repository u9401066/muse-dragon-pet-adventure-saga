/** 遊戲世界那一包沒有送到（world-door.ts）。留在封面，照原因說，可以再試；和瀏覽器太舊沒有關係，不叫人換 */
import { reopens, type Fault } from './edition.ts';
import { useReopen } from './Renewed.tsx';

const SAYS: Record<Fault, string> = {
  net: '遊戲還沒有送到，網路好像斷了。',
  gone: '遊戲還沒有送到。先再試一次。',
  unread: '遊戲送到了，裡面的字卻亂掉了。重新打開試試看。',
  slow: '遊戲還在路上，網路很慢。可以再等一下，也可以重新打開。',
  cut: '有一份檔案沒有送到。先再試一次。',
  broken: '網路是通的，是遊戲自己出了錯。重新打開試試看。',
  renewed: '書有新的一版，重新打開就會換上。',
};
/** 要孩子重新打開以前，先說書還在。架上一本也沒有的，不說這句 */
const SAFE = '你的書都還在。';
/** 存不起來的地方不能叫孩子重新打開，也不能說書還在 */
const STUCK: Partial<Record<Fault, string>> = { slow: '遊戲還在路上，網路很慢。請再等一下。', unread: '遊戲送到了，裡面的字卻亂掉了。先再試一次。', broken: '網路是通的，是遊戲自己出了錯。先再試一次。' };
/** tries：按過幾次再試，和 Sheets.tsx 的 Waiting 用同一條規則。slow 還在抓，到了紙條會自己收起來，所以不給「再試一次」 */
export function Late({ fault, tries, kept, onRetry }: { fault: Fault; tries: number; /** 架上有書 */ kept: boolean; onRetry: () => void }) {
  const { risky, said, press } = useReopen(), open = !risky && reopens(fault, tries), wait = fault === 'slow', safe = open && kept && (fault === 'broken' || fault === 'unread');
  return <div className="late" role="status"><p className="note">{said || (risky && STUCK[fault]) || `${SAYS[fault]}${safe ? SAFE : ''}`}</p>
    {!wait && <button type="button" className={open ? 'quiet' : 'go'} onClick={onRetry}>再試一次</button>}
    {open && <button type="button" className="go" onClick={press}>重新打開</button>}</div>;
}
/** 遊戲世界送到了，啟動時出錯。可能是遊戲，也可能是瀏覽器太舊，分不出來：先重新打開，還是不行才換瀏覽器 */
export function Unbooted({ kept }: { kept: boolean }) {
  const { risky, said, press } = useReopen();
  return <div className="late" role="alert"><p className="note">{said || (risky ? '遊戲畫面開不起來。請換一個瀏覽器再試。' : `遊戲畫面開不起來。先重新打開一次；還是不行，再換一個瀏覽器試試。${kept ? SAFE : ''}`)}</p>
    {!risky && <button type="button" className="go" onClick={press}>重新打開</button>}</div>;
}
