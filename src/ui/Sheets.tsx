/** 從下面升起來的短紙條：測繪、封住的路口、東西沒送到、另一臺裝置有新進度 */
import { useState } from 'react';
import type { Zone } from '../content/schema.ts';
import { levelOf } from '../engine/growth.ts';
import type { Book } from '../save/book.ts';
import type { SaveData } from '../save/types.ts';
import type { Overlay } from './flow.ts';
import { Leave } from './Leave.tsx';
import { Choices } from './Quiz.tsx';
import { reopens, UNKEPT, type Fault } from './edition.ts';
import { useReopen } from './Renewed.tsx';
import { refreshing, tried as triedOnce } from './stale-page.ts';
import { Take } from './Take.tsx';
import { placeOf } from './Title.tsx';
import type { Wait } from './useNotice.ts';
import type { Play } from './usePlay.ts';

export function Survey({ play: { shelf: { act }, notice: { cheer }, show }, o }: { play: Play; o: Extract<Overlay, { kind: 'survey' }> }) {
  const { q, picked, place } = o, done = picked.includes(q.answer);
  return (<>
    {!done && <Leave onLeave={() => show(null)} />}
    <section className="sheet low">
      <p className="count">測繪{place}　這裡的故事還沒有人寫下，先替地圖量一量</p>
      <h2 className="ask">{q.prompt}</h2>
      <Choices choices={q.choices} answer={q.answer} picked={picked} done={done} onPick={(i) => show({ ...o, picked: [...picked, i] })} />
      {done && <p className="why">{q.explanation}</p>}
      {done && <button type="button" data-back className="go" onClick={() => { cheer(act({ type: 'survey', place }).gains); show(null); }}>記在地圖上</button>}
    </section></>
  );
}

export const Closed = ({ zone, onClose }: { zone: Zone; onClose: () => void }) =>
  <section className="sheet low"><h2>{zone.name}</h2><p>路口拉著一條麻繩，繩子上掛著一塊木牌：</p>
    <blockquote>{zone.closed ?? '前面的路還沒有開。先把手邊的事做完，再回來看看。'}</blockquote>
    <button type="button" data-back className="go" onClick={onClose}>往回走</button></section>;

const FAULT: Record<Fault, readonly [title: string, say: string]> = {
  renewed: ['書有新的一版', '重新打開就會換上。也可以先再試一次。'],
  gone: ['這一頁還沒送到', '不是網路的問題，是遊戲少了一份檔案。請把這一頁拍下來，拿給大人看。'],
  unread: ['這一頁讀不懂', '不是網路的問題，是裡面的字亂掉了。先重新打開一次；還是這樣，就把這一頁拍下來，拿給大人看。'],
  slow: ['這一頁還在路上', '網路很慢，或是停住了。可以再等一次，也可以重新打開。'],
  cut: ['這一頁還沒送到', '有一份檔案沒有送到。先再試一次。'],
  broken: ['這一頁打不開', '網路是通的，是遊戲自己出了錯。先重新打開一次；還是這樣，就把這一頁拍下來，拿給大人看。'],
  net: ['這一頁還沒送到', '網路好像斷了。'],
};
/** 存不起來的地方不能叫孩子重新打開 */
const STUCK: Partial<Record<Fault, string>> = { renewed: '先再試一次。', slow: '網路很慢，或是停住了。先再試一次。', unread: '不是網路的問題，是裡面的字亂掉了。先再試一次；還是這樣，就把這一頁拍下來，拿給大人看。', broken: '網路是通的，是遊戲自己出了錯。先再試一次；還是這樣，就把這一頁拍下來，拿給大人看。' };
export function Waiting({ wait: { retry, fault = 'net', why, tries = 0 }, onLater }: { /** 下載失敗了才有 retry */ wait: Wait; onLater: () => void }) {
  const { risky, said, press } = useReopen();
  if (!retry) return <section className="sheet low top" role="status" data-back="hold"><p>翻到下一頁……</p></section>;
  const newer = fault === 'renewed', unread = fault === 'unread', open = !risky && reopens(fault, tries);
  return <section className="sheet low top" role="status" data-back="hold"><h2>{FAULT[fault][0]}</h2>
    <p>{(risky && STUCK[fault]) || FAULT[fault][1]}{risky ? UNKEPT : '你的進度都還在。'}</p>{said && <p><b>{said}</b></p>}{why && !newer && <small className="serial">{why}</small>}
    <div className="row"><button type="button" data-back className="quiet" onClick={onLater}>等一下再說</button>{!(open && unread) && <button type="button" className={open ? 'quiet' : 'go'} onClick={retry}>再試一次</button>}</div>
    {open && <div className="row"><button type="button" className="go" onClick={press}>重新打開</button></div>}</section>;
}

