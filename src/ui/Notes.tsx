/** 手札小註：讀完故事夾進來的一張紙，用現在的話說這件事在真實世界是什麼（docs/notes.md）。有手稿圖就畫在上面，標示的字由程式疊上去 */
import { lazy, Suspense, useMemo, useState } from 'react';
import { gentleText } from '../../assets/gentle/display.ts';
import marksJson from '../../assets/notes/marks.json';
import { again } from '../../assets/runtime/steady.ts';
import type { Remark as Slip } from '../content/schema.ts';
import { finished } from '../engine/library.ts';
import type { SaveData } from '../save/types.ts';
import { NOTE } from './art-list.ts';
import { readings, scripts } from './content.ts';
import { Plate } from './Plate.tsx';
import { AskReal } from './truth/doors.tsx';

/** 標示在圖上的位置：由左、由上算起的百分比，順序和小註的 labels 相同 */
const MARKS: Readonly<Record<string, readonly (readonly number[])[]>> = marksJson;
const KINDS = [['place', '地方與從前'], ['wild', '山海鳥獸'], ['why', '東西的道理'], ['word', '字與話'], ['life', '過日子']] as const;

/** 手稿圖。圖還沒畫好就不放，小註照樣能讀 */
function Sketch({ id, labels }: { id: string; labels: readonly string[] }) {
  const art = NOTE[id], at = MARKS[id];
  if (!art) return null;
  const pinned = at?.length === labels.length;
  return <figure className="sketch"><div><Plate src={art} />
    {pinned && labels.map((t, i) => <span key={t} style={{ left: `${at[i]![0]}%`, top: `${at[i]![1]}%` }}>{gentleText(t)}</span>)}</div>
    {!pinned && <figcaption>{labels.map(gentleText).join('、')}</figcaption>}</figure>;
}

/** 小註附的讀圖頁資料很多，翻開小註才下載。沒送到就不放，小註照樣能讀；下次翻開會再試 */
function SlipsOf({ id }: { id: string }) {
  const Slips = useMemo(() => lazy<typeof import('./slips.tsx').Slips>(() => again(() => import('./slips.tsx')).then((m) => ({ default: m.Slips }), () => ({ default: () => <></> }))), []);
  return <Suspense fallback={null}><Slips id={id} /></Suspense>;
}
export const Remark = ({ id, of }: { /** 故事代號，用來找手稿圖 */ id?: string; of: Pick<Slip, 'title' | 'text' | 'sketch'> & Partial<Pick<Slip, 'sources'>> }) => <aside className="remark"><small>手札小註</small><b>{of.title}</b>
  {id && of.sketch && <Sketch id={id} labels={of.sketch} />}<p>{gentleText(of.text)}</p>{of.sources && <AskReal urls={of.sources} />}{id && <SlipsOf id={id} />}</aside>;

export interface Note { id: string; from: string; of: Slip }
/** 收到的小註：故事走完、短篇讀完才會夾進來 */
export const notesOf = (p: SaveData['progress']): Note[] => [
  ...scripts.flatMap((s) => { const id = 'chapterId' in s ? s.chapterId : 'questId' in s ? s.questId : s.taleId; return s.remark && p.story[id]?.ending ? [{ id, from: s.title, of: s.remark }] : []; }),
  ...readings.flatMap((r) => (r.remark && finished(r, p) ? [{ id: r.readingId, from: r.title, of: r.remark }] : [])),
];

export const NotePage = ({ note, onClose }: { note: Note; onClose: () => void }) => <section className="sheet">
  <div className="scroll"><Remark id={note.id} of={note.of} /><p className="soft">夾在〈{gentleText(note.from)}〉後面。</p></div>
  <button type="button" className="go" data-back onClick={onClose}>夾回去</button></section>;

export function NoteShelf({ list, onOpen }: { list: readonly Note[]; onOpen: (n: Note) => void }) {
  const [kind, setKind] = useState<Slip['kind'] | null>(null), shown = kind ? list.filter((n) => n.of.kind === kind) : list;
  return <><h3 id="to-note">手札小註{list.length > 0 && <small>　{list.length} 張</small>}</h3>
    <p className="soft">{list.length ? '故事裡的事，有些在真的世界也找得到。讀完一篇，就會多一張。' : '還沒有小註。有些故事讀完以後，會夾出一張小紙，寫著它在真的世界是什麼。'}</p>
    {list.length > 5 && <div className="jumps" role="group" aria-label="挑一種來看">{KINDS.map(([k, t]) => { const n = list.filter((x) => x.of.kind === k).length; return n > 0 && <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{t}<small>　{n}</small></button>; })}</div>}
    {shown.map((n) => <button key={n.id} type="button" className="found" onClick={() => onOpen(n)}><span><b>{n.of.title}</b><small>{gentleText(n.from)}</small></span><span>{gentleText(n.of.text).slice(0, 34)}……</span></button>)}</>;
}
