/** 畫面出錯時的最後一道保護：不讓孩子看到一片白。先真的再存一次，照結果說話，再請人重新打開 */
import { Component, useEffect, useState, type ReactNode } from 'react';
import type { Book } from '../save/book.ts';
import { gauge } from './gauge.ts';
import { held } from './held.ts';
import { UNKEPT } from './edition.ts';
import { hide, mishapLines, namesIn, noteMishap } from './mishaps.ts';
import { useReopen } from './Renewed.tsx';
import { Take } from './Take.tsx';
import { STAMP } from './version.ts';

export class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  override componentDidCatch(e: unknown) { console.error('畫面出錯', e); noteMishap('畫面', e); }
  override render() { return this.state.broken ? <Broken /> : this.props.children; }
}

/** none：沒有翻開書；nowhere：這裡本來就存不了；flaw：手上這份有一格不對；newer：這一頁是舊版；conflict：別的分頁先存了新的進度 */
export type Kept = 'saved' | 'none' | 'nowhere' | 'flaw' | 'newer' | 'conflict' | 'lost';
/** 最後再存一次。等太久就當作沒存好，不讓孩子一直等 */
export async function lastSave(book: Book | null, wait = 6000): Promise<Kept> {
  if (!book) return 'none';
  if (book.where === 'none') return 'nowhere';
  const ok = await Promise.race([book.saveNow().catch(() => false), new Promise<false>((no) => setTimeout(() => no(false), wait))]);
  return ok ? 'saved' : book.state === 'newer' || book.state === 'conflict' ? book.state : book.flaws.length ? 'flaw' : 'lost';
}
const SAY: Record<Kept, string> = {
  saved: '進度存好了。重新打開，就能從剛才的地方接著玩。',
  none: '書架上的書都還在。重新打開就好。',
  nowhere: '這裡沒有地方存進度。先帶走這本書，再重新打開。',
  flaw: '最後這一小段沒有存進去。上次存好的還在，重新打開，會從那裡接著玩。',
  newer: '遊戲更新了，這一頁還是舊的，剛才這一小段沒有存進去。重新打開，就會換成新的。',
  conflict: '這本書在另一個分頁或另一臺裝置有新的進度，這裡的先沒有寫進去。想留著這裡的，就先帶走這本書，再重新打開。',
  lost: '剛才的進度還沒有存進去。先帶走這本書，再重新打開。',
};

/** 手上這份還沒有存進去，先讓人帶走 */
const loose = (k: Kept | null): boolean => k === 'lost' || k === 'nowhere' || k === 'conflict';

/** 也給繪圖資源被手機收走、地圖一直畫不出來時使用 */
export function Broken() {
  const [book] = useState(() => held.book), [kept, setKept] = useState<Kept | null>(null), [said, setSaid] = useState(''), [sure, setSure] = useState(false);
  /** 書只在記憶體裡，重新打開就會不見：先說一次，再按才真的重新打開 */
  const risky = useReopen().risky || kept === 'nowhere', reopen = () => (risky && !sure ? setSure(true) : location.reload());
  const again = () => { setKept(null); void lastSave(book).then(setKept); };
  useEffect(again, []);
  const report = () => {
    void (navigator.clipboard?.writeText(hide(`【遊戲回報】${STAMP}\n${gauge.line()}\n${mishapLines()}\n哪裡怪：`, namesIn([book?.save]))) ?? Promise.reject(new Error('不能複製'))).then(() => setSaid('複製好了，可以貼給做遊戲的人。'), () => setSaid('這臺裝置不能自動複製，請把這一頁拍下來。'));
  };
  return <div className="cover" data-back="hold"><section className="sheet" role="alert">
    <h2>畫面出了一點問題</h2>
    <p role="status">{kept ? risky && kept === 'none' ? UNKEPT : SAY[kept] : '正在把進度存好……'}</p>
    {book && loose(kept) && <Take slot={book.slot} save={book.save} />}
    {kept === 'lost' && <button type="button" className="quiet" onClick={again}>再存一次</button>}
    {kept && <button type="button" className={loose(kept) ? 'quiet' : 'go'} onClick={reopen}>{sure ? '還是要重新打開' : '重新打開'}</button>}
    {sure && <p className="note" role="status">{UNKEPT}</p>}
    <button type="button" className="quiet" onClick={report}>複製回報</button>
    {said && <p className="soft" role="status">{said}</p>}
    <p className="soft">{STAMP}</p>
  </section></div>;
}
