import { gentleText } from '../../assets/gentle/display.ts';
/** 手札「任務」：現在做哪一件、主線走到哪裡、手上有哪些線索、委託，最後是做完的事（docs/quest-board.md） */
import type { ReactNode } from 'react';
import type { SaveData } from '../save/types.ts';
import { boardOf, type Task } from './aims.ts';
import { cluesOf } from './clues.ts';
import { Clues } from './Clues.tsx';
import { chapterTitle, quests } from './content.ts';
import { type Count, pilesOf, sagaOf, type Stop } from './events.ts';
import { Past } from './Past.tsx';
import { Jumps } from './Ribbon.tsx';
import { actNote } from './saga.ts';

/** 帶路：side 是要跟著的委託，null 表示回到主線 */
export type Lead = (task: Task, side: string | null) => void;
const titleOf = (id: string) => quests.find((q) => q.questId === id)?.title ?? chapterTitle(id);
const Steps = ({ t }: { t: Task }) => <p className="steps" aria-label={`第 ${t.step + 1} 步，共 ${t.steps} 步`}>{Array.from({ length: t.steps }, (_, i) => <i key={i} className={i < t.step ? 'past' : i === t.step ? 'now' : ''} />)}<span>第 {t.step + 1} 步，共 {t.steps} 步</span></p>;
const Tag = ({ side }: { side: boolean }) => <span className={side ? 'tag side' : 'tag'}>{side ? '委託' : '主線'}</span>;
const Head = ({ to, title, note }: { to?: string; title: string; note?: string }) => <h3 className="head" id={to && `to-${to}`}>{title}{note && <small>{note}</small>}</h3>;
const Meter = ({ done, all }: Count) => <span className="meter" aria-hidden="true"><i style={{ width: `${all ? (done / all) * 100 : 0}%` }} /></span>;

const how = (s: Stop) => (s.state === 'done' ? (s.done < s.all ? `走完了，還有 ${s.all - s.done} 幕可以補看` : `走完了，一共 ${s.all} 幕`) : s.state === 'now' ? `走到第 ${s.next} 幕，一共 ${s.all} 幕` : s.why || '還沒去');

