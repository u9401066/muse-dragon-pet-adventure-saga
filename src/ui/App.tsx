import { Words } from './Words.tsx';
/** 遊戲主畫面：最外面這一層。翻開書以後才看得到的在 Inside.tsx，另外一包；接線在 usePlay.ts，進度由 src/save 結算與保存 */
import { petName } from '../engine/names.ts';
import type { Backend } from '../save/book.ts';
import { useEffect } from 'react';
import { Arrive } from './Arrive.tsx';
import { useSteadyTaps } from './steady-tap.ts';
import { sound } from './audio.ts';
import { useBack } from './back.ts';
import { DeskContext, type Desk } from './desk.ts';
import { useSheetFocus } from './focus.ts';
import { parting } from './edition.ts';
import { Practice } from './Practice.tsx';
import { EditionContext, Renewed } from './Renewed.tsx';
import { Broken } from './Safe.tsx';
import { Conflict, Newer, Stuck, Waiting } from './Sheets.tsx';
import { latest, Title } from './Title.tsx';
import { type Play, usePlay } from './usePlay.ts';
import { BUILD, VERSION } from './version.ts';
import { finishedOf, Novel } from './book/Novel.tsx';
import { Truth } from './truth/doors.tsx';
import { readAll } from '../engine/novel.ts';
import { Inside } from './inside-door.tsx';
import { Toast } from './Toast.tsx';

/** 整個畫面的點擊聲；閱讀時換成翻頁聲 */
const click = (e: React.MouseEvent) => {
  const b = (e.target as Element).closest('button, label, .novel .tap');
  // 讀取靜音存檔時，等候讀檔的這次點擊也應保持安靜。
  if (b?.hasAttribute('data-muted')) return;
  sound.unlock();
  if (b) sound.play(b.matches('.bubble, .book .go, .letter .go, .tap') ? 'page' : 'tap');
};

const deskOf = ({ shelf: { save, act, book } }: Play): Desk => ({
  size: save?.settings.text ?? 'medium', resize: (size) => act({ type: 'text', size }),
  pace: save?.settings.pace ?? 'line', repace: (pace) => act({ type: 'pace', pace }),
  name: save?.player.name ?? '', sign: (name, first) => act({ type: 'sign', name, ...(first && { first }) }),
  dragon: petName(save?.dragon), figure: save?.dragon, callDragon: (name) => act({ type: 'callDragon', name }),
  markOf: (key) => book.current!.save.progress.marks[key], mark: (key, mark) => act({ type: 'bookmark', key, mark }),
});

/** backend：由外層提供存檔位置（Muse space）；沒有就自動選帳號或瀏覽器 */
export function App({ backend, onPlay }: { backend?: Backend | undefined; /** 檢查面板用（main.tsx），平常沒有 */ onPlay?: ((play: Play) => void) | undefined }) {
  const play = usePlay(backend), { shelf, notice, walk, trip, cover, overlay: o, show } = play;
  const { book, save, act } = shelf, { toast, wait } = notice, { free } = trip, { world, where, zone } = walk;
  useEffect(() => onPlay?.(play));
  useSheetFocus(o);
  // 真的離開以前先記下位置、存好
  useBack(!!o || !!wait, () => { notice.tell(parting(play.edition.risky)); trip.mark(); void book.current?.flush(); });
  const steady = useSteadyTaps(), desk = deskOf(play);

  return (<DeskContext.Provider value={desk}><EditionContext.Provider value={play.edition}>
    <main className="phone" data-text={desk.size} {...steady} onClick={click}>
      <Words page={o}><div ref={walk.stage} className="stage" />
      {where === 'title' && <Title slots={shelf.slots} where={shelf.backend?.where ?? 'none'} ready={!!world} failed={walk.failed} tries={walk.tries} onAgain={walk.retry} error={shelf.error}
        onOpen={(i) => { const s = shelf.slots![i]; if (s && 'save' in s) cover.openBook(i, s.save); }} onNew={cover.begin} onDrawn={(last) => void cover.settle(last)} onAhead={() => void cover.ahead()}
        onLettered={play.lettered} onPractice={() => play.lettered(() => show({ kind: 'practice' }))} onNovel={() => play.novel()} onTruth={(who) => play.truth(who)} onRetry={shelf.list} onRemove={shelf.remove} onTake={shelf.take} fresh={play.edition.fresh} />}
      {free && play.edition.fresh && !toast && !book.current?.stuck && <Renewed onLater={play.edition.later} />}

      {/* 翻開書的那一刻，場景先發出地名，Inside 才掛上。所以要從封面就等著，不能放進 Inside */}
      <Arrive show={where === 'zone' && o?.kind !== 'battle'} />
      {save ? <Inside play={play} save={save} /> : <Toast notice={notice} overlay={o} free={free} />}

      {o?.kind === 'practice' && <Practice save={null} onAnswer={() => { /* 從封面進來的不留紀錄 */ }} onClose={() => show(null)} />}
      {o?.kind === 'novel' && <Novel save={save ? (readAll(save.progress) ? save : null) : finishedOf(shelf.slots)} onClose={() => show(o.back ? { kind: 'panel', tab: o.back } : null)} />}
      {o?.kind === 'truth' && <Truth who={o.who} save={save ?? latest(shelf.slots)?.save ?? null} onClose={() => show(o.back ? { kind: 'panel', tab: o.back } : null)} />}
      </Words>
      {wait && <Waiting wait={wait} onLater={notice.later} />}
      {where !== 'title' && book.current?.state === 'conflict' &&
        <Conflict book={book.current} here={where === 'zone' ? zone.name : '路上'} onOther={cover.backToTitle} />}
      {where !== 'title' && book.current?.state === 'newer' && <Newer onGoOn={() => void book.current!.goOn()} />}
      {where !== 'title' && book.current?.stuck && <Stuck book={book.current} show={free} />}
      {/* 蓋住整個畫面，排在最後面，返回才不會按到底下看不見的關閉鈕 */}
      {walk.lost && <Broken />}
      <small className="stamp" aria-hidden="true">{VERSION}・{BUILD}</small>
    </main></EditionContext.Provider></DeskContext.Provider>
  );
}
