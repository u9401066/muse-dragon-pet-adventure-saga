import { practiceSet } from '../../assets/gentle/quiz.ts';
/** 學科練習：自己挑科目、年級與單元，不計時，一次十題（docs/practice.md）。封面進來的不留紀錄 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import curriculum from '../../data/curriculum.json';
import type { Question } from '../content/schema.ts';
import { heardRef } from '../engine/heardgen.ts';
import { judge, written, type Hand } from '../engine/hands-core.ts';
import { handSkills } from '../engine/makers.ts';
import { isLost } from '../engine/gen.ts';
import { levelAt } from '../engine/reach.ts';
import { mix } from '../engine/steady.ts';
import { Leave } from './Leave.tsx';
import type { SaveData, Subject } from '../save/types.ts';
import { sound } from './audio.ts';
import { handRound, handUnits, missedIn, practiceQuestions, type Source } from './content.ts';
import { useHere, useNext, useReturn } from './focus.ts';
import { Hands } from './Hands.tsx';
import { bankOf, needPacks } from './packs.ts';
import { Unsent } from './Renewed.tsx';
import { Ask } from './Ask.tsx';
import { Choices, useShuffled } from './Quiz.tsx';
import { Jumps } from './Ribbon.tsx';
import { OddButton } from './OddButton.tsx';
import { dataUri } from './world/figures.ts';

const ROUND = 10;
const SUBJECTS = [['chinese', '國語'], ['math', '數學'], ['english', '英語'], ['science', '自然'], ['social', '社會']] as const;
const GRADES = [[3, '三年級'], [4, '四年級'], [5, '五年級'], [6, '六年級'], [7, '國一']] as const;
const SOURCES = [['all', '全部'], ['bank', '題庫'], ['made', '現場出題'], ['hand', '動手題'], ['lost', '消失的知識'], ['heard', '聽過的海語']] as const;
const UNIT = new Map(curriculum.subjects.flatMap((s) => s.units.map((u) => [u.id, u.name] as const)));

/** 選擇題交選項的編號，動手題交寫成文字的作答 */
type Answered = (id: string, given: number | string) => void;
type Any = Question | Hand;

