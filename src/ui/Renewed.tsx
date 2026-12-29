/** 書換了新的一版時的小紙條，還有「這裡的東西沒送到」那一行（docs/packs.md「換版」） */
import { createContext, useContext, useEffect, useState } from 'react';
import { changeover, faultOf, renewed, UNKEPT, type Fault } from './edition.ts';

export const NEWER = '書有新的一版，重新打開就會換上。';
/** 能不能重新打開，由 App 提供。renew 回傳不能重新打開的原因 */
export const EditionContext = createContext<{ risky: boolean; renew: () => Promise<string | null> }>({ risky: false, renew: () => changeover(false, null) });
/** 每一顆「重新打開」都用這個。said：按了以後要說的話 */
export function useReopen() {
  const { risky, renew } = useContext(EditionContext), [said, say] = useState('');
  return { risky, said, press: () => { say('正在重新打開……'); void renew().then((why) => say(why ?? '')); } };
}

/** 封面和鎮上的小紙條。不擋路，也不會自己重新打開 */
export function Renewed({ onLater }: { onLater?: () => void }) {
  const { said, press } = useReopen();
  return <aside className="renewed" role="status"><p>{said || NEWER}</p>
    <div>{onLater && <button type="button" data-back className="quiet" onClick={onLater}>等一下</button>}<button type="button" className="quiet" onClick={press}>重新打開</button></div></aside>;
}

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

/** 練習和電子小說裡，東西沒送到時的那一行。why 是剛才失敗的原因。換了版也留著「再試一次」：上一版的內容還在網站上，多半拿得到 */
export function Unsent({ why, what, onRetry }: { why: unknown; what: string; onRetry: () => void }) {
  const [fault, setFault] = useState<Fault | null>(null);
  useEffect(() => { let live = true; void faultOf(why).then((f) => { if (live) setFault(f); }); return () => { live = false; }; }, [why]);
  return <UnsentLine newer={fault === 'renewed'} broken={fault === 'broken' || fault === 'unread'} what={what} onRetry={onRetry} />;
}
export function UnsentLine({ newer, broken = false, what, onRetry }: { newer: boolean; /** 網路是通的，是遊戲自己出錯 */ broken?: boolean; what: string; onRetry: () => void }) {
  const { risky, said, press } = useReopen();
  return <p role="status">{what}{newer && (said || (risky ? `書有新的一版，可是${UNKEPT}` : NEWER))}{broken && (said || `網路是通的，是遊戲自己出了錯。${risky ? UNKEPT : '你的進度都還在。'}`)}<button type="button" className="quiet small" onClick={onRetry}>再試一次</button>
    {(newer || broken) && !risky && <button type="button" className="quiet small" onClick={press}>重新打開</button>}</p>;
}
