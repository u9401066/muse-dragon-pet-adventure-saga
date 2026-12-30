import { dragonBeside } from './met.ts';
import { useLookup } from './Words.tsx';
import { RubbingBook } from '../../assets/ui/legacy/Legacy.tsx';
import { gentleText } from '../../assets/gentle/display.ts';
import { available, practiceSet } from '../../assets/gentle/quiz.ts';
/** 旅人手札：任務與見聞。見聞收著撿到的文字（書庫短篇，docs/reading.md）、證物、世界的變化、木章與走過的大道 */
import { StationAlbum } from '../../assets/maps/station-fit/Album.tsx';
import { taleArt } from './art.ts';
import { STATION, PORTRAIT } from './art-list.ts';
import { EchoBook } from '../../assets/map/memory/Book.tsx';
import { MendList } from './Mend.tsx';
import { Changes } from './Changes.tsx';
import { FoeBook, metFoes } from './FoeBook.tsx';
import type { Seek } from './FoeHome.tsx';
import { CropShelf } from './Plot.tsx';
import { StoneShelf } from './Stones.tsx';
import { WaysideBook } from './Wayside.tsx';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { HeardBook } from './Overheard.tsx';
import { lookedAt, pastPages, stampOf, stations, roadPages } from './realm.ts';
import { isSea, type Reading as Text } from '../content/schema.ts';
import { finished, seaOpen, shelf } from '../engine/library.ts';
import { evidenceOf, stateOf } from '../engine/quest.ts';
import type { SaveData } from '../save/types.ts';
import { handIn, heardIn, missedIn, pageOf, ponders, quests, readings, scriptOf, scripts, tales, zones } from './content.ts';
import { retell } from '../engine/retell.ts';
import { dragonSpeaks, ponderings, type Pondering } from '../engine/ponder.ts';
import { Practice } from './Practice.tsx';
import { PonderPage, PonderShelf } from './Ponder.tsx';
import { Retelling } from './Retelling.tsx';
import { walked } from './road/walk.ts';
import { Page, Reading } from './StoryPanel.tsx';
import { Jumps } from './Ribbon.tsx';
import { type Lead, Tasks } from './Tasks.tsx';
import { missedCount } from './pages.ts';
import { voice } from './voice.ts';
import { memory } from './knight.ts';
import { metNoOne } from './met.ts';
import { useReturn } from './focus.ts';
import { still } from './motion.ts';
import { SeaShelf } from './SeaCard.tsx';
import { Sand } from './sand/Door.tsx';
import { type Note, NotePage, NoteShelf, notesOf } from './Notes.tsx';

const GENRE: Record<Text['genre'], string> = { tale: '傳說', letter: '書信', record: '紀錄', guide: '須知', notice: '告示', ballad: '歌謠', bestiary: '生靈志', debate: '爭論' };

