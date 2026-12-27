/** 書換了新的一版時的小紙條，還有「這裡的東西沒送到」那一行（docs/packs.md「換版」） */
import { useEffect, useState } from 'react';
import { faultOf, renewed, reopen, type Fault } from './edition.ts';

export const NEWER = '書有新的一版，重新打開就會換上。';
/** 封面和鎮上的小紙條。不擋路，也不會自己重新打開 */
export const Renewed = ({ onOpen, onLater }: { onOpen: () => void; onLater?: () => void }) =>
  <aside className="renewed" role="status"><p>{NEWER}</p>
    <div>{onLater && <button type="button" className="quiet" onClick={onLater}>等一下</button>}<button type="button" className="quiet" onClick={onOpen}>重新打開</button></div></aside>;

/** 每次到了新的地方，或回到這個分頁時看一眼。place 是空的就不看：大地圖、戰鬥和讀故事時都不打擾 */
export function useRenewed(place: string): { fresh: boolean; later: () => void } {
  const [fresh, setFresh] = useState(false), [put, setPut] = useState('');
  useEffect(() => {
    if (!place) return;
    let live = true;
    const see = () => { if (!document.hidden) void renewed().then((is) => { if (live && is) setFresh(true); }); };
    see(); document.addEventListener('visibilitychange', see);
    return () => { live = false; document.removeEventListener('visibilitychange', see); };
  }, [place]);
  // 說了等一下，就留到下一個地方再說
  return { fresh: fresh && !!place && put !== place, later: () => setPut(place) };
}

/** 練習和電子小說裡，東西沒送到時的那一行。job 是剛才失敗的原因 */
export function Unsent({ why, what, onRetry }: { why: unknown; what: string; onRetry: () => void }) {
  const [fault, setFault] = useState<Fault | null>(null);
  useEffect(() => { let live = true; void faultOf(why).then((f) => { if (live) setFault(f); }); return () => { live = false; }; }, [why]);
  return fault === 'renewed'
    ? <p>{NEWER}<button type="button" className="quiet small" onClick={() => void reopen()}>重新打開</button></p>
    : <p>{what}<button type="button" className="quiet small" onClick={onRetry}>再試一次</button></p>;
}
