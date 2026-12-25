/** 旅人手札：任務、見聞、拾來的文字（書庫短篇，docs/reading.md）、證物、寫錯的題 */
import { StationAlbum } from '../../assets/maps/station-fit/Album.tsx';
import { STATION, PORTRAIT } from './art-list.ts';
import { EchoBook } from '../../assets/map/memory/Book.tsx';
import { Changes } from './Changes.tsx';
import { useState } from 'react';
import { stampOf, stations } from './realm.ts';
import { isSea, type Reading as Text } from '../content/schema.ts';
import { finished, seaOpen, shelf } from '../engine/library.ts';
import { evidenceOf, stateOf } from '../engine/quest.ts';
import type { SaveData } from '../save/types.ts';
import { heardIn, lookup, quests, readings, scriptOf, scripts, tales, zones } from './content.ts';
import { Companions, Guide } from './Guide.tsx';
import { type Keeping, Record } from './Record.tsx';
import { retell } from '../engine/retell.ts';
import { Retelling } from './Retelling.tsx';
import { walked } from './road/walk.ts';
import { Page, Reading } from './StoryPanel.tsx';
import { type Lead, Tasks } from './Tasks.tsx';
import { voice } from './voice.ts';

const GENRE: Record<Text['genre'], string> = { tale: '傳說', letter: '書信', record: '紀錄', guide: '須知', notice: '告示', ballad: '歌謠', bestiary: '生靈志', debate: '爭論' };

const TABS = [['tasks', '任務'], ['road', '見聞'], ['found', '拾來的文字'], ['proof', '證物'], ['missed', '練習'], ['party', '旅伴'], ['record', '存檔'], ['help', '怎麼玩']] as const;

