import { GentleChoice } from '../../assets/gentle/Control.tsx';
/** 書封：選一本存檔繼續，或翻開新的一本 */
import { useEffect, useState, type ReactNode } from 'react';
import { readAll } from '../engine/novel.ts';
import type { Reader as Who } from './truth/doors.tsx';
import type { Backend } from '../save/book.ts';
import type { SaveData, TimeMode } from '../save/types.ts';
import { sound } from './audio.ts';
import { Carry } from './Carry.tsx';
import { Credits } from './Credits.tsx';
import { ForParents } from './ForParents.tsx';
import { zones } from './content.ts';
import { farOf } from './met.ts';
import { GAME } from './game.ts';
import { Outside } from './Outside.tsx';
import { Renewed } from './Renewed.tsx';
import { saveFile } from './Take.tsx';
import { textOf } from './vault.ts';
import { STAMP } from './version.ts';
import { BookName, Cover, Opening, SHOTS, useArt } from './Opening.tsx';
import type { Fault } from './edition.ts';
import { Late } from './Late.tsx';

/** broken：讀不懂的存檔，原檔保留；later：是更新的遊戲寫的 */
export type Slot = { save: SaveData } | { broken: true; raw: unknown; later: boolean } | null;
export const TIMES: readonly (readonly [TimeMode, string])[] = [['standard', '標準'], ['relaxed', '加長'], ['off', '不限時']];
const KEPT = { cloud: '進度存在你的帳號，換手機也能接著玩', device: '進度存在這臺裝置的瀏覽器', none: '這裡無法保存進度，關掉頁面就會重來' };
const day = (iso: string) => new Date(iso).toLocaleDateString('zh-TW', { month: 'long', day: 'numeric' });

export function TimeChoice({ value, onChange }: { value: TimeMode; onChange: (m: TimeMode) => void }) {
  return <fieldset><legend>作答時間</legend>{TIMES.map(([v, t]) => (
    <label key={v}><input type="radio" name="time" checked={value === v} onChange={() => onChange(v)} />{t}</label>))}</fieldset>;
}

