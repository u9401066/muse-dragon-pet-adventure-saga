/** 真的有這種事：世界設定和手札小註，哪裡是真的、哪裡是編的、從哪裡查來的（docs/truth.md）。孩子只看得到讀過的；家長看得到全部，會先問 */
import { useEffect, useRef, useState } from 'react';
import { gentleText } from '../../../assets/gentle/display.ts';
import truthJson from '../../content/truth.json';
import type { Truth } from '../../content/truth.ts';
import { booksFor, shelf } from '../../engine/truth.ts';
import type { SaveData } from '../../save/types.ts';
import { Sketch } from '../Sketch.tsx';
import { readings } from '../content.ts';
import { bankOf, needPacks, savePacks } from '../packs.ts';
import type { Reader } from './doors.tsx';
import { type Place, places, slipsAt } from './slips.ts';
import { Sources } from './Sources.tsx';
import { Style } from './Style.tsx';

const ALL = truthJson.truths as unknown as readonly Truth[];
const GRADE: Record<number, string> = { 3: '三年級', 4: '四年級', 5: '五年級', 6: '六年級', 7: '國一' };
const MARK = { real: '真的有', adapted: '改編的', made: '遊戲編的' } as const;
type Progress = SaveData['progress'];

const One = ({ t }: { t: Truth }) => <details className="fact"><summary><b>{gentleText(t.what)}</b><i className={t.mark}>{MARK[t.mark]}</i></summary>
  {t.real && <p><b className="real">真的</b>{gentleText(t.real)}</p>}
  {t.adapted && <p><b className="adapted">改編的</b>{gentleText(t.adapted)}</p>}
  <p><b className="made">編的</b>{gentleText(t.made)}</p>
  {t.sources.length ? <><h4>從哪裡查來的</h4><Sources list={t.sources.map(({ from, ...s }) => ({ ...s, name: from }))} /></> : <p className="soft">這一條全部是編的，所以沒有來源。</p>}</details>;

function World({ progress, every }: { progress: Progress | null; every: boolean }) {
  /** 有幾條要讀完書庫的短文才出現，那一包可能還沒下載。拿不到就先算在「還有幾條」裡 */
  const [, ready] = useState(false);
  useEffect(() => { if (every || !progress) return; let on = true; void needPacks(booksFor(ALL, progress).map(bankOf)).then(() => { if (on) ready(true); }, () => undefined); return () => { on = false; }; }, [every, progress]);
  return <>{shelf(ALL, progress, every, readings).map(({ grade, list, left }) => <section key={grade}><h3>{GRADE[grade]}</h3>
    {list.map((t) => <One key={t.id} t={t} />)}
    {left > 0 && <p className="soft">{list.length ? '還有' : '有'} {left} 條，讀到那裡才會出現。</p>}</section>)}</>;
}

/** 一個地方的小註。家長的先收著，打開才下載那一包 */
function PlaceSlips({ place, progress }: { place: Place; progress: Progress | null }) {
  const [state, set] = useState<'shut' | 'wait' | 'ok' | 'lost'>('shut');
  const load = () => { set('wait'); void needPacks([place.pack]).then(() => set('ok'), () => set('lost')); };
  const [opened, show] = useState<Set<string>>(() => new Set());
  const list = state === 'ok' || progress ? slipsAt(place, progress) : [];
  return <details className="place" onToggle={(e) => { if (e.target === e.currentTarget && e.currentTarget.open && state === 'shut') load(); }}><summary><b>{place.name}</b>{list.length > 0 && <small>{list.length} 張</small>}</summary>
    {state === 'wait' && <p className="soft" role="status">正在找…</p>}
    {state === 'lost' && <div className="row"><p className="soft">現在拿不到。看一下網路，再試一次。</p><button type="button" className="quiet small" onClick={load}>再試一次</button></div>}
    {state === 'ok' && !list.length && <p className="soft">這裡沒有小註。</p>}
    {list.map((n) => <details key={n.id} className="fact" onToggle={e => {
      if (e.target !== e.currentTarget || !n.sketch) return;
      const on = e.currentTarget.open;
      show(previous => { const next = new Set(previous); if (on) next.add(n.id); else next.delete(n.id); return next; });
    }}><summary><b>{n.title}</b><small>{gentleText(n.from)}</small></summary>
      {n.sketch && opened.has(n.id) && <Sketch id={n.id} labels={n.sketch} />}
      <p>{gentleText(n.text)}</p><h4>從哪裡查來的</h4><Sources list={n.sources.map((url) => ({ url }))} /></details>)}</details>;
}

