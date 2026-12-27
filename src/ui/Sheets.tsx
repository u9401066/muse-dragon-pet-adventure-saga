/** 從下面升起來的短紙條：測繪、封住的路口、東西沒送到、另一臺裝置有新進度 */
import type { Zone } from '../content/schema.ts';
import { levelOf } from '../engine/growth.ts';
import type { SaveData } from '../save/types.ts';
import type { Overlay } from './flow.ts';
import { Leave } from './Leave.tsx';
import { Choices } from './Quiz.tsx';
import { UNKEPT, type Fault } from './edition.ts';
import { useReopen } from './Renewed.tsx';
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
  net: ['這一頁還沒送到', '網路好像斷了。'],
};
/** 存不起來的地方不能叫孩子重新打開 */
const STUCK: Partial<Record<Fault, string>> = { renewed: '先再試一次。', unread: '不是網路的問題，是裡面的字亂掉了。先再試一次；還是這樣，就把這一頁拍下來，拿給大人看。' };
export function Waiting({ wait: { retry, fault = 'net', why }, onLater }: { /** 下載失敗了才有 retry */ wait: Wait; onLater: () => void }) {
  const { risky, said, press } = useReopen();
  if (!retry) return <section className="sheet low top" role="status" data-back="hold"><p>翻到下一頁……</p></section>;
  const newer = fault === 'renewed', open = !risky && (newer || fault === 'unread');
  return <section className="sheet low top" role="status" data-back="hold"><h2>{FAULT[fault][0]}</h2>
    <p>{(risky && STUCK[fault]) || FAULT[fault][1]}{risky ? UNKEPT : '你的進度都還在。'}</p>{said && <p><b>{said}</b></p>}{why && !newer && <small className="serial">{why}</small>}
    <div className="row"><button type="button" data-back className="quiet" onClick={onLater}>等一下再說</button>{(!open || newer) && <button type="button" className={open ? 'quiet' : 'go'} onClick={retry}>再試一次</button>}</div>
    {open && <div className="row"><button type="button" className="go" onClick={press}>重新打開</button></div>}</section>;
}

export const Conflict = ({ mine, other, onMine, onOther }: { mine: SaveData; other: SaveData; onMine: () => void; onOther: () => void }) =>
  <section className="sheet low top" data-back="hold"><h2>另一臺裝置有新的進度</h2>
    <p>這本書在另一臺裝置上又往後翻了。要從哪一份繼續？沒選的那一份會被蓋掉。</p>
    <p className="soft">這裡：{levelOf(mine.dragon.xp)} 級　另一份：{levelOf(other.dragon.xp)} 級</p>
    <div className="row"><button type="button" className="quiet" onClick={onMine}>用這裡的</button>
      <button type="button" className="go" onClick={onOther}>用另一份</button></div></section>;