export function Tasks({ head, save, here, onLead, reread, listen, onTable, onAgain }: { head: ReactNode; save: SaveData; here: string; onLead: Lead; reread: (id: string) => ReactNode; listen: (id: string) => ReactNode; /** 回桌邊再選一樣 */ onTable: () => void; onAgain: (id: string) => void }) {
  const b = boardOf(save, here), { now, main } = b, saga = sagaOf(save), piles = pilesOf(save), clues = cluesOf(save.progress);
  const lead = (t: Task) => onLead(t, t.giver ? t.id : null), ended = piles.reduce((n, z) => ({ acts: n.acts + z.main.done, errands: n.errands + z.side.done }), { acts: 0, errands: 0 });
  /** 委託可以再走一次，走完才換上新的結果。主線一幕接一幕，只能重讀 */
  const again = (id: string) => quests.some((q) => q.questId === id && q.thread !== 'main') && <button type="button" className="quiet small" onClick={() => onAgain(id)}>{save.progress.story[id]?.again ? '接著走' : '再走一次'}</button>;
  const where = (t: Task) => `${t.zone === here ? '就在這裡' : t.place}${t.giver ? `，${gentleText(t.giver)}的委託` : ''}`;
  const asking = [...new Set(b.open.map((t) => t.zone))].map((zone) => b.open.filter((t) => t.zone === zone));
  return <section className="sheet">{head}
    <Jumps list={[['now', '正在做', 0], ['saga', '主線', 0], ['clue', '線索', clues.filter((c) => !c.answer).length], ['ask', '委託', b.taken.length + b.open.length], ...(piles.length ? [['past', '回顧', 0] as const] : [])]} />
    <div className="scroll">
      <div id="to-now">{now ? <article className="task following">
        <p className="over">現在正在做</p>
        <h3><Tag side={!!now.giver} />{gentleText(now.title)}</h3>
        <p className="soft">{where(now)}</p>
        {actNote(now.id)?.before && <p className="why"><b>為什麼要去</b>{actNote(now.id)!.before}</p>}
        {now.giver && now.note && <p className="why"><b>發生了什麼</b>{gentleText(now.note)}</p>}
        {now.next && <p className="next"><b>下一步</b>{gentleText(now.next)}</p>}
        <Steps t={now} />
        <div className="row"><button type="button" className="go small" onClick={() => lead(now)}>{now.zone !== here ? `往${now.place}走` : now.object ? '帶我去' : '自己去找'}</button>{reread(now.id)}</div>
        {now.zone === here && !now.object && <p className="soft">這一步要靠自己找線索，地圖上不會標出來。</p>}
      </article> : <p>{b.shut ? '這本書闔上了。下面還有人在等你。' : '適合你程度的主線都走完了。下面還有人在等你。'}</p>}</div>
      {b.table && <article className="task"><h3>{gentleText(titleOf(b.table))}</h3><p className="soft">想再看看，桌上的三樣東西都還在。</p><button type="button" className="quiet small" onClick={onTable}>回到桌邊</button> {b.shut && reread(b.table)}</article>}

      <Head to="saga" title="主線走到哪裡" note={`${saga.done}／${saga.all} 幕`} />
      <p className="soft">這一冊叫〈{saga.title}〉。</p>
      <Meter done={saga.done} all={saga.all} />
      <ol className="stops">{saga.stops.map((s) => <li key={s.id} className={s.state}><b>{s.name}</b><small>{how(s)}</small></li>)}</ol>
      {saga.last && <p className="still"><b>上一幕知道的事</b>{gentleText(saga.last.after)}<b>還要再查</b>{saga.last.still}</p>}
      {b.following && main && <article className="task"><h3><Tag side={false} />{gentleText(main.title)}</h3><p className="soft">{where(main)}</p>{main.next && <p className="next"><b>下一步</b>{gentleText(main.next)}</p>}
        <button type="button" className="quiet small" onClick={() => onLead(main, null)}>先做主線</button></article>}
      {b.halfway.map((t) => <article key={t.id} className="task"><h3><Tag side={!!t.giver} />{gentleText(t.title)}</h3><p className="soft">{where(t)}，走到一半</p>{t.next && <p className="next"><b>下一步</b>{gentleText(t.next)}</p>}{reread(t.id)}</article>)}

      <Clues list={clues} />

      <Head to="ask" title={b.following ? '其他答應過的委託' : '答應過的委託'} note={`${b.taken.length} 件`} />
      {b.resting !== null && <p className="soft">這一段路，先把眼前這件事走完。{b.resting > 0 ? `答應過的 ${b.resting} 件事都收在手札裡，做到哪裡都記著` : '別人的事先記著'}，之後再接著做。</p>}
      {b.resting === null && b.taken.length === 0 && <p className="soft">{b.following ? '除了正在做的這件，沒有別的了。' : '現在沒有答應過、還沒做完的事。'}</p>}
      {b.taken.map((t) => <article key={t.id} className="task"><h3><Tag side={!!t.giver} />{gentleText(t.title)}</h3><p className="soft">{where(t)}</p>
        <p>{t.note && gentleText(t.note)}</p>{t.next && <p className="next"><b>下一步</b>{gentleText(t.next)}</p>}<Steps t={t} />
        <button type="button" className="quiet small" onClick={() => lead(t)}>先做這件事</button> {reread(t.id)}</article>)}

      <Head title="還沒問過的人" note={`${b.open.length} 位`} />
      <p className="soft">{b.open.length ? '他們頭上有藍色記號，好像有事想請你幫忙。走過去問問看，才知道是什麼事。' : '去過的地方，現在沒有人在等。'}</p>
      {asking.map((list) => <div key={list[0]!.zone} className="asking"><p><b>{list[0]!.zone === here ? '就在這裡' : `在${list[0]!.place}`}</b></p>
        {list.map((t) => <div key={t.id} className="ask-for"><b>{gentleText(t.giver ?? t.title)}</b>{t.zone === here && t.object && <button type="button" className="quiet small" onClick={() => onLead(t, b.following ?? null)}>去問問看</button>}</div>)}</div>)}

      {piles.length > 0 && <><Head to="past" title="做完的事" note={`主線 ${ended.acts} 幕，委託 ${ended.errands} 件`} />
        <p className="soft">點開一件事，看看那時候的插圖、發生了什麼、你選了什麼。</p>
        {piles.map((z, i) => <Past key={z.zone} pile={z} open={here ? z.zone === here : i === piles.length - 1} progress={save.progress} titleOf={titleOf} more={(id) => <>{reread(id)} {again(id)} {listen(id)}</>} />)}</>}
    </div>
  </section>;
}