const whenOf = (iso: string) => new Date(iso).toLocaleString('zh-TW', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
/** 存著的那一份比較新，或根本是另一本書：讓孩子看清楚兩份各在哪裡，再選 */
export function Conflict({ book, here, onOther }: { book: Book; /** 現在在哪裡 */ here: string; onOther: () => void }) {
  const { save, other } = book;
  if (!other) return null;
  const swapped = book.replaced(other), line = (s: SaveData, place: string, at: string) => <>{levelOf(s.dragon.xp)} 級，在{place}，<span style={{ whiteSpace: 'nowrap' }}>{whenOf(at)}存的</span></>;
  return <section className="sheet low top" data-back="hold"><h2>{swapped ? '這個位置換成另一本書了' : '另一份有新的進度'}</h2>
    {book.again && <p role="status"><b>另一份剛剛又往後翻了，請再選一次。</b></p>}
    <p>{swapped ? '這一格後來放了另一本書。要留下哪一本？' : '這本書在另一個分頁或另一臺裝置上又往後翻了。要從哪一份繼續？'}沒選的那一份會被蓋掉。</p>
    <p className="soft">這裡：{line(save, here, book.savedAt)}<br />另一份：{line(other, placeOf(other), other.sync.updatedAt)}</p>
    <div className="row"><button type="button" className="quiet" onClick={() => void book.keepMine()}>用這裡的</button>
      <button type="button" className="go" onClick={onOther}>用另一份</button></div></section>;
}

/** 這一頁是舊版，存著的那一本是新版寫的：先不寫，請人重新整理。整理過還是一樣，才讓孩子選擇接著寫 */
export function Newer({ onGoOn }: { onGoOn: () => void }) {
  const [tried] = useState(triedOnce);
  const refresh = () => { refreshing(); location.reload(); };
  return <section className="sheet low top" role="alert" data-back="hold"><h2>遊戲更新了</h2>
    <p>這本書已經用新版的遊戲寫過，這一頁還是舊的。為了不弄丟新的內容，現在先不寫進去。</p>
    <p className="soft">{tried ? '重新整理還是看到這一頁，可以過幾分鐘再試。想先玩，也可以用這一版接著寫，新版寫的那一份會先收在「搬存檔與備份」。' : '重新整理，就能接著玩。剛才在這一頁走的一小段，可能要再走一次。'}</p>
    <div className="row">{tried && <button type="button" className="quiet" onClick={onGoOn}>先用這一版</button>}
      <button type="button" className="go" onClick={refresh}>重新整理</button></div></section>;
}

const REST = 600_000;
/** 連續存不進去時的短紙條。只在走路時出現，不擋路；存成功就不見了 */
export function Stuck({ book, show }: { book: Book; /** 沒有別的東西蓋著 */ show: boolean }) {
  const [seen, setSeen] = useState(0), { risky } = useReopen();
  if (!show || Date.now() - seen < REST) return null;
  const flawed = book.flaws.length > 0;
  return <aside className="unsaved" role="status"><b>書現在寫不進去</b>
    <p>{flawed ? risky ? `剛才有一個地方記錯了，後面的進度寫不進去。${UNKEPT}` : '剛才有一個地方記錯了。上次存好的還在，重新打開，會從那裡接著玩。' : '可能是手機滿了。先帶走一份，比較安心。遊戲會一直再試。'}</p>
    {/* 有一格不對就存不進去，不能先存再重新打開；存著的那份還在，直接打開就好 */}
    {flawed ? !risky && <button type="button" className="go" onClick={() => location.reload()}>重新打開</button> : <Take slot={book.slot} save={book.save} />}
    <button type="button" data-back className="quiet" onClick={() => setSeen(Date.now())}>收起來</button></aside>;
}
