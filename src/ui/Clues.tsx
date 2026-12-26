/** 手札「任務」裡的線索：同一個謎的碎片排在一起，還沒解開的攤開，解開的收起來 */
import type { Clue } from './clues.ts';

const One = ({ c }: { c: Clue }) => <><ol className="clue">{c.got.map((t) => <li key={t}>{t}</li>)}{c.more && <li className="lack">還有沒找到的線索。</li>}</ol>
  {c.answer && <p className="still"><b>解開了</b>{c.answer}</p>}</>;

export function Clues({ list }: { list: readonly Clue[] }) {
  const open = list.filter((c) => !c.answer), solved = list.filter((c) => c.answer);
  return <>
    <h3 id="to-clue" className="head">手上的線索{open.length > 0 && <small>{open.length} 條還沒解開</small>}</h3>
    {list.length === 0 && <p className="soft">還沒有線索。走完一段故事，知道的事會照順序記在這裡。</p>}
    {open.map((c, i) => <details key={c.id} className="done" open={i === open.length - 1}><summary><b>{c.title}</b>　知道 {c.got.length} 件事</summary><p className="why">{c.ask}</p><One c={c} /></details>)}
    {solved.length > 0 && <details className="done"><summary><b>解開的</b>　{solved.length} 個</summary>{solved.map((c) => <article key={c.id}><h3>{c.title}</h3><One c={c} /></article>)}</details>}
  </>;
}
