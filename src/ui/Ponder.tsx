/** 手札「想一想」：讀完故事以後，想看才打開。寫不寫都可以，不評分、不算進度（docs/reflect.md） */
import { useState } from 'react';
import { files } from '../content/ponder/index.ts';
import { ponderFileSchema, type Ponder } from '../content/schema.ts';
import type { Pondering } from '../engine/ponder.ts';
import { plateOf } from './content.ts';
import { Face } from './Face.tsx';
import { LONGEST, thoughts } from './thoughts.ts';

export const ponders: readonly Ponder[] = files.flatMap((f) => ponderFileSchema.parse(f).ponders);

/** 還沒讀到對應的故事時整段不出現；也不寫還有幾則 */
export function PonderShelf({ list, onOpen }: { list: readonly Pondering[]; onOpen: (p: Pondering) => void }) {
  if (!list.length) return null;
  return <><h3 id="to-think">想一想</h3>
    <p className="soft">有些事，讀完了還會想。想看的時候再打開，不看也沒關係。</p>
    {list.map((p) => <button key={p.id} type="button" className="found" onClick={() => onOpen(p)}><span><b>{p.page.title}</b></span><span>{p.page.ask}</span></button>)}</>;
}

const day = (at: string) => new Date(at).toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' });

/** 寫下自己的想法。從前寫的收在底下，要自己點開，旁邊有人一起看的時候才不會直接露出來 */
function Mine({ book, id }: { book: string; id: string }) {
  const [text, setText] = useState(() => thoughts.draft(book, id)), [kept, setKept] = useState(() => thoughts.of(book, id)), [says, setSays] = useState('');
  const write = (words: string) => {
    const ok = thoughts.keep(book, id, words);
    if (ok) { setText(''); setKept(thoughts.of(book, id)); }
    setSays(ok ? '夾好了。以後想到別的，可以再寫一則。' : '這臺裝置現在存不下來。想留著的話，先抄在紙上。');
  };
  return <>
    <details className="done write"><summary><b>{kept.length ? '再寫一則' : '寫下我的想法'}</b></summary>
      <p className="soft">寫不寫都可以。字只留在這臺裝置，不會傳出去。</p>
      <textarea value={text} maxLength={LONGEST} rows={4} aria-label="我的想法" onChange={(e) => { setText(e.target.value); setSays(''); thoughts.hold(book, id, e.target.value); }} />
      <div className="row">{text.trim() ? <button type="button" className="go" onClick={() => write(text)}>寫好了</button>
        : ['我還不知道', '以後再想'].map((t) => <button key={t} type="button" className="quiet small" onClick={() => write(`${t}。`)}>{t}</button>)}</div>
      {says && <p className="soft" role="status">{says}</p>}
    </details>
    {kept.length > 0 && <details className="done"><summary><b>那時候寫的</b></summary>
      {kept.map((k) => <blockquote key={k.at} className="mine"><small>{day(k.at)}</small>{k.text}</blockquote>)}</details>}
  </>;
}

export function PonderPage({ of: { id, page }, book, speaks, onClose }: { of: Pondering; /** 這本書的代號 */ book: string; /** 小龍在身邊 */ speaks: boolean; onClose: () => void }) {
  return <section className="sheet ponder">
    <h2>{page.title}</h2>
    <div className="scroll">
      <p className="sample">{page.detail}</p>
      {speaks ? <div className="puzzled"><Face code="dragon" name={plateOf('dragon')} /><p>{page.dragon}</p></div> : <p className="ask">{page.ask}</p>}
      {page.fact && <p className="why"><b>一定要記住</b>{page.fact}</p>}
      <details className="done"><summary><b>聽聽{page.views[0]!.who}和{page.views[1]!.who}怎麼想</b></summary>
        {page.views.map((v) => <blockquote key={v.who}><b className="name">{v.who}</b>{v.text}</blockquote>)}</details>
      <details className="done"><summary><b>再讀一段</b>　{page.more.title}</summary><p className="sample">{page.more.text}</p></details>
      <Mine book={book} id={id} />
      <details className="done"><summary><b>和家人一起讀</b></summary><p className="sample">{page.family}</p>
        <p className="soft">你寫過的字不會出現在這裡。要不要說給家人聽，由你決定。</p></details>
    </div>
    <button type="button" className="go" data-back onClick={onClose}>夾回去</button>
  </section>;
}
