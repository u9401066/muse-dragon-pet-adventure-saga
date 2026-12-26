import { gentleText } from '../../assets/gentle/display.ts';
/** 手札「任務」：現在跟著哪一件、下一步做什麼，其他的依「答應過、可以接、做完」分開（docs/quest-board.md） */
import type { ReactNode } from 'react';
import type { SaveData } from '../save/types.ts';
import { boardOf, type Task } from './aims.ts';
import { actNote, actTitle, told } from './saga.ts';
import { chapterTitle, quests } from './content.ts';
import { Paths } from './Paths.tsx';

/** 帶路：side 是要跟著的委託，null 表示回到主線 */
export type Lead = (task: Task, side: string | null) => void;
const titleOf = (id: string) => quests.find((q) => q.questId === id)?.title ?? chapterTitle(id);
const Steps = ({ t }: { t: Task }) => <p className="steps" aria-label={`第 ${t.step + 1} 步，共 ${t.steps} 步`}>{Array.from({ length: t.steps }, (_, i) => <i key={i} className={i < t.step ? 'past' : i === t.step ? 'now' : ''} />)}<span>第 {t.step + 1} 步，共 {t.steps} 步</span></p>;
const Tag = ({ t }: { t: Task }) => <span className={t.giver ? 'tag side' : 'tag'}>{t.giver ? '委託' : '主線'}</span>;

export function Tasks({ save, here, onLead, reread, listen, onTable, onAgain }: { save: SaveData; here: string; onLead: Lead; reread: (id: string) => ReactNode; listen: (id: string) => ReactNode; /** 回桌邊再選一樣 */ onTable: () => void; onAgain: (id: string) => void }) {
  const b = boardOf(save, here), { now, main } = b, past = told(save.progress);
  const lead = (t: Task) => onLead(t, t.giver ? t.id : null);
  /** 委託可以再走一次，走完才換上新的結果。主線一幕接一幕，只能重讀 */
  const again = (id: string) => quests.some((q) => q.questId === id && q.thread !== 'main') && <button type="button" className="quiet small" onClick={() => onAgain(id)}>{save.progress.story[id]?.again ? '接著走' : '再走一次'}</button>;
  const where = (t: Task) => `${t.zone === here ? '就在這裡' : t.place}${t.giver ? `，${gentleText(t.giver)}` : ''}`;
  return <>
    {now ? <article className="task following">
      <p className="over">現在正在做</p>
      <h3><Tag t={now} />{gentleText(now.title)}</h3>
      <p className="soft">{where(now)}</p>
      {actNote(now.id)?.before && <p className="why">{actNote(now.id)!.before}</p>}
      {now.next && <p className="next"><b>下一步</b>{gentleText(now.next)}</p>}
      <Steps t={now} />
      <div className="row"><button type="button" className="go small" onClick={() => lead(now)}>{now.zone !== here ? `往${now.place}走` : now.object ? '帶我去' : '自己去找'}</button></div>
      {now.zone === here && !now.object && <p className="soft">這一步要靠自己找線索，地圖上不會標出來。</p>}
      {reread(now.id)}
    </article> : <p>{b.shut ? '這本書闔上了。下面還有人在等你。' : '適合你程度的主線都走完了。下面還有人在等你。'}</p>}
    {b.table && <article className="task"><h3>{gentleText(titleOf(b.table))}</h3><p className="soft">想再看看，桌上的三樣東西都還在。</p><button type="button" className="quiet small" onClick={onTable}>回到桌邊</button> {b.shut && reread(b.table)}</article>}

    {past.length > 0 && <details className="done saga"><summary><b>主線回顧</b>　{past.length} 幕</summary>
      {past.map((a) => <article key={a.id}><h3>{actTitle(a.id)}</h3><p>{gentleText(a.after)}</p></article>)}
      <p className="still"><b>還要再查</b>{past.at(-1)!.still}</p></details>}

    {b.following && main && <article className="task"><h3><Tag t={main} />{gentleText(main.title)}</h3><p className="soft">{where(main)}</p><p>{main.next && gentleText(main.next)}</p>
      <button type="button" className="quiet small" onClick={() => onLead(main, null)}>先做主線</button></article>}
    {b.halfway.map((t) => <article key={t.id} className="task"><h3><Tag t={t} />{gentleText(t.title)}</h3><p className="soft">{where(t)}，走到一半</p><p>{t.next && gentleText(t.next)}</p>{reread(t.id)}</article>)}

    <h3 className="head">{b.following ? '其他答應過的事' : '答應過的事'}<small>{b.taken.length} 件</small></h3>
    {b.resting !== null && <p className="soft">這一段路，先把眼前這件事走完。{b.resting > 0 ? `答應過的 ${b.resting} 件事都收在手札裡，做到哪裡都記著` : '別人的事先記著'}，之後再接著做。</p>}
    {b.resting === null && b.taken.length === 0 && <p className="soft">{b.following ? '除了正在做的這件，沒有別的了。' : '還沒有答應過誰。頭上有藍色記號的人，正想找人幫忙。'}</p>}
    {b.taken.map((t) => <article key={t.id} className="task"><h3><Tag t={t} />{gentleText(t.title)}</h3><p className="soft">{where(t)}</p>
      <p>{t.note && gentleText(t.note)}</p>{t.next && <p className="next"><b>下一步</b>{gentleText(t.next)}</p>}<Steps t={t} />
      <button type="button" className="quiet small" onClick={() => lead(t)}>先做這件事</button> {reread(t.id)}</article>)}

    <h3 className="head">有人想找你幫忙<small>{b.open.length} 件</small></h3>
    {b.open.length === 0 && <p className="soft">去過的地方，現在沒有人在等。</p>}
    {b.open.map((t) => <div key={t.id} className="ask-for"><span><b>{gentleText(t.giver ?? t.title)}</b><small>{t.zone === here ? '就在這裡' : t.place}</small></span>{t.zone === here && t.object && <button type="button" className="quiet small" onClick={() => onLead(t, b.following ?? null)}>去問問看</button>}</div>)}

    {b.done.length > 0 && <details className="done"><summary><b>已經完成</b>　{b.done.reduce((n, z) => n + z.ids.length, 0)} 件</summary>
      {b.done.map((z) => <details key={z.zone}><summary>{z.name}　<small>委託 {z.side}／{z.all}</small></summary>
        {z.ids.map((id) => <article key={id}><p><b>{gentleText(titleOf(id))}</b></p>{reread(id)} {again(id)} {listen(id)}<Paths id={id} progress={save.progress} /></article>)}</details>)}
    </details>}
    {b.ahead.length > 0 && <details className="done"><summary><b>還沒去的地方</b>　{b.ahead.length} 處</summary>
      {b.ahead.map((z) => <p key={z.id}>{z.name}{z.shut && <small className="soft">　{z.shut}</small>}</p>)}</details>}
  </>;
}