export function SoundChoice({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <fieldset><legend>聲音</legend>{([[true, '開啟'], [false, '關閉']] as const).map(([v, t]) => (
    <label key={t}><input type="radio" name="sound" checked={on === v} onChange={() => onChange(v)} />{t}</label>))}</fieldset>;
}

/** 選新遊戲才先拿開場的圖；接著舊進度的人用不到 */
function Ahead({ src }: { src: string }) { useArt(src); return null; }

/** 首頁翻到哪一頁。front 是一打開看到的，其他都從那裡進去 */
type Leaf = 'front' | 'new' | 'load' | 'carry' | 'menu' | 'credits' | 'parents';
type Kept = { slot: number; save: SaveData };
export const placeOf = (save: SaveData): string => zones.find((z) => z.id === save.player.mapPos?.zone)?.name ?? '洛恩王國';
const keptIn = (slots: Slot[] | null): Kept[] => (slots ?? []).flatMap((s, slot) => (s && 'save' in s ? [{ slot, save: s.save }] : []));
/** 最近玩的那一本 */
export const latest = (slots: Slot[] | null): Kept | undefined => keptIn(slots).sort((a, b) => b.save.sync.updatedAt.localeCompare(a.save.sync.updatedAt))[0];

/** 讀取存檔：三本書排在一起，可以打開、刪掉，也能搬到別的裝置 */
export function Load({ slots, where, ready, onOpen, onRemove, onCarry, onBack }: { slots: Slot[]; where: Backend['where']; ready: boolean; onOpen: (slot: number) => void; /** 原檔收不起來時不會刪，回傳 false；sure 是孩子已經帶走原檔，還是要刪 */ onRemove: (slot: number, sure?: boolean) => Promise<boolean>; onCarry: () => void; onBack: () => void }) {
  const [drop, setDrop] = useState<number | null>(null), [stuck, setStuck] = useState<number[]>([]), [taken, setTaken] = useState<number[]>([]);
  /** 原檔收不起來，但孩子已經帶走一份 */
  const sure = (i: number) => stuck.includes(i) && taken.includes(i);
  const remove = (i: number) => { setDrop(null); void onRemove(i, sure(i)).then((ok) => { if (!ok) setStuck((all) => [...all, i]); }); };
  return <>
    {slots.map((s, i) => s && (
      <div key={i} className={s && 'broken' in s ? 'book torn' : 'book'}>
        {drop === i ? <>
          <p><b>要刪掉這本書嗎？</b>{'broken' in s ? sure(i) ? '原檔收不起來，刪掉以後，這臺裝置上就沒有了。先看看剛才帶走的那一份還在不在。' : '原檔會移到「搬存檔與備份」最下面。最好先按「帶走原檔」，以後還有機會救回來。' : where === 'device' ? '進度還會在「搬存檔與備份」裡留三十天，「想一想」寫的字會馬上刪掉。' : '刪掉後無法復原。'}</p>
          <button type="button" data-back className="quiet" onClick={() => setDrop(null)}>留著</button>
          <button type="button" className="quiet danger" onClick={() => remove(i)}>刪掉</button>
        </> : 'broken' in s ? <>
          <p><b>第 {i + 1} 本{s.later ? '是新版的遊戲寫的' : '讀不出來'}</b>{s.later ? '這一頁還是舊的。重新整理，就能翻開。' : '原本的內容還留著，沒有被改動。先帶走原檔，再到「搬存檔與備份」拿回前幾天的進度。'}</p>
          <div className="row">{s.later && <button type="button" className="go" onClick={() => location.reload()}>重新整理</button>}
            <button type="button" className="quiet" onClick={() => { saveFile('原檔', i, textOf(s.raw)); setTaken((all) => [...all, i]); }}>帶走原檔</button></div>
          {stuck.includes(i) && <p className="soft" role="status">{sure(i) ? '這臺裝置收不了原檔，所以先沒有刪。到「檔案」或「下載」裡看看，找得到帶走的那一份，再刪這一本。' : '原檔還收不起來，先沒有刪。請先按「帶走原檔」。'}</p>}
          {!(stuck.includes(i) && !sure(i)) && <details><summary>不要這一本了</summary><button type="button" className="quiet danger" onClick={() => setDrop(i)}>刪除</button></details>}
        </> : <>
          <button type="button" className="go" data-muted={quiet(s.save)} disabled={!ready} onClick={() => onOpen(i)}>
            <b>第 {i + 1} 本　{farOf(s.save)}</b>
            <span>{placeOf(s.save)}　{day(s.save.sync.updatedAt)}</span></button>
          <button type="button" className="quiet" aria-label={`刪除第 ${i + 1} 本`} onClick={() => setDrop(i)}>刪除</button>
        </>}
      </div>))}
    {slots.every((s) => !s) && <p>這裡還沒有存檔。</p>}
    <button type="button" className="quiet" onClick={onCarry}>搬存檔與備份</button>
    {/* 正在問要不要刪：返回先收起這一問 */}
    <button type="button" data-back={drop === null || undefined} className="quiet" onClick={onBack}>返回</button>
  </>;
}

/** 存檔關了聲音，按下去就不要先響一聲 */
const quiet = (save: SaveData) => !(sound.chosen ?? save.settings.sound) || undefined;

export function Title({ slots, where, ready, failed, tries = 0, onAgain, error, onOpen, onNew, onDrawn, onAhead, onLettered, onPractice, onNovel, onTruth, onRemove, onRetry, onTake, fresh = false }: {
  slots: Slot[] | null; where: Backend['where']; ready: boolean; /** boot：這臺裝置開不起來；其他的是遊戲世界還沒有送到 */ failed: Fault | 'boot' | null; tries?: number; /** 再抓一次遊戲世界 */ onAgain: () => void; error: boolean;
  onOpen: (slot: number) => void; onNew: (slot: number) => void; /** 封面的圖到了、也能按了：在背後先抓整套字型和隊伍的圖 */ onDrawn: (/** 最近玩的那一本 */ last?: SaveData) => void; /** 看開場時，在背後先準備第一章 */ onAhead: () => void; /** 要翻到字比封面多的頁：等整套字型到了，或決定先用手機的字型，才叫 then */ onLettered: (then: () => void) => void; onPractice: () => void; /** 翻開電子小說 */ onNovel: () => void; /** 真的有這種事 */ onTruth: (who: Who) => void; onRemove: (slot: number, sure?: boolean) => Promise<boolean>; onRetry: () => void; onTake: ((slot: number, save: SaveData) => Promise<boolean>) | null; /** 有新的一版 */ fresh?: boolean;
}) {
  /** 開場播完要做什麼：watch 回到選單，new 開新的一本 */
  const [opening, setOpening] = useState<'watch' | 'new' | null>(null);
  const [leaf, flip] = useState<Leaf>('front'), [drawn, setDrawn] = useState(false), [loud, setLoud] = useState(sound.on);
  // 書架也看過了才知道最近是哪一本
  useEffect(() => { if (drawn && ready && slots) onDrawn(last?.save); }, [drawn, ready, !!slots]);
  /** 遊戲世界很久還沒到，說一聲還在下載 */
  const [slow, setSlow] = useState(false);
  useEffect(() => { if (ready) return; const t = setTimeout(() => setSlow(true), 10_000); return () => clearTimeout(t); }, [ready]);
  /** 製作群和給家長的說明，字比封面多，等字型到了再翻。等的時候已經翻到別頁，就不要再翻 */
  const turn = (to: Leaf) => (to === 'credits' || to === 'parents' ? onLettered(() => flip((now) => (now === leaf ? to : now))) : flip(to));
  const empty = slots?.findIndex((s) => s === null) ?? -1, used = slots?.some((s) => s !== null) ?? false, last = latest(slots), read = keptIn(slots).some(({ save }) => readAll(save.progress));
  if (opening) return <Opening {...(opening === 'new' && { onLoaded: onAhead })} onDone={() => { const next = opening; setOpening(null); if (next === 'new') onNew(empty); }} />;
  const back = (to: Leaf = 'front') => <button type="button" data-back className="quiet" onClick={() => turn(to)}>返回</button>;
  const late = failed && failed !== 'boot' && <Late fault={failed} tries={tries} onRetry={onAgain} />;
  const noise = <SoundChoice on={loud} onChange={(on) => { sound.enable(on); setLoud(on); }} />;

  const pages: Record<Leaf, () => ReactNode> = {
    front: () => failed === 'boot' ? <p className="note">這臺裝置無法啟動遊戲畫面，請換一個瀏覽器再試。</p>
      : error ? <><p className="note">暫時讀不到存檔。你的進度沒有消失，請稍後再試。</p><button type="button" className="go" onClick={onRetry}>再試一次</button></>
      : !slots ? <p>正在找你的書…</p>
      : <>
        {where === 'none' && <p className="note">{KEPT.none}</p>}
        {late || (slow && !ready && <p role="status">還在下載，網路比較慢。請再等一下。</p>)}
        {last && !late && <div className="book"><button type="button" className="go" data-muted={quiet(last.save)} disabled={!ready} onClick={() => onOpen(last.slot)}>
          <b>{ready ? '繼續' : '準備中…'}</b><span>第 {last.slot + 1} 本 {placeOf(last.save)} {day(last.save.sync.updatedAt)}</span></button></div>}
        {read && <button type="button" className="quiet" onClick={onNovel}>讀《{GAME.name}》全書</button>}
        {!last && <button type="button" className="go" onClick={() => turn('new')}>新遊戲</button>}
      </>,
    new: () => <>
      <h2>新遊戲</h2>
      {empty < 0 ? <><p>三本存檔都用完了。先到「讀取存檔」刪掉一本，才能開新的。</p><div className="row">{back()}<button type="button" className="go" onClick={() => turn('load')}>讀取存檔</button></div></> : <>
        <p>王國的字正在一個一個消失。只有你，還看得見。</p>
        {late}
        <div className="row">{back()}<button type="button" className="go" disabled={!ready} onClick={() => setOpening('new')}>{ready ? '翻開第一頁' : '準備中…'}</button></div>
        {noise}<GentleChoice />
        <p className="soft">之後在遊戲裡的「設定」，隨時都能改。</p></>}
    </>,
    load: () => <><h2>讀取存檔</h2>{late}{slots ? <Load slots={slots} where={where} ready={ready} onOpen={onOpen} onRemove={onRemove} onCarry={() => turn('carry')} onBack={() => turn('front')} /> : back()}{slots && !error && <p className="soft">{KEPT[where]}</p>}</>,
    carry: () => slots && <><h2>搬存檔與備份</h2><Carry slots={slots} onTake={onTake} onBack={() => turn('load')} /></>,
    menu: () => <>
      <h2>選單</h2>
      <button type="button" className="quiet" onClick={onPractice}>學科練習</button>
      <button type="button" className="quiet" onClick={() => setOpening('watch')}>看開場</button>
      {slots && !error && <button type="button" className="quiet" onClick={() => turn('carry')}>搬存檔與備份</button>}
      <button type="button" className="quiet" onClick={() => turn('parents')}>給家長的說明</button>
      <button type="button" className="quiet" onClick={() => turn('credits')}>製作群與致謝</button>
      {noise}<GentleChoice />{back()}<p className="soft">{STAMP}</p>
    </>,
    parents: () => <>{back('menu')}<ForParents onTruth={() => onTruth('parent')} />{back('menu')}</>,
    credits: () => <>{back('menu')}<Credits finished={read} onNovel={onNovel} onTruth={() => onTruth('child')} /></>,
  };
  return (
    <section className="title">
      <Cover onDrawn={() => setDrawn(true)} />
      {leaf === 'new' && <Ahead src={SHOTS[0]!.image} />}
      <h1 className="book-name"><span><BookName /><small>{GAME.tagline}</small></span></h1>
      <div key={leaf} className={`binding ${leaf}`}>
        {pages[leaf]()}
        {leaf === 'front' && fresh && !late && <Renewed />}
        {leaf === 'front' && <Outside used={used} />}
        {leaf === 'front' && <div className="choices">
          {last && failed !== 'boot' && <button type="button" className="quiet" onClick={() => turn('new')}>新遊戲</button>}
          {used && failed !== 'boot' && <button type="button" className="quiet" onClick={() => turn('load')}>讀取存檔</button>}
          <button type="button" className="quiet" onClick={() => turn('menu')}>選單</button></div>}
      </div>
    </section>
  );
}