function Slips({ save, every }: { save: SaveData | null; every: boolean }) {
  const progress = every ? null : (save?.progress ?? null);
  /** 從首頁打開的時候，讀過的地方可能還沒下載 */
  const [state, set] = useState<'wait' | 'ok' | 'lost'>(every || !save ? 'ok' : 'wait'), [tries, retry] = useState(0);
  useEffect(() => { if (every || !save) return; let on = true; set('wait'); void needPacks(savePacks(save)).then(() => { if (on) set('ok'); }, () => { if (on) set('lost'); }); return () => { on = false; }; }, [every, save, tries]);
  if (state === 'wait') return <p className="soft" role="status">正在把小註排好…</p>;
  if (state === 'lost') return <><p>現在拿不到小註。看一下網路，再試一次。</p><button type="button" className="quiet" onClick={() => retry(tries + 1)}>再試一次</button></>;
  const shown = every ? places : progress ? places.filter((p) => slipsAt(p, progress).length) : [];
  if (!shown.length) return <p>你還沒有收到小註。有些故事讀完以後，會夾出一張小紙，那時候再回來看。</p>;
  return <>{[3, 4, 5, 6, 7].filter((g) => shown.some((p) => p.grade === g)).map((g) => <section key={g}><h3>{GRADE[g]}</h3>{shown.filter((p) => p.grade === g).map((p) => <PlaceSlips key={p.id} place={p} progress={progress} />)}</section>)}</>;
}

export default function Book({ save, who, onClose }: { save: SaveData | null; who: Reader; onClose: () => void }) {
  const [every, setEvery] = useState<boolean | null>(who === 'child' ? false : null), [tab, setTab] = useState<'world' | 'slips'>('world');
  const head = useRef<HTMLHeadingElement>(null), page = useRef<HTMLDivElement>(null);
  // 打開時停在標題，闔上就回到剛才按的那一顆。從設定頁來的，那一頁會整頁重開，原來的按鈕已經不在了，要等它排好再找同一顆
  useEffect(() => { const from = document.activeElement as HTMLElement | null; head.current?.focus({ preventScroll: true }); return () => { if (from?.isConnected && from !== document.body) from.focus({ preventScroll: true }); else setTimeout(() => document.querySelector<HTMLElement>('[data-truth]')?.focus()); }; }, []);
  useEffect(() => { page.current?.scrollTo(0, 0); }, [tab, every]);
  return <section className="sheet truth" role="dialog" aria-modal="true" aria-labelledby="truth-head"><Style />
    <header><button type="button" className="quiet" data-back onClick={onClose}>闔上</button><h2 id="truth-head" ref={head} tabIndex={-1}>真的有這種事</h2></header>
    {every === null ? <div className="scroll" ref={page}>
      <p>這裡寫著故事裡哪些是真的、哪些是編的，還有資料從哪裡查來。</p>
      <p>全部打開會提到後面的劇情。如果孩子還在讀，請大人自己看就好。</p>
      <button type="button" className="go" onClick={() => setEvery(true)}>全部打開</button>
      <button type="button" className="quiet" onClick={() => setEvery(false)}>只看孩子讀過的</button></div>
      : <><div className="kinds" role="group" aria-label="看哪一種">{([['world', '故事裡的事'], ['slips', '手札小註']] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
        <div className="scroll" ref={page}>
          <p className="soft">{tab === 'slips' ? '小註寫的都是真的世界的事。先挑地方，再挑一張，就看得到是從哪裡查來的。' : every ? '每一條都分開寫：哪裡是真的，哪裡是照著改的，哪裡是編的。' : '你讀過的故事裡，有些事在真的世界也有。每讀完一段，這裡就可能多一條。'}</p>
          {tab === 'world' ? <World progress={save?.progress ?? null} every={every} /> : <Slips key={String(every)} save={save} every={every} />}</div></>}
  </section>;
}