export type JournalTab = (typeof TABS)[number][0];
export function Journal({ here, onGo, save, first = 'tasks', keep, onLead, onPractice, onAnswer, onDictate, onSkills, onClose }: { /** 打開技能樹 */ onSkills: () => void; here: string; onGo: (id: string) => void; onLead: Lead; onPractice: () => void; save: SaveData; first?: JournalTab | undefined; keep: Keeping; onAnswer: (id: string, choice: number) => void; onDictate: (script: string) => void; onClose: () => void }) {
  const [tab, setTab] = useState<JournalTab>(first);
  const [proof, setProof] = useState<ReturnType<typeof evidenceOf>[number] | null>(null);
  const [open, setOpen] = useState<Text | null>(null);
  const [again, setAgain] = useState<string | null>(null);
  const { progress } = save;
  if (open) return <Reading key={open.readingId} keep={open.readingId} node={open} found={open.found} translation={open.translation} known={finished(open, progress)} onAnswer={onAnswer} onLeave={() => setOpen(null)} onDone={() => setOpen(null)} />;

  if (again) return <Retelling story={scriptOf(again)} told={retell(scriptOf(again), progress.story[again])} done="闔上這一篇" onClose={() => setAgain(null)} />;
  if (proof) return <Page node={proof} done="夾回去" onDone={() => setProof(null)} />;

  const { fresh, read } = shelf(readings.filter((r) => !isSea(r)), save.player.grade, progress), sea = seaOpen(progress) ? shelf(readings.filter(isSea), save.player.grade, progress) : undefined;
  const missed = progress.wrongBook.flatMap((id) => { const q = lookup(id); return q ? [{ id, ...q }] : []; });
  const proofs = tab === 'proof' ? evidenceOf(scripts, progress) : [];
  const people = quests.flatMap((x) => (x.thread !== 'main' && x.remembers && stateOf(x, progress) === 'done' ? [x.remembers] : []));
  const stamps = stations.filter((s) => save.progress.flags.includes(stampOf(s.id)));
  const roads = walked(progress.roads);
  const listen = (id: string) => heardIn(scriptOf(id)).some((h) => voice.canSay(h.key)) && <button type="button" className="quiet small" onClick={() => onDictate(id)}>和希爾薇練聽寫</button>;
  /** 已經讀過的部分，可以從頭再讀 */
  const reread = (id: string) => progress.story[id] && retell(scriptOf(id), progress.story[id]).length > 0 && <button type="button" className="quiet small" onClick={() => setAgain(id)}>從頭重讀</button>;
  const row = (r: Text) => (
    <button key={r.readingId} type="button" className="found" onClick={() => setOpen(r)}>
      <span><b>{r.title}</b><small>{GENRE[r.genre]}{progress.marks[r.readingId] ? '　讀到一半' : finished(r, progress) && '　讀過了'}</small></span><span>{r.found}</span>
    </button>
  );
  return (
    <section className="sheet">
      <h2>旅人手札</h2>
      <div className="tabs" role="tablist">
        {TABS.map(([id, name]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{name}</button>)}
      </div>
      <div className="scroll">
        {tab === 'tasks' ? <Tasks save={save} here={here} onLead={onLead} reread={reread} listen={listen} /> : tab === 'road' ? <>
          <Changes progress={progress} here={here} onGo={onGo} />
          <EchoBook progress={progress} zones={zones} here={here} onGo={onGo} />
          {stamps.length > 0 && <><h3>旅行木章</h3><StationAlbum stamps={stamps} art={STATION} portraits={PORTRAIT} /><p className="soft">收了 {stamps.length} 枚。王國的大道旁，一共有 {stations.length} 個小站。</p>
            {tales.filter((t) => t.station && progress.story[t.taleId]).map((t) => <p key={t.taleId}>〈{t.title}〉{progress.story[t.taleId]!.ending ? '' : '　還沒聽完'} {reread(t.taleId)}</p>)}</>}
          {roads.length > 0 && <h3>走過的大道</h3>}
          {roads.map((r) => <article key={r.id}><p><b>{r.name}</b></p><p className="soft">{r.end ? '從這頭走到了那頭' : `最遠走到${r.far}`}，路邊的小路看過 {r.forks} 條，一共有 10 條。</p>
            {tales.filter((t) => t.region === r.id && t.stop && progress.story[t.taleId]).sort((a, b) => a.stop! - b.stop!).map((t) => <p key={t.taleId}>〈{t.title}〉{progress.story[t.taleId]!.ending ? '' : '　還沒聽完'} {reread(t.taleId)}</p>)}</article>)}
          {people.length > 0 && <h3>想起來的人</h3>}
          {people.map((p) => <article key={p.name}><p><b>{p.name}</b></p><p>{p.note}</p></article>)}
          {stamps.length + roads.length + people.length === 0 && <p>走過的大道、收到的旅行木章和想起來的人，都會記在這一頁。</p>}
        </> : tab === 'proof' ? <>
          <p className="soft">{proofs.length > 0 ? '讀過的信、帳本和抄件都收在這裡。有人說的話和它對不上的時候，再拿出來看。' : '還沒有證物。讀過的信和帳本會收在這裡。'}</p>
          {proofs.map((n) => <button key={n.title} type="button" className="found" onClick={() => setProof(n)}><span><b>{n.title}</b></span><span>{n.text.replaceAll('\n', ' ').slice(0, 34)}……</span></button>)}
        </> : tab === 'found' ? <>
          <p className="soft">{fresh.length > 0 ? '路上撿到的紙頁，希爾薇都替你夾在這裡。讀完一張，又會翻出一張。' : '夾著的紙頁都讀完了。再往前走，還會撿到新的。'}</p>
          {fresh.map(row)}
          <h3>寫著海語的</h3>
          {sea ? sea.fresh.map(row) : <p className="soft">海民也會留下紙頁，寫的是海語。走到靠海的地方，就撿得到。</p>}
          {sea?.fresh.length === 0 && <p className="soft">海語的紙頁都讀完了。</p>}
          {read.length + (sea?.read.length ?? 0) > 0 && <><h3>讀過的</h3>{[...read, ...(sea?.read ?? [])].map(row)}</>}
        </> : tab === 'party' ? <Companions save={save} onSkills={onSkills} /> : tab === 'record' ? <Record save={save} keep={keep} /> : tab === 'help' ? <Guide /> : <><p className="soft">想多練一點，自己挑科目和單元，不計時。</p><button type="button" className="go small" onClick={onPractice}>開始學科練習</button><h3>寫錯的題</h3>
          {missed.length === 0 ? <p>第一頁寫著：「錯了，就寫下來。」後面的羊皮紙還是空白的。</p> : <>
          <p className="soft">再遇到同一題並答對，這一條就會劃掉。</p>
          {missed.map((q) => <article key={q.id}><p>{q.prompt}</p><p><b>{q.right}</b></p><p className="soft">{q.explanation}</p></article>)}</>}</>}
      </div>
      <button type="button" className="go" onClick={onClose}>闔上</button>
    </section>
  );
}
