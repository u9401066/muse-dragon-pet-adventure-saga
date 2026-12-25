/** 往回看：把讀過的對話、信與選擇重新翻一遍。對話中隨時能開，手札裡也能從頭重讀 */
import { useLayoutEffect, useRef } from 'react';
import type { Told } from '../engine/retell.ts';
import { taleArt } from './art.ts';
import { foeById, nameOf, type Script } from './content.ts';
import { Plate } from './Plate.tsx';
import { Thought } from './Thought.tsx';

const paras = (text: string) => text.split('\n\n').map((p, i) => <p key={i} className={p.includes('\n') ? 'verse' : undefined}>{p}</p>);

function One({ t: { id, node, chosen }, story }: { t: Told; story: Script }) {
  const art = taleArt(story.id, id);
  switch (node.type) {
    case 'narration': return <>{art && <Plate src={art} />}<p>{node.text}</p></>;
    case 'line': return <>{art && <Plate src={art} />}<p><b>{nameOf(node.speaker, story.cast)}</b>　{node.text}</p></>;
    case 'tale': case 'passage': return <article><h3>{node.title}</h3>{art && <Plate src={art} />}{paras(node.text)}</article>;
    case 'choice': return <p className="soft">{node.prompt}{chosen && <><br />你選了：{chosen}</>}</p>;
    case 'testify': return <article><p className="soft">{node.prompt}</p>{node.claims.map((c) => <p key={c.text}><b>{nameOf(node.speaker, story.cast)}</b>　{c.text}</p>)}</article>;
    case 'order': return <p className="soft">{node.prompt}</p>;
    case 'mend': return <p className="soft">{node.prompt}</p>;
    case 'battle': return <p className="soft">你在這裡遇上了{foeById(node.foe).name}。</p>;
    case 'ending': return <><h3>{node.title}</h3>{node.thought && <Thought of={node.thought} />}</>;
    default: return null;
  }
}

/** latest：從最近的一句看起，往上捲是更早的 */
export function Retelling({ story, told, latest, done, onClose }: { story: Script; told: readonly Told[]; latest?: boolean; done: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (latest && box.current) box.current.scrollTop = box.current.scrollHeight; }, []);
  return (
    <section className="sheet letter retell">
      <h2>{story.title}</h2>
      {latest && <p className="soft">往上捲，可以看更早說過的話。</p>}
      <div className="scroll" ref={box} tabIndex={0}>
        {told.map((t, i) => <div key={i} className={i > 0 && told[i - 1]!.beat !== t.beat ? 'told next' : 'told'}><One t={t} story={story} /></div>)}
      </div>
      <button type="button" className="go" onClick={onClose}>{done}</button>
    </section>
  );
}
