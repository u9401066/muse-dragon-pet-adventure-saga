/** 從下面升起來的短紙條：測繪、封住的路口、網路斷了、另一臺裝置有新進度 */
import { useState } from 'react';
import type { Zone } from '../content/schema.ts';
import { levelOf } from '../engine/growth.ts';
import type { Book } from '../save/book.ts';
import type { SaveData } from '../save/types.ts';
import type { Overlay } from './flow.ts';
import { Leave } from './Leave.tsx';
import { Choices } from './Quiz.tsx';
import { Take } from './Take.tsx';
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
      {done && <button type="button" className="go" onClick={() => { cheer(act({ type: 'survey', place }).gains); show(null); }}>記在地圖上</button>}
    </section></>
  );
}

export const Closed = ({ zone, onClose }: { zone: Zone; onClose: () => void }) =>
  <section className="sheet low"><h2>{zone.name}</h2><p>路口拉著一條麻繩，繩子上掛著一塊木牌：</p>
    <blockquote>{zone.closed ?? '前面的路還沒有開。先把手邊的事做完，再回來看看。'}</blockquote>
    <button type="button" className="go" onClick={onClose}>往回走</button></section>;

export const Waiting = ({ wait: { retry, gone, why }, onLater }: { /** 下載失敗了才有 retry */ wait: Wait; onLater: () => void }) =>
  <section className="sheet low top" role="status">{retry
    ? <><h2>這一頁還沒送到</h2><p>{gone ? '不是網路的問題，是遊戲少了一份檔案。你的進度都還在。請把這一頁拍下來，拿給大人看。' : '網路好像斷了。你的進度都還在。'}</p>{why && <small className="serial">{why}</small>}<div className="row"><button type="button" className="quiet" onClick={onLater}>等一下再說</button>
        <button type="button" className="go" onClick={retry}>再試一次</button></div></>
    : <p>翻到下一頁……</p>}</section>;

export const Conflict = ({ mine, other, onMine, onOther }: { mine: SaveData; other: SaveData; onMine: () => void; onOther: () => void }) =>
  <section className="sheet low top"><h2>另一臺裝置有新的進度</h2>
    <p>這本書在另一臺裝置上又往後翻了。要從哪一份繼續？沒選的那一份會被蓋掉。</p>
    <p className="soft">這裡：{levelOf(mine.dragon.xp)} 級　另一份：{levelOf(other.dragon.xp)} 級</p>
    <div className="row"><button type="button" className="quiet" onClick={onMine}>用這裡的</button>
      <button type="button" className="go" onClick={onOther}>用另一份</button></div></section>;

const REFRESHED = 'dragon-refreshed';
/** 這一頁是舊版，存著的那一本是新版寫的：先不寫，請人重新整理。整理過還是一樣，才讓孩子選擇接著寫 */
export function Newer({ onGoOn }: { onGoOn: () => void }) {
  const [tried] = useState(() => { try { return sessionStorage.getItem(REFRESHED) !== null; } catch { return true; } });
  const refresh = () => { try { sessionStorage.setItem(REFRESHED, '1'); } catch { /* 記不住也沒關係 */ } location.reload(); };
  return <section className="sheet low top" role="alert"><h2>遊戲更新了</h2>
    <p>這本書已經用新版的遊戲寫過，這一頁還是舊的。為了不弄丟新的內容，現在先不寫進去。</p>
    <p className="soft">{tried ? '重新整理還是看到這一頁，可以過幾分鐘再試。想先玩，也可以用這一版接著寫，新版寫的那一份會先收在「搬存檔與備份」。' : '重新整理，就能接著玩。剛才在這一頁走的一小段，可能要再走一次。'}</p>
    <div className="row">{tried && <button type="button" className="quiet" onClick={onGoOn}>先用這一版</button>}
      <button type="button" className="go" onClick={refresh}>重新整理</button></div></section>;
}

const REST = 600_000;
/** 連續存不進去時的短紙條。只在走路時出現，不擋路；存成功就不見了 */
export function Stuck({ book, show }: { book: Book; /** 沒有別的東西蓋著 */ show: boolean }) {
  const [seen, setSeen] = useState(0);
  if (!show || Date.now() - seen < REST) return null;
  const flawed = book.flaws.length > 0;
  return <aside className="unsaved" role="status"><b>書現在寫不進去</b>
    <p>{flawed ? '剛才有一個地方記錯了。上次存好的還在，重新打開，會從那裡接著玩。' : '可能是手機滿了。先帶走一份，比較安心。遊戲會一直再試。'}</p>
    {flawed ? <button type="button" className="go" onClick={() => location.reload()}>重新打開</button> : <Take slot={book.slot} save={book.save} />}
    <button type="button" className="quiet" onClick={() => setSeen(Date.now())}>收起來</button></aside>;
}
