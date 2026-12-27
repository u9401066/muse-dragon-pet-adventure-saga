/** 孩子自己動手寫的幾格：填回缺的名字、報名字、替龍取名字，還有在頁邊寫一句（docs/main-g7.md） */
import { useContext, useRef, useState, type ReactNode } from 'react';
import type { StoryNode } from '../content/schema.ts';
import { DRAGON, NAME_MAX, ownName, UNNAMED } from '../engine/names.ts';
import { DeskContext } from './desk.ts';
import { Back } from './Leave.tsx';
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

type Writing = { node: Node<'write'>; back?: ReactNode; onDone: () => void };
export const Write = (p: Writing) => (p.node.keep === 'name' ? <Sign {...p} /> : p.node.keep === 'dragon' ? <Christen {...p} /> : <Margin {...p} />);

export const NameLine = ({ label, text, onText, empty }: { label: string; text: string; onText: (text: string) => void; empty: string }) => <input value={text} maxLength={NAME_MAX} autoComplete="off" aria-label={label} placeholder={empty} onChange={(e) => onText(e.target.value)} />;

/** 孩子的名字。第一次是小聲告訴蛋裡的聲音，後來是親手簽在輪值表上；簽的時候不替他填 */
function Sign({ node, back, onDone }: Writing) {
  const { name, sign } = useContext(DeskContext), [text, setText] = useState(''), known = !!node.first && !!ownName(name, UNNAMED.player);
  if (known) return <section className="sheet write"><h2 className="ask">{node.prompt}</h2><p className="soft">你從前說過了，它還記得。</p><div className="row">{back}<button type="button" className="go" onClick={onDone}>繼續</button></div></section>;
  return (
    <section className="sheet write">
      <h2 className="ask">{node.prompt}</h2>
      {node.hint && <p className="soft">{node.hint}</p>}
      <NameLine label="你的名字" text={text} onText={setText} empty={node.first ? '你想讓它怎麼叫你' : '綽號也可以'} />
      <p className="soft">名字只會留在這本書裡。</p>
      <div className="row">{back}<button type="button" className="go" disabled={!text.trim()} onClick={() => { sign(text, node.first); onDone(); }}>{node.first ? '小聲說' : '寫好了'}</button></div>
    </section>
  );
}

/** 替龍取名字。取過的先放在格子裡，可以照舊，也可以改 */
function Christen({ node, back, onDone }: Writing) {
  const { dragon: had, callDragon } = useContext(DeskContext), [text, setText] = useState(had);
  return (
    <section className="sheet write">
      <h2 className="ask">{node.prompt}</h2>
      {node.hint && <p className="soft">{node.hint}</p>}
      <NameLine label="龍的名字" text={text} onText={setText} empty="你想怎麼叫牠" />
      {!had && <p><button type="button" className="quiet" onClick={onDone}>先叫{DRAGON}</button></p>}
      <div className="row">{back}<button type="button" className="go" disabled={!text.trim()} onClick={() => { if (text.trim() !== had) callDragon(text); onDone(); }}>就叫這個</button></div>
    </section>
  );
}

/** 取名卡片剛出現，這麼久以內按「先不要」不算（毫秒） */
export const ASK_HOLD = 400;
/** 走到認名那一幕，還沒替牠取名字的，問這麼一次。取好就翻開故事；先不要也翻開，以後不再問。按返回是先走開，沒有回答，下次再問 */
export function AskName({ onSkip, onLeave }: { onSkip: () => void; onLeave: () => void }) {
  const { callDragon } = useContext(DeskContext), [text, setText] = useState('');
  // 這張卡片蓋在剛按過的「查看」上面，連點的第二下會落在「先不要」。只問一次，不能這樣就算答過
  const born = useRef(performance.now()), skip = () => { if (performance.now() - born.current >= ASK_HOLD) onSkip(); };
  return (
    <><Back to={onLeave} /><section className="sheet low write">
      <h2 className="ask">要不要替牠取個名字？</h2>
      <p className="soft">現在大家都叫牠{DRAGON}。你心裡是不是早就有一個自己的叫法？寫下來，以後就這樣叫牠。也可以先不要，以後點左下角的旅伴，在「狀態」頁也能取。</p>
      <NameLine label="龍的名字" text={text} onText={setText} empty="你想怎麼叫牠" />
      <div className="row"><button type="button" className="quiet" onClick={skip}>先不要</button><button type="button" className="go" disabled={!text.trim()} onClick={() => callDragon(text)}>就叫這個</button></div>
    </section></>
  );
}

/** 在書頁邊寫一句話。不進存檔，也不會傳出去 */
function Margin({ node, back, onDone }: Writing) {
  const [text, setText] = useState(() => margin.read());
  return (
    <section className="sheet write">
      <h2 className="ask">{node.prompt}</h2>
      {node.hint && <p className="soft">{node.hint}</p>}
      <textarea value={text} maxLength={120} rows={4} aria-label="寫在頁邊的話" onChange={(e) => setText(e.target.value)} />
      <p className="soft">這句話只留在這臺裝置上，不會傳給別人。</p>
      <div className="row">{back}<button type="button" className="go" onClick={() => { margin.write(text.trim()); onDone(); }}>{text.trim() ? '寫好了' : '先空著'}</button></div>
    </section>
  );
}