export function Practice({ head, below, save, onAnswer, onClose }: { /** 從手札進來時的分頁列；從封面進來沒有 */ head?: ReactNode; /** 接在選單下面的內容：寫錯的題 */ below?: ReactNode; save: SaveData | null; onAnswer: Answered; /** 回封面 */ onClose?: () => void }) {
  const [subject, setSubject] = useState<Subject>('chinese'), [grade, setGrade] = useState<number>(save ? levelAt(save.progress.subjects.chinese.reach) : 3), [unit, setUnit] = useState<string | null>(null), [source, setSource] = useState<Source>('all');
  const [ready, setReady] = useState<number | null>(null), [failed, setFailed] = useState<unknown>(null), [tries, setTries] = useState(0);
  const [round, setRound] = useState<Any[] | null>(null);
  useReturn(!!round?.length);
  const story = save?.progress.story, offered = SOURCES.filter(([id]) => (id !== 'heard' || subject === 'english') && (id !== 'hand' || handSkills(subject, grade).length > 0)), kind: Source = offered.some(([id]) => id === source) ? source : 'all';
  useEffect(() => {
    let live = true; setFailed(null);
    needPacks([bankOf(grade)]).then(() => { if (live) setReady(grade); }, (e: unknown) => { if (live) setFailed(e ?? new Error('沒有說原因')); });
    return () => { live = false; };
  }, [grade, tries]);
  const all = useMemo(() => (ready === grade && kind !== 'hand' ? practiceSet(practiceQuestions(subject, grade, null, kind, story)) : []), [ready, subject, grade, kind, story]);
  const units = useMemo(() => { if (kind === 'hand') return handUnits(subject, grade).map((id) => [id, ROUND] as const); const n = new Map<string, number>(); for (const q of all) n.set(q.unitId, (n.get(q.unitId) ?? 0) + 1); return [...n]; }, [all, kind, subject, grade]);
  const picked = unit && units.some(([id]) => id === unit) ? unit : null, count = picked ? units.find(([id]) => id === picked)![1] : kind === 'hand' ? ROUND : all.length;
  const start = () => {
    const next = kind === 'hand'
      ? practiceSet(handRound(subject, grade, picked, save?.progress.wrongBook ?? [], ROUND))
      : mix(practiceSet(practiceQuestions(subject, grade, picked, kind, story)), Math.random).slice(0, ROUND);
    // 現場出的那一組若碰巧全被略過，可從這頁已備好的同單元題目開始。
    setRound(next.length ? next : all.filter(q => !picked || q.unitId === picked).slice(0, ROUND));
  };
  if (round?.length) return <Round key={round[0]!.id} questions={round} voice={!!save?.settings.voice} onAnswer={onAnswer} onAgain={start} onBack={() => setRound(null)} />;
  const chips = <T extends string | number>(name: string, list: readonly (readonly [T, string])[], value: T, set: (v: T) => void) => <div className="pick" role="group" aria-label={name}><b>{name}</b><div>{list.map(([id, text]) => <button key={id} type="button" className="quiet" aria-pressed={id === value} onClick={() => set(id)}>{text}</button>)}</div></div>;
  return (
    <section className="sheet practice">
      {head ?? <h2>學科練習</h2>}
      {head && <Jumps list={[['pick', '自己挑題目', 0], ['missed', '寫錯的題', save ? practiceSet(missedIn(save.progress.wrongBook)).length : 0]]} />}
      <div className="scroll">
        {head && <h3 id="to-pick">自己挑題目</h3>}
        <p className="soft">一次十題，不計時，答完馬上看解說。{save ? '練習不會得到經驗和金幣，答錯的題目會記進手札。' : '從封面進來的練習不會留下紀錄。'}</p>
        {chips('科目', SUBJECTS, subject, (v) => { setSubject(v); setUnit(null); })}
        {chips('年級', GRADES, grade, (v) => { setGrade(v); setUnit(null); })}
        {chips('題目', offered, kind, setSource)}
        <label className="pick"><b>單元</b><select value={picked ?? ''} onChange={(e) => setUnit(e.target.value || null)}>
          <option value="">全部單元</option>{units.map(([id]) => <option key={id} value={id}>{UNIT.get(id) ?? id}</option>)}</select></label>
        {failed ? <Unsent why={failed} what="題目沒有下載成功。" onRetry={() => setTries(tries + 1)} />
          : ready !== grade ? <p className="soft">正在準備題目……</p>
          : <p className="soft">{count === 0 ? '這一科這個年級，還沒有這種題目。換一種試試看。' : kind === 'heard' && !all.some((q) => heardRef(q.id)) ? '你還沒讀過這個年級的故事，先用現場出的題目練習。讀過以後，故事裡的海語就會來這裡找你。' : kind === 'hand' ? '不選答案，自己動手寫、點、排、配。每次出的題目都不一樣。' : kind === 'lost' || kind === 'made' || kind === 'heard' ? '每次出的題目都不一樣。' : `現在有 ${count} 題可以練。`}</p>}
        {round && !round.length && <p role="status">這次沒有合適的題目。請換個單元再試一次。</p>}
        {below}
      </div>
      <div className="row">{onClose && <button type="button" className="quiet" data-back onClick={onClose}>回去</button>}<button type="button" className="go" disabled={ready !== grade || count === 0} onClick={start}>{head ? '開始練習' : '開始'}</button></div>
    </section>
  );
}

function Round({ questions, voice, onAnswer, onAgain, onBack }: { questions: Any[]; voice: boolean; onAnswer: Answered; onAgain: () => void; onBack: () => void }) {
  const [at, setAt] = useState(0), [missed, setMissed] = useState<Any[]>([]);
  const q = questions[at], here = useHere<HTMLHeadingElement>(!q);
  const go = { at, of: questions.length, voice, onBack, onNext: () => setAt(at + 1) };
  if (q && 'accept' in q) return <Do key={q.id} h={q} {...go} onGive={(text) => { onAnswer(q.id, text); if (!judge(q, text)) setMissed([...missed, q]); }} />;
  if (q) return <One key={q.id} q={q} {...go} onPick={(i) => { onAnswer(q.id, i); if (i !== q.answer) setMissed([...missed, q]); }} />;
  return (
    <section className="sheet practice">
      <h2 {...here}>答對 {questions.length - missed.length} 題，共 {questions.length} 題</h2>
      <div className="scroll">{missed.length === 0 ? <p>一題都沒有錯！</p> : missed.map((m) => <article key={m.id}><p className="ask-text">{'accept' in m ? written(m) : m.prompt}</p><p><b>{'accept' in m ? m.shown : `${m.real ? '還沒回來以前：' : ''}${m.choices![m.answer as number]}`}</b></p><p className="soft">{m.explanation}</p><small className="serial">題號 {m.id}</small></article>)}</div>
      <div className="row"><button type="button" className="quiet" data-back onClick={onBack}>換題目</button><button type="button" className="go" onClick={onAgain}>再來十題</button></div>
    </section>
  );
}

