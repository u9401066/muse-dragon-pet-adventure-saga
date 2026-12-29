/** 往回看：把讀過的對話、信與選擇重新翻一遍。對話中隨時能開，手札裡也能從頭重讀 */
import { useContext, useLayoutEffect, useRef, type ReactNode } from 'react';
import type { StoryNode } from '../content/schema.ts';
import type { Flow, Told } from '../engine/retell.ts';
import { gentle } from '../../assets/gentle/mode.ts';
import { gentleName, gentleText } from '../../assets/gentle/display.ts';
import { faceOf, taleArt } from './art.ts';
import { foeById, plateOf, type Script } from './content.ts';
import { Plate } from './Plate.tsx';
import { named } from '../engine/names.ts';
import { nested } from '../engine/quotes.ts';
import { DeskContext } from './desk.ts';
import { DragonNow } from './DragonFigure.tsx';
import { Entry } from './Entry.tsx';
import { Face } from './Face.tsx';
import { Lookout } from './LookoutCall.tsx';

// 只改閱讀時顯示的字，孩子取的名字、作答和劇情紀錄都照原樣保留。
const display = (text: string) => nested(gentle() ? gentleText(text) : text);
const paras = (text: string) => text.split('\n\n').map((p, i) => <p key={i} className={p.includes('\n') ? 'verse' : undefined}>{p}</p>);

/** 重演往事的標籤：哪些是我們試排的，哪些當年真的發生過 */
const MARKS = { tried: '我們試排的', record: '當年真的發生過' } as const;
const markOf = (n: StoryNode | undefined) => (n && 'mark' in n ? n.mark : undefined);
export const Mark = ({ of, prev }: { of: StoryNode; prev?: StoryNode | undefined }) => { const m = markOf(of); return m && m !== markOf(prev) ? <p className={`mark ${m}`}>{MARKS[m]}</p> : null; };

/** 一格旁白或對話，排成小說的一段。同一個人接著說，不重複寫名字 */
export function Para({ story, id, node, prev, faces = false, children }: { story: Script; id: string; node: Flow; /** 前一格 */ prev?: StoryNode | undefined; /** 名字旁邊放小頭像 */ faces?: boolean; children?: ReactNode }) {
  const names = useContext(DeskContext), art = taleArt(story.id, id), who = node.type === 'line' && !(prev?.type === 'line' && prev.speaker === node.speaker) ? node.speaker : null, name = who && plateOf(who, story, id, names.dragon);
  const mark = markOf(node);
  return <><Mark of={node} prev={prev} />{art && <Plate src={art} />}{node.type === 'narration' && node.show && (node.show === 'lookout' ? <Lookout /> : <DragonNow />)}
    {who && <p className="speaker">{faces && <Face code={faceOf(who, story.cast)} name={name!} expr={node.type === 'line' ? node.expr : undefined} />}<b>{name}</b></p>}
    <p className={`${node.type === 'line' ? 'says' : 'tells'}${mark ? ` ${mark}` : ''}`}>{children ?? named(display(node.text), names)}</p></>;
}

function One({ t: { id, node, chosen, open }, prev, story }: { t: Told; prev?: StoryNode | undefined; story: Script }) {
  const art = taleArt(story.id, id);
  switch (node.type) {
    case 'narration': case 'line': return <Para story={story} id={id} node={node} prev={prev} />;
    case 'tale': case 'passage': return <article><h3>{display(node.title)}</h3>{art && <Plate src={art} />}{paras(display(node.text))}</article>;
    case 'choice': return <><Mark of={node} prev={prev} /><p className="soft">{display(node.prompt)}{chosen && <><br />你選了：{display(chosen)}</>}</p></>;
    case 'testify': return <article><Mark of={node} prev={prev} /><p className="soft">{display(node.prompt)}</p>{node.claims.map((c) => <p key={c.text}><b>{plateOf(node.speaker, story, id)}</b>　{display(c.text)}</p>)}</article>;
    case 'recall': return <article><p className="soft">{display(node.prompt)}</p>{/* 還沒填完，不能先看到答案 */ !open && <p>{display(node.answer)}</p>}</article>;
    case 'write': return <p className="soft">{display(node.prompt)}</p>;
    case 'order': return <p className="soft">{display(node.prompt)}</p>;
    case 'mend': return <p className="soft">{display(node.prompt)}</p>;
    case 'battle': {
      const foe = foeById(node.foe);
      return <p className="soft">你在這裡遇上了{gentle() ? gentleName(foe.id, foe.name) : foe.name}。</p>;
    }
    case 'close': return <><h3>{display(node.title)}</h3><Entry text={display(node.entry)} /></>;
    case 'ending': return <><h3>{display(node.title)}</h3>{art && <Plate src={art} />}<Entry text={display(node.entry)} /></>;
    default: return null;
  }
}

/** latest：從最近的一句看起，往上捲是更早的 */
export function Retelling({ story, told, latest, done, onClose }: { story: Script; told: readonly Told[]; latest?: boolean; done: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (latest && box.current) box.current.scrollTop = box.current.scrollHeight; }, []);
  return (
    <section className="sheet letter retell">
      <h2>{display(story.title)}</h2>
      {latest && <p className="soft">往上捲，可以看更早說過的話。</p>}
      <div className="scroll" ref={box} tabIndex={0}>
        {told.map((t, i) => <div key={i} className={i > 0 && told[i - 1]!.beat !== t.beat ? 'told next' : 'told'}><One t={t} prev={told[i - 1]?.beat === t.beat ? told[i - 1]!.node : undefined} story={story} /></div>)}
      </div>
      <button type="button" className="go" data-back onClick={onClose}>{done}</button>
    </section>
  );
}
