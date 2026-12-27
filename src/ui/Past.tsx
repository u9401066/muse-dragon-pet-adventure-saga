/** 事件回顧：一個地方一疊，一件事一張。寫著結果、經過、當時的選擇，還能翻看過的插圖（docs/quest-board.md） */
import { type ReactNode, useState } from 'react';
import { gentleText } from '../../assets/gentle/display.ts';
import { pathsOf } from '../engine/paths.ts';
import type { SaveData } from '../save/types.ts';
import { Album } from './Album.tsx';
import { Entry } from './Entry.tsx';
import { type Pile, eventOf } from './events.ts';
import { Paths } from './Paths.tsx';
import { actNote } from './saga.ts';
import { shotsOf } from './shots.ts';

type Props = { progress: SaveData['progress']; titleOf: (id: string) => string; /** 重讀、再走一次、練聽寫 */ more: (id: string) => ReactNode };

/** 攤開了才去翻劇本，做完幾百件也不會慢 */
function Card({ id, n, progress, titleOf, more }: Props & { id: string; /** 主線第幾幕 */ n?: number }) {
  const [open, setOpen] = useState(false), e = open ? eventOf(id, progress) : undefined, note = actNote(id), shots = open ? shotsOf([id], progress.story) : [];
  return <details className="event" onToggle={(x) => { if (x.target === x.currentTarget) setOpen(x.currentTarget.open); }}>
    <summary>{n ? <small>第 {n} 幕</small> : null}<b>{gentleText(titleOf(id))}</b></summary>
    {e && <div>
      {shots.length > 0 && <Album shots={shots} />}
      {pathsOf(progress, id).length > 1 ? <Paths id={id} progress={progress} /> : <><p className="over">結果：{gentleText(e.result)}</p><Entry text={e.entry} /></>}
      {note && <p className="still"><b>這一幕知道的事</b>{gentleText(note.after)}</p>}
      {e.picks.length > 0 && <><p className="over">你那時候的選擇</p><ul className="said">{e.picks.map((p) => <li key={p.ask}><span>{gentleText(p.ask)}</span><b>{gentleText(p.said)}</b></li>)}</ul></>}
      {e.foes.length > 0 && <p className="soft">你替牠把名字喊回來：{e.foes.map(gentleText).join('、')}</p>}
      <div className="row">{more(id)}</div></div>}
  </details>;
}

/** 一個地方看過的插圖放在一起，從頭翻到尾 */
function Pictures({ ids, progress, titleOf }: Pick<Props, 'progress' | 'titleOf'> & { ids: readonly string[] }) {
  const [open, setOpen] = useState(false), shots = open ? shotsOf(ids, progress.story) : [];
  return <details className="event" onToggle={(x) => { if (x.target === x.currentTarget) setOpen(x.currentTarget.open); }}>
    <summary><b>在這裡看過的插圖</b></summary>
    {open && <div>{shots.length > 0 ? <Album shots={shots} titleOf={(id) => gentleText(titleOf(id))} /> : <p className="soft">這裡的故事還沒有插圖。</p>}</div>}
  </details>;
}

export function Past({ pile: z, open, ...rest }: Props & { pile: Pile; open: boolean }) {
  return <details className="done pile" open={open}>
    <summary><b>{z.name}</b><small>主線 {z.main.done}／{z.main.all} 幕{z.side.all > 0 && `，委託 ${z.side.done}／${z.side.all} 件`}</small></summary>
    <Pictures ids={[...z.acts.map((a) => a.id), ...z.errands]} {...rest} />
    {z.acts.length > 0 && <p className="kind">主線</p>}{z.acts.map((a) => <Card key={a.id} {...a} {...rest} />)}
    {z.errands.length > 0 && <p className="kind">委託</p>}{z.errands.map((id) => <Card key={id} id={id} {...rest} />)}
  </details>;
}
