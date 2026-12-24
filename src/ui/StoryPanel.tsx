/** 劇情：旁白、對話、殘卷與閱讀題、選擇。逐節點走完一段劇本 */
import { useEffect, useState } from 'react';
import type { StoryChapter, StoryNode } from '../content/schema.ts';
import { portraitOf, taleArt } from './art.ts';
import { nameOf } from './content.ts';
import { Choices, useShuffled } from './Quiz.tsx';
import { dataUri, FIGURES } from './world/figures.ts';

type Passage = Extract<StoryNode, { type: 'passage' }>;

export function Bubble({ who, art, expr, text, onNext }: { who?: string | undefined; art?: string | undefined; expr?: string | undefined; text: string; onNext: () => void }) {
  const portrait = art ? portraitOf(art, expr) : undefined;
  return (
    <button type="button" className="bubble" onClick={onNext}>
      {portrait ? <span className={`portrait ${art}`}><img src={portrait} alt="" /></span>
        : art && FIGURES[art] && <span className={`face ${art}`}><img src={dataUri(FIGURES[art])} alt="" /></span>}
      <span className="words">{who && <b>{who}</b>}<span>{text}</span></span>
      <i className="more" aria-hidden="true">▾</i>
    </button>
  );
}

type Term = { word: string; meaning: string };

/** 可點生難詞的長文 */
function Prose({ text, terms, onWord }: { text: string; terms: readonly Term[]; onWord: (t: Term) => void }) {
  const split = terms.length ? new RegExp(`(${terms.map((g) => g.word).join('|')})`) : null;
  return <>{text.split('\n\n').map((p, i) => (
    <p key={i} className={p.includes('\n') ? 'verse' : undefined}>{split ? p.split(split).map((s, k) => {
      const g = terms.find((t) => t.word === s);
      return g ? <button key={k} type="button" className="term" onClick={() => onWord(g)}>{s}</button> : s;
    }) : p}</p>
  ))}</>;
}

function Page({ node, found, art, tale, done, onDone, onLeave }: { found?: string | undefined; onLeave?: (() => void) | undefined; node: { title: string; text: string; glossary?: Term[] | undefined }; art?: string | undefined; tale?: boolean; done: string; onDone: () => void }) {
  const [word, setWord] = useState<Term | null>(null);
  return (
    <section className={tale ? 'sheet letter tale' : 'sheet letter'}>
      <h2>{node.title}</h2>
      {found && <p className="soft">{found}</p>}
      <div className="scroll">
        {art && <img className="plate" src={art} alt="" />}
        <Prose text={node.text} terms={node.glossary ?? []} onWord={setWord} />
      </div>
      {word && <p className="gloss" role="status"><b>{word.word}</b>　{word.meaning}</p>}
      {onLeave ? <div className="row"><button type="button" className="quiet" onClick={onLeave}>先夾回去</button><button type="button" className="go" onClick={onDone}>{done}</button></div>
        : <button type="button" className="go" onClick={onDone}>{done}</button>}
    </section>
  );
}

/** 一篇文字與它的題目。found、onLeave 只有手札裡的短篇會用到 */
export function Reading({ node, found, onDone, onLeave, onAnswer }: { node: Pick<Passage, 'title' | 'text' | 'glossary' | 'questions'>; found?: string; onLeave?: () => void; onDone: () => void; onAnswer: (id: string, choice: number) => void }) {
  const [index, setIndex] = useState(-1);
  const [picked, setPicked] = useState<number[]>([]);
  const [letter, setLetter] = useState(true);
  const q = node.questions[Math.max(0, index)]!;
  const s = useShuffled(q.id, q.choices, q.answer);
  if (letter) return <Page node={node} found={found} onLeave={onLeave} done="我讀完了" onDone={() => { setLetter(false); setIndex((i) => Math.max(0, i)); }} />;
  const done = picked.includes(s.answer);
  return (
    <section className="sheet">
      <p className="count">〈{node.title}〉第 {index + 1} 題，共 {node.questions.length} 題</p>
      <h2 className="ask">{q.prompt}</h2>
      <Choices choices={s.choices} answer={s.answer} picked={picked} done={done} onPick={(i) => {
        // 只有第一次作答列入學習紀錄，之後可以一直試到對
        if (picked.length === 0) onAnswer(q.id, q.choices.indexOf(s.choices[i]!));
        setPicked((p) => [...p, i]);
      }} />
      {done && <p className="why">{q.explanation}</p>}
      <div className="row">
        <button type="button" className="quiet" onClick={() => setLetter(true)}>回頭再讀</button>
        {done && <button type="button" className="go" onClick={() => {
          if (index + 1 >= node.questions.length) return onDone();
          setIndex(index + 1); setPicked([]);
        }}>{index + 1 < node.questions.length ? '下一題' : '讀完了'}</button>}
      </div>
    </section>
  );
}

export function StoryPanel({ story, place, at, until, onAt, onAnswer, onBattle, onFlag, onStop, onEnding }: {
  story: StoryChapter; /** 結局按鈕上的地名 */ place: string;
  at: string; until?: string | undefined;
  /** 走到新的節點，供存檔記住位置 */
  onAt: (id: string) => void; onAnswer: (id: string, choice: number) => void;
  onBattle: (foe: string, next: string) => void; onFlag: (flag: string) => void; onStop: () => void; onEnding: (id: string) => void;
}) {
  const [id, setId] = useState(at);
  const node = story.nodes[id]!;
  useEffect(() => { if (node.type === 'battle') onBattle(node.foe, node.next); else onAt(id); }, [id]);
  const go = (next: string) => (next === until ? onStop() : setId(next));
  switch (node.type) {
    case 'narration': return <Bubble key={id} text={node.text} onNext={() => go(node.next)} />;
    case 'line': return <Bubble key={id} who={nameOf(node.speaker)} art={node.speaker} expr={node.expr} text={node.text} onNext={() => go(node.next)} />;
    case 'tale': return <Page key={id} tale node={node} art={taleArt(story.chapterId, id)} done="翻到下一頁" onDone={() => go(node.next)} />;
    case 'passage': return <Reading key={id} node={node} onAnswer={onAnswer} onDone={() => go(node.next)} />;
    case 'choice': return (
      <section className="sheet low">
        <h2 className="ask">{node.prompt}</h2>
        <div className="choices">{node.options.map((o) => (
          <button key={o.next} type="button" className="choice" onClick={() => { for (const e of o.effects ?? []) if (e.kind === 'flag') onFlag(e.flag); go(o.next); }}>{o.text}</button>
        ))}</div>
      </section>
    );
    case 'ending': return (
      <section className="sheet low ending"><p className="count">寫回了這一頁</p><h2>{node.title}</h2>
        <button type="button" className="go" onClick={() => onEnding(node.endingId)}>看看{place}</button></section>
    );
    default: return null;
  }
}