/** 手札的前兩頁：任務、見聞。第三頁「練習」在 Practice.tsx，寫錯的題接在它下面 */
export function Journal({ head, tab, here, onGo, save, onLead, onAnswer, onDictate, onTable, onAgain, onSeek }: { /** 面板的分頁列 */ head: ReactNode; tab: 'tasks' | 'finds'; here: string; onGo: (id: string) => void; onLead: Lead; save: SaveData; onAnswer: (id: string, choice: number) => void; onDictate: (script: string) => void; onTable: () => void; /** 把做完的事再走一次 */ onAgain: (id: string) => void; /** 帶路去找住下來的失名者 */ onSeek?: Seek }) {
  const lookup = useLookup();
  const [proof, setProof] = useState<ReturnType<typeof evidenceOf>[number] | null>(null);
  const [open, setOpen] = useState<Text | null>(null);
  const [slip, setSlip] = useState<Note | null>(null);
  const [again, setAgain] = useState<string | null>(null);
  const [think, setThink] = useState<Pondering | null>(null);
  /** 沙盤〈水往哪裡流〉開著 */
  const [sand, setSand] = useState(false);
  const { progress } = save;
  useReturn(sand || !!(open ?? slip ?? again ?? think ?? proof));
  if (sand) return <Sand still={still() || save.settings.reducedMotion} onClose={() => setSand(false)} />;
  if (open) return <Reading key={open.readingId} keep={open.readingId} node={{ ...open, hand: handIn(open) }} grade={open.grade} ink={open.readingId.startsWith('e') ? 'east' : undefined} found={open.found} translation={open.translation} known={finished(open, progress)} onAnswer={onAnswer} onLeave={() => setOpen(null)} onDone={() => { if (open.remark && !finished(open, progress)) setSlip({ id: open.readingId, from: open.title, of: open.remark }); setOpen(null); }} />;
  if (slip) return <NotePage note={slip} onClose={() => setSlip(null)} />;

  if (again) return <Retelling story={scriptOf(again)} told={retell(scriptOf(again), progress.story[again])} done="闔上這一篇" onClose={() => setAgain(null)} />;
  if (think) return <PonderPage of={think} book={save.sync.book} speaks={dragonSpeaks(progress)} onClose={() => setThink(null)} />;
  if (proof) return <Page node={proof} done="夾回去" esc onDone={() => setProof(null)} />;

  const { fresh, read } = shelf(readings.filter((r) => !isSea(r)), save.player.grade, progress), sea = seaOpen(progress) ? shelf(readings.filter(isSea), save.player.grade, progress) : undefined;
  const done = [...read, ...(sea?.read ?? [])];
  const proofs = tab === 'finds' ? evidenceOf(scripts, progress) : [], notes = tab === 'finds' ? notesOf(progress) : [], thinks = tab === 'finds' ? ponderings(ponders, progress) : [];
  const people = quests.flatMap((x) => (x.remembers && stateOf(x, progress) === 'done' ? [x.remembers] : []));
  const stamps = stations.filter((s) => save.progress.flags.includes(stampOf(s.id)));
  const roads = walked(progress.roads);
  const listen = (id: string) => heardIn(scriptOf(id)).some((h) => available(h) && voice.canSay(h.key)) && <button type="button" className="quiet small" onClick={() => onDictate(id)}>{memory.away ? '練聽寫' : '和希爾薇練聽寫'}</button>;
  /** 已經讀過的部分，可以從頭再讀 */
  const reread = (id: string) => progress.story[id] && retell(scriptOf(id), progress.story[id]).length > 0 && <button type="button" className="quiet small" onClick={() => setAgain(id)}>從頭重讀</button>;
  const row = (r: Text) => (
    <button key={r.readingId} type="button" className="found" onClick={() => setOpen(r)}>
      <span><b>{gentleText(r.title)}</b><small>{GENRE[r.genre]}{progress.marks[r.readingId] ? '　讀到一半' : finished(r, progress) && '　讀過了'}</small></span><span>{r.found}</span>
    </button>
  );
  if (tab === 'tasks') return <Tasks head={head} save={save} here={here} onLead={onLead} reread={reread} listen={listen} onTable={onTable} onAgain={onAgain} />;
  return <section className="sheet">{head}
    <Jumps list={[['found', '紙頁', fresh.length + (sea?.fresh.length ?? 0)], ['note', '小註', notes.length], ['sea', '海語', 0], ['proof', '證物', proofs.length], ...(thinks.length ? [['think', '想一想', 0] as const] : []), ['foes', '失名者', 0], ['road', '足跡', 0]]} />
    <div className="scroll">
      <button type="button" className="found" onClick={e => lookup({ word: '', meaning: '' }, e.currentTarget)}><span><b>隨身辭典</b><small>查字詞</small></span><span>輸入想查的字，或在文章裡按住一個詞。</span></button>
      <button type="button" className="found" onClick={() => setSand(true)}><span><b>水往哪裡流</b><small>沙盤</small></span><span>推高一座山，挖低一條溝，看水自己找路。</span></button>
      <h3 id="to-found">撿到的文字</h3>
      <p className="soft">{fresh.length > 0 ? memory.away || metNoOne(progress) ? '路上撿到的紙頁，都夾在這裡。讀完一張，又會翻出一張。' : '路上撿到的紙頁，希爾薇都替你夾在這裡。讀完一張，又會翻出一張。' : '夾著的紙頁都讀完了。再往前走，還會撿到新的。'}</p>
      {fresh.map(row)}
      <h3>寫著海語的</h3>
      {sea ? sea.fresh.map(row) : <p className="soft">海民也會留下紙頁，寫的是海語。走到靠海的地方，就撿得到。</p>}
      {sea?.fresh.length === 0 && <p className="soft">海語的紙頁都讀完了。</p>}
      {done.length > 0 && <details className="done"><summary><b>讀過的</b>　{done.length} 篇</summary>{done.map(row)}</details>}
      <RubbingBook />
      <StoneShelf flags={progress.flags} />
      <NoteShelf list={notes} onOpen={setSlip} />
      <SeaShelf save={save} />
      <h3 id="to-proof">證物</h3>
      <p className="soft">{proofs.length > 0 ? '讀過的信、帳本和抄件都收在這裡。有人說的話和它對不上的時候，再拿出來看。' : '還沒有證物。讀過的信和帳本會收在這裡。'}</p>
      {proofs.map((n) => <button key={n.title} type="button" className="found" onClick={() => setProof(n)}><span><b>{n.title}</b></span><span>{n.text.replaceAll('\n', ' ').slice(0, 34)}……</span></button>)}
      <PonderShelf list={thinks} onOpen={setThink} />
      <h3 id="to-foes">失名者圖鑑{metFoes(progress).length > 0 && <small>　{metFoes(progress).length} 種</small>}</h3>
      <FoeBook progress={progress} {...(onSeek && { onSeek })} />
      <h3 id="to-road">走過的地方</h3>
      <MendList mended={progress.mended} />
      <Changes progress={progress} here={here} onGo={onGo} />
      <EchoBook progress={progress} zones={zones} here={here} onGo={onGo} />
      <HeardBook save={save} />
      {stamps.length > 0 && <><h3>旅行木章</h3><StationAlbum stamps={stamps} art={STATION} portraits={PORTRAIT} /><p className="soft">收了 {stamps.length} 枚。王國的大道旁，一共有 {stations.length} 個小站。</p>
        {tales.filter((t) => t.station && progress.story[t.taleId]).map((t) => <p key={t.taleId}>〈{gentleText(t.title)}〉{progress.story[t.taleId]!.ending ? '' : '　還沒聽完'} {reread(t.taleId)}</p>)}</>}
      {roads.length > 0 && <h3>走過的大道</h3>}
      {roads.map((r) => <article key={r.id}><p><b>{r.name}</b></p><p className="soft">{r.end ? '從這頭走到了那頭' : `最遠走到${r.far}`}，路邊的小路看過 {r.forks} 條，一共有 10 條。</p>
        {tales.filter((t) => t.region === r.id && t.stop && progress.story[t.taleId]).sort((a, b) => a.stop! - b.stop!).map((t) => <p key={t.taleId}>〈{gentleText(t.title)}〉{progress.story[t.taleId]!.ending ? '' : '　還沒聽完'} {reread(t.taleId)}</p>)}</article>)}
      <CropShelf grown={progress.grown} />
      <WaysideBook flags={progress.flags} withDragon={dragonBeside(save)} />
      {people.length > 0 && <h3>想起來的人</h3>}
      {people.map((p) => <article key={p.name}><p><b>{p.name}</b></p><p>{p.note}</p></article>)}
      {stamps.length + roads.length + people.length === 0 && !progress.flags.some(f=>f.startsWith(lookedAt('field-')) || f.startsWith(lookedAt('glimpse-'))) && ![...roadPages, ...pastPages].some((w) => progress.flags.includes(lookedAt(w.id))) && <p className="soft">走過的大道、收到的旅行木章和想起來的人，都會記在這裡。</p>}
    </div>
  </section>;
}

