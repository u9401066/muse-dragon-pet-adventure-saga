/** 遊戲世界那一包沒有送到（world-door.ts）。留在封面，照原因說，可以再試；和瀏覽器太舊沒有關係，不叫人換 */
import { reopens, type Fault } from './edition.ts';
import { useReopen } from './Renewed.tsx';

const SAYS: Record<Fault, string> = {
  net: '遊戲還沒有送到，網路好像斷了。',
  gone: '遊戲還沒有送到。先再試一次。',
  unread: '遊戲送到了，裡面的字卻亂掉了。先再試一次。',
  slow: '遊戲還在路上，網路很慢。可以再等一下，也可以重新打開。',
  renewed: '書有新的一版，重新打開就會換上。',
};
/** tries：按過幾次再試，和 Sheets.tsx 的 Waiting 用同一條規則。slow 還在抓，到了紙條會自己收起來，所以不給「再試一次」 */
export function Late({ fault, tries, onRetry }: { fault: Fault; tries: number; onRetry: () => void }) {
  const { risky, said, press } = useReopen(), open = !risky && reopens(fault, tries), wait = fault === 'slow';
  return <div className="late" role="status"><p className="note">{said || (wait && risky ? '遊戲還在路上，網路很慢。請再等一下。' : SAYS[fault])}</p>
    {!wait && <button type="button" className={open ? 'quiet' : 'go'} onClick={onRetry}>再試一次</button>}
    {open && <button type="button" className="go" onClick={press}>重新打開</button>}</div>;
}
