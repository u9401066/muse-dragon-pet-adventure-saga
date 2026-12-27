import { available } from '../../assets/gentle/quiz.ts';
/** 章末聽寫：希爾薇念一句，孩子把漏掉的字拼出來（docs/english-voice.md） */
import { useMemo, useState } from 'react';
import { spelled } from '../save/actions.ts';
import { sound } from './audio.ts';
import { gap, heardIn, type Heard, type Script } from './content.ts';
import { portraitOf } from './art.ts';
import { called } from '../engine/names.ts';
import { voice } from './voice.ts';
import { memory } from './knight.ts';
import { Leave } from './Leave.tsx';

const ROUND = 5;
const mix = <T,>(list: readonly T[]): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k]!, a[i]!]; } return a; };

/** 字母磚：答案的字母，加上兩個多餘的 */
function tiles(word: string): string[] {
  const own = [...spelled(word)], extra = mix([...'abcdefghiklmnoprstuwy'].filter((c) => !own.includes(c))).slice(0, 2);
  return mix([...own, ...extra]);
}

export function Dictation({ script, grade, seen, onAnswer, onDone }: { script: Script; grade: number; seen: Readonly<Record<string, number>>; onAnswer: (id: string, text: string) => void; onDone: () => void }) {
  // 先考沒答對過的
  const round = useMemo(() => { const all = mix(heardIn(script).filter((h) => available(h) && voice.canSay(h.key))); return [...all.filter((h) => !seen[h.id]), ...all.filter((h) => seen[h.id])].slice(0, ROUND); }, [script.id]);
  const [n, setN] = useState(-1);
  const [right, setRight] = useState(0);
  if (n < 0) return (
    <section className="sheet low">
      <h2>海語聽寫</h2><p>{memory.away ? `手札裡夾著幾句海語，有的字被水暈掉了。聽一聽，把漏掉的字拼回去。只有 ${round.length} 句。` : `希爾薇說：「海港那邊的人都講海語。我念一句，你把漏掉的字拼給我聽。只有 ${round.length} 句。」`}</p>
      <div className="row"><button type="button" data-back className="quiet" onClick={onDone}>下次再說</button><button type="button" className="go" onClick={() => { setN(0); voice.say(round[0]!); }}>好，開始吧</button></div>
    </section>
  );
  const h = round[n];
  if (!h) return (
    <section className="sheet low">
      <h2>{right === round.length ? '全部聽對了' : `聽對了 ${right} 句`}</h2>
      <p>{memory.away ? (right === round.length ? '一句都沒漏。' : '沒聽出來的，都記在你的手札裡了。') : right === round.length ? '「一句都沒漏！」希爾薇說，「比我當年厲害。」' : '「沒聽出來的，我記在你的手札裡了。」希爾薇說，「海語我也學了三年。」'}</p>
      <button type="button" data-back className="go" onClick={onDone}>繼續走</button>
    </section>
  );
  return <><Leave title="先不聽了嗎？" stay="繼續聽" onLeave={onDone} say={<p>聽寫過的句子都記下來了。想再聽的時候，翻開手札的「任務」，按「{memory.away ? '練聽寫' : '和希爾薇練聽寫'}」就好。</p>} /><Ask key={h.id} h={h} count={`第 ${n + 1} 句，共 ${round.length} 句`} typed={grade >= 5} onAnswer={(text, ok) => { onAnswer(h.id, text); if (ok) setRight((r) => r + 1); }}
    onNext={() => { const next = round[n + 1]; setN(n + 1); if (next) voice.say(next); else voice.stop(); }} /></>;
}

function Ask({ h, count, typed, onAnswer, onNext }: { h: Heard; count: string; typed: boolean; onAnswer: (text: string, ok: boolean) => void; onNext: () => void }) {
  const letters = useMemo(() => tiles(h.word), [h.id]);
  const [picked, setPicked] = useState<number[]>([]);
  const [text, setText] = useState('');
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);
  const now = typed ? text : picked.map((i) => letters[i]).join(''), over = ok || tries >= 2;
  const check = () => {
    const hit = spelled(now) === spelled(h.word);
    sound.play(hit ? 'right' : 'wrong');
    // 只有第一次列入學習紀錄
    if (tries === 0) onAnswer(now, hit);
    setTries(tries + 1); setOk(hit);
    if (!hit && tries === 0) voice.say(h, true);
  };
  const face = portraitOf('sylvie');
  return (
    <section className="sheet">
      <p className="count">{count}　{h.who ? `${h.who}說的話` : '旁白'}</p>
      {face && <img className="reader" src={face} alt="" />}
      <div className="row"><button type="button" className="quiet" onClick={() => voice.say(h)}>再聽</button><button type="button" className="quiet" onClick={() => voice.say(h, true)}>慢慢聽</button></div>
      <p className="heard" lang="en">{over ? h.en : gap(h.en, h.word)}</p>
      {typed ? <input className="spell" lang="en" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} aria-label="把漏掉的字打出來" value={text} disabled={over} onChange={(e) => setText(e.target.value)} />
        : <><p className="spell" aria-live="polite" lang="en">{now || '　'}</p>
          <div className="tiles">{letters.map((c, i) => <button key={i} type="button" disabled={over || picked.includes(i)} onClick={() => setPicked([...picked, i])}>{c}</button>)}
            <button type="button" className="undo" disabled={over || picked.length === 0} onClick={() => setPicked(picked.slice(0, -1))}>擦掉</button></div></>}
      {tries > 0 && <p className="why" role="status">{ok ? '聽對了。' : over ? <>這個字是 <b lang="en">{h.word}</b>。</> : '差一點，再聽一次慢的。'}{over && <><br />{called(h.zh, memory.dragon)}</>}</p>}
      {over ? <button type="button" className="go" onClick={onNext}>下一句</button> : <button type="button" className="go" disabled={!now} onClick={check}>就是這個字</button>}
    </section>
  );
}