/** 接在「練習」下面：寫錯的題。只有戰鬥和練習的選擇題會排回來（docs/difficulty.md 第 5 節），別的要說清楚去哪裡再試 */
export function Missed({ save, onOpen }: { save: SaveData; /** 翻回那一頁 */ onOpen: (id: string) => void }) {
  const missed = practiceSet(missedIn(save.progress.wrongBook));
  return <><h3 id="to-missed">寫錯的題{missedCount(save) > 0 && <small>　{missed.length} 題</small>}</h3>
    {missed.length === 0 ? <p>第一頁寫著：「錯了，就寫下來。」後面的羊皮紙還是空白的。</p> : <>
      <p className="soft">再答一次，答對了，這一條就會劃掉。戰鬥和練習的選擇題，劃掉以後過幾天還會再來找你。文章題、聽寫和動手題不會自己回來，想試的時候再試。</p>
      {missed.map((q) => <article key={q.id}><p>{gentleText(q.prompt)}</p><p><b>{q.real && '還沒回來以前：'}{gentleText(q.right)}</b></p><p className="soft">{gentleText(q.explanation)}</p>
        {q.page ? <button type="button" className="quiet small" id={`page-${q.id}`} aria-label={`翻回那一頁：${gentleText(q.prompt)}`} onClick={() => onOpen(q.id)}>翻回那一頁</button>
          : q.word !== undefined ? <p className="soft">想再聽，就翻到「任務」，找「練聽寫」。</p> : q.judge && <p className="soft">想再寫，就在上面挑同一科、同一個年級的「動手題」。</p>}</article>)}</>}</>;
}

/** 手札的「練習」，和從寫錯的題翻回去的那一頁 */
export function Drill({ head, save, onAnswer }: { head: ReactNode; save: SaveData; onAnswer: (id: string, given: number | string, strike?: true) => void }) {
  const [id, setId] = useState<string | null>(null), page = id ? pageOf(id) : undefined, close = () => setId(null);
  useReturn(!!page);
  // 回到剛才那一條；答對劃掉了，就停在「寫錯的題」開頭
  const last = useRef<string | null>(null);
  useEffect(() => { if (!id && last.current) (document.getElementById(`page-${last.current}`) ?? document.getElementById('to-missed'))?.scrollIntoView({ block: 'start' }); last.current = id; }, [id]);
  if (page) return <Reading key={id} alone known keep={page.keep} node={page.node} grade={page.grade} art={page.art && taleArt(page.art.script.id, page.art.node)} translation={page.translation} onAnswer={onAnswer} onLeave={close} onDone={close} />;
  return <Practice head={head} below={<Missed save={save} onOpen={setId} />} save={save} onAnswer={onAnswer} />;
}