/** 動手題：做完按送出，只判一次，馬上看答案和解說 */
function Do({ h, voice, at, of, onGive, onNext, onBack }: { h: Hand; voice: boolean; at: number; of: number; onGive: (text: string) => void; onNext: () => void; onBack: () => void }) {
  const [text, setText] = useState<string | null>(null), [ok, setOk] = useState<boolean | null>(null), why = useRef<HTMLDivElement>(null), done = ok !== null, here = useHere<HTMLParagraphElement>(), next = useNext(done);
  useEffect(() => { sound.hush(true); return () => sound.hush(false); }, []);
  useEffect(() => { if (done) why.current?.scrollIntoView({ block: 'nearest' }); }, [done]);
  const give = () => { const right = judge(h, text!); setOk(right); sound.play(right ? 'right' : 'wrong'); onGive(text!); };
  return (<>
    <Leave onLeave={onBack} />
    <section className="sheet practice">
      <p className="count" {...here}>第 {at + 1} 題，共 {of} 題　{UNIT.get(h.unitId)}</p>
      <div className="scroll">
        <p className="ask-text">{h.prompt}</p>
        <Hands h={h} voiced={voice} done={done} onChange={setText} />
        <div className="why" ref={why} role="status">{done && <><p><b>{ok ? '答對了' : '這次沒有答對'}</b></p><p>正確答案：{h.shown.includes('\n') && <br />}<b>{h.shown}</b></p>{h.explanation}</>}</div>
        <small className="serial">題號 {h.id}</small>
      </div>
      <div className="row">{done ? <button type="button" className="go" {...next} onClick={onNext}>{at + 1 === of ? '看結果' : '下一題'}</button> : <button type="button" className="go" disabled={text === null} onClick={give}>寫好了</button>}</div>
    </section></>
  );
}

function One({ q, voice, at, of, onPick, onNext, onBack }: { q: Question; voice: boolean; at: number; of: number; onPick: (choice: number) => void; onNext: () => void; onBack: () => void }) {
  const [picked, setPicked] = useState<number | null>(null), why = useRef<HTMLDivElement>(null), here = useHere<HTMLParagraphElement>(), next = useNext(picked !== null);
  const s = useShuffled(q.id, q.choices!, q.answer as number);
  useEffect(() => { if (picked !== null) why.current?.scrollIntoView({ block: 'nearest' }); }, [picked]);
  return (<>
    <Leave onLeave={onBack} />
    <section className="sheet practice">
      <p className="count" {...here}>第 {at + 1} 題，共 {of} 題　{UNIT.get(q.unitId)}</p>
      <div className="scroll">
        {isLost(q.id) && <p className="away-ask">{q.real ? '有東西消失了。問的是還沒回來以前。' : '有東西消失了。'}</p>}
        <Ask q={q} on={voice} done={picked !== null} className="ask-text" />
        {q.figure && <img className="figure" src={dataUri(q.figure)} alt="題目附圖" />}
        <Choices choices={s.choices} answer={s.answer} real={q.real} picked={picked === null ? [] : [picked]} done={picked !== null} once onPick={(i) => { setPicked(i); onPick(q.choices!.indexOf(s.choices[i]!)); }} />
        <div className="why" ref={why} role="status">{picked !== null && <><p><b>{picked === s.answer ? '答對了' : '這次沒有答對'}</b></p>{picked !== s.answer && <p>這題的答案：{s.choices[s.answer]}</p>}{q.explanation}</>}</div>
        {picked !== null && <OddButton key={q.id} id={q.id} />}
        <small className="serial">題號 {q.id}</small>
      </div>
      <div className="row"><button type="button" className="go" {...next} disabled={picked === null} onClick={onNext}>{at + 1 === of ? '看結果' : '下一題'}</button></div>
    </section></>
  );
}
