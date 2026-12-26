/** 最後一卷的兩件事：把缺的名字填回去，還有自己寫一句（docs/main-g7.md） */
import { useContext, useState, type ReactNode } from 'react';
import type { StoryNode } from '../content/schema.ts';
import { DeskContext } from './desk.ts';
import { margin } from './storage.ts';

type Node<T extends StoryNode['type']> = Extract<StoryNode, { type: T }>;

/** 點字卡填進空格。填錯沒有懲罰，字卡退回來再試 */
export function Recall({ node, back, onDone }: { node: Node<'recall'>; back?: ReactNode; onDone: () => void }) {
  const size = [...node.answer].length, [put, setPut] = useState<number[]>([]), [says, setSays] = useState<string | null>(null), [done, setDone] = useState(false);
  const said = put.map((i) => node.tiles[i]).join('');
  const check = () => {
    if (said === node.answer) { setDone(true); setSays(node.explanation); return; }
    setSays(node.almost?.find((a) => a.text === said)?.reply ?? node.miss); setPut([]);
  };
  return (
    <section className="sheet recall">
      <h2 className="ask">{node.prompt}</h2>
      <div className="scroll">
        <div className="name-grid" aria-label="要填回去的名字">{Array.from({ length: size }, (_, i) => (
          <button key={i} type="button" className={put[i] === undefined ? '' : 'put'} disabled={done} aria-label={`第 ${i + 1} 個字${put[i] === undefined ? '，空白' : `，現在是${node.tiles[put[i]!]}`}`} onClick={() => setPut(put.slice(0, i))}>{node.tiles[put[i] ?? -1]}</button>))}</div>
        {!done && <div className="tiles">{node.tiles.map((c, i) => <button key={i} type="button" disabled={put.includes(i) || put.length === size} onClick={() => { setSays(null); setPut([...put, i]); }}>{c}</button>)}</div>}
        {!done && node.notes?.map((n) => <blockquote key={n.title}><b className="name">{n.title}</b><br />{n.quote}</blockquote>)}
      </div>
      {says && <p className="why" role="status">{says}</p>}
      {done ? <button type="button" className="go" onClick={onDone}>繼續</button>
        : <div className="row">{back}<button type="button" className="go" disabled={said === '' || (put.length < size && !node.almost?.some((a) => a.text === said))} onClick={check}>填上去</button></div>}
    </section>
  );
}

/** 簽名，或在書頁邊寫一句話。那句話不進存檔，也不會傳出去 */
export function Write({ node, back, onDone }: { node: Node<'write'>; back?: ReactNode; onDone: () => void }) {
  const { sign } = useContext(DeskContext), name = node.keep === 'name', [text, setText] = useState(() => (name ? '' : margin.read()));
  const done = () => { if (name) sign(text); else margin.write(text.trim()); onDone(); };
  return (
    <section className="sheet write">
      <h2 className="ask">{node.prompt}</h2>
      {node.hint && <p className="soft">{node.hint}</p>}
      {name ? <input value={text} maxLength={12} autoComplete="off" aria-label="你的名字" placeholder="綽號也可以" onChange={(e) => setText(e.target.value)} />
        : <textarea value={text} maxLength={120} rows={4} aria-label="寫在頁邊的話" onChange={(e) => setText(e.target.value)} />}
      <p className="soft">{name ? '名字只會印在這本書裡。' : '這句話只留在這臺裝置上，不會傳給別人。'}</p>
      <div className="row">{back}<button type="button" className="go" disabled={name && !text.trim()} onClick={done}>{name || text.trim() ? '寫好了' : '先空著'}</button></div>
    </section>
  );
}
