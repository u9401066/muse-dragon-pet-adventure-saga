import { gentleText } from '../../assets/gentle/display.ts';
/** 營火夜談：落敗之後，希爾薇陪你看懂一題（docs/play-ideas.md 第 1 節） */
import { Leave } from './Leave.tsx';
import { useLayoutEffect, useRef, useState } from 'react';
import type { Question } from '../content/schema.ts';
import type { TimeMode } from '../save/types.ts';
import { portraitOf } from './art.ts';
import { Choices, useShuffled } from './Quiz.tsx';
import { dataUri } from './world/figures.ts';
import { memory } from './knight.ts';

const Fire = () => <svg className="fire" viewBox="0 0 120 90" aria-hidden="true">
  <path d="M60 6c6 16 24 24 22 44a22 22 0 0 1-44 0c0-10 6-14 9-22 3 5 5 7 8 8 1-12-1-20 5-30z" fill="#e8792b" stroke="#3a2412" strokeWidth="2.5" />
  <path d="M61 34c3 9 11 12 10 22a11 11 0 0 1-22 0c0-7 9-11 12-22z" fill="#f8d368" />
  <path d="M22 78 92 62M28 62l70 16" stroke="#3a2412" strokeWidth="12" strokeLinecap="round" /><path d="M22 78 92 62M28 62l70 16" stroke="#8a5a30" strokeWidth="7.5" strokeLinecap="round" />
</svg>;

function Look({ q, onAnswer, onDone }: { q: Question; onAnswer: (choice: number) => void; onDone: () => void }) {
  const s = useShuffled(q.id, q.choices ?? [], q.answer as number), [picked, setPicked] = useState<number[]>([]), done = picked.includes(s.answer);
  return <>
    <div className="scroll">
      <p className="count">{memory.away ? '剛才這一題沒答對。再看一次，不用急。' : '「剛才這一題沒答對，我們再看一次。」希爾薇說，「不用急。」'}</p>
      <p className="prompt">{q.prompt}</p>
      {q.figure && <img className="figure" src={dataUri(q.figure)} alt="題目附圖" />}
      <Choices choices={s.choices} answer={s.answer} real={q.real} picked={picked} done={done} onPick={(i) => { setPicked([...picked, i]); onAnswer(q.choices!.indexOf(s.choices[i]!)); }} />
      <div role="status">{done && <p className="why">{q.explanation}</p>}</div>
    </div>
    {done && <button type="button" className="go" onClick={onDone}>我懂了</button>}
  </>;
}

/** 幫忙的選項有沒有被擠到下面看不見。捲過就不再提醒 */
function useBelow(sign: string) {
  const box = useRef<HTMLDivElement>(null), [below, setBelow] = useState(false), slid = useRef(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const look = () => setBelow(!slid.current && el.scrollHeight > el.clientHeight + 12), watch = new ResizeObserver(look);
    look(); watch.observe(el); for (const kid of el.children) watch.observe(kid);
    return () => watch.disconnect();
  }, [sign]);
  return { box, below, scrolled: (top: number) => { if (top > 8) { slid.current = true; setBelow(false); } } };
}

export function Campfire({ solo = false, missed, times, ally, time, town, spent, onAnswer, onEmber, onAlly, onSlower, onLeave, wild }: {
  /** 希爾薇不在身邊 */ solo?: boolean; missed: Question[]; /** 對這個對手連輸幾次 */ times: number; /** 請得動的夥伴 */ ally: string | undefined; time: TimeMode;
  /** 可以回去歇息的城鎮；解咒與試煉在原處進行，不必回鎮上 */ town: string | null; /** 這一場用過湯或木籤 */ spent: boolean;
  onAnswer: (q: Question, choice: number) => void; onEmber: () => void; onAlly: (name: string) => void; onSlower: () => void; onLeave: (again: boolean) => void;
  /** 在野外輸的。near：城鎮很近，可以直接回去；deck：在船上；small、calm：今天已經選過 */
  wild?: { town: string; near: boolean; deck: boolean; small: boolean; calm: boolean; onEase: (pick: 'small' | 'truce') => void; onStay: () => void } | null;
}) {
  // 答錯不只一次的優先，其次是最後答錯的
  const [q] = useState(() => missed.at(-1)), [step, setStep] = useState<'sit' | 'look' | 'ember'>('sit'), [help, setHelp] = useState('');
  const home = town ? '回鎮上休息' : '今天先休息';
  const face = portraitOf(solo ? 'dragon' : 'sylvie', solo ? 'neutral' : 'gentle'), warm = () => { onEmber(); setStep('ember'); };
  const stuck = wild ? times >= 2 : times >= 3, fold = useBelow(`${step}/${help}`);
  return (<>
    {step === 'look' && <Leave onLeave={() => setStep('sit')} />}
    <section className="sheet camp">
      <div className="hearth">{face && <img src={face} alt="" />}<Fire /></div>
      <h2>{wild?.deck ? '在船上歇一下' : '營火夜談'}</h2>
      {step === 'look' && q ? <Look q={q} onAnswer={(c) => onAnswer(q, c)} onDone={warm} /> : <>
        <div className="scroll" ref={fold.box} onScroll={(e) => fold.scrolled(e.currentTarget.scrollTop)}>
          {wild && step === 'sit' ? <><p>牠退回霧裡了。先坐一下，東西都在。</p>
            <button type="button" className="quiet" onClick={() => (q ? setStep('look') : warm())}>{q ? '一起看看剛才那一題' : '撿一塊熱炭帶著'}</button></>
            : step === 'sit' ? (q
            ? <p>你們退到路邊生了火。{solo ? '小龍把頭靠在你腿上。你想著剛才答錯的那一題。' : '希爾薇說：「剛才有一題我也不太懂，要不要一起看？」'}</p>
            : <p>你們退到路邊生了火。{solo ? '你每一題都答對了，是牠出手太快。你翻翻手札，上面寫著：留一顆星，看到紅牌子就先擋。' : '希爾薇說：「你每一題都答對了，是牠出手太快。下次留一顆星，看到紅牌子就立盾。」'}</p>)
            : <><p>{solo ? '你從火堆裡撿了一塊還熱著的炭，用布包好帶在身上。' : '希爾薇從火堆裡撿了一塊還熱著的炭，用布包好交給你。「帶著吧，下一場用得上。」'}</p><p className="note">得到餘燼：下一場開場多 2 顆星，最多 5 顆。</p></>}
          {spent && <p className="soft">剛才用掉的湯和木籤都還在行囊裡。</p>}
          {stuck && <div className="grow"><h3>換個方法</h3><p className="soft">{solo ? '換個做法試試看。' : '「我們換個做法試試看，」希爾薇說，「你來選。」'}</p>
            {ally && <button type="button" className="quiet" disabled={!!help} onClick={() => { onAlly(ally); setHelp(ally); }}>{help ? `${gentleText(help)}答應了，會替你擋下第一擊` : `請${gentleText(ally)}來幫忙`}</button>}
            {time !== 'off' && <button type="button" className="quiet" onClick={onSlower}>{time === 'standard' ? '把沙漏換成大的（時間變長）' : '把沙漏收起來（不限時）'}</button>}
            {wild && <button type="button" className="quiet" disabled={wild.small} onClick={() => wild.onEase('small')}>{wild.small ? '好，先找小一點的練' : '先找小一點的練'}</button>}
            {wild && times >= 3 && <button type="button" className="quiet" disabled={wild.calm} onClick={() => wild.onEase('truce')}>{wild.calm ? '好，到下一座城鎮以前，牠們不會過來' : '先別讓牠們過來'}</button>}
          </div>}
        </div>
        {stuck && fold.below && <p className="more" role="status">往下滑，還有選項</p>}
        {wild ? <div className="ways"><div className="row"><button type="button" className="quiet" onClick={() => onLeave(true)}>再試一次</button>
            {!wild.near && <button type="button" className="quiet" onClick={() => onLeave(false)}>回{wild.town}</button>}</div>
            <button type="button" className="go" onClick={() => (wild.near ? onLeave(false) : wild.onStay())}>{wild.near ? `回${wild.town}` : '接著走'}</button></div>
          : step === 'sit'
          ? <div className="row"><button type="button" className="quiet" onClick={() => onLeave(false)}>{home}</button><button type="button" className="go" onClick={() => (q ? setStep('look') : warm())}>{q ? '一起看看' : '記住了'}</button></div>
          : <div className="row"><button type="button" className="quiet" onClick={() => onLeave(false)}>{home}</button><button type="button" className="go" onClick={() => onLeave(true)}>從戰鬥前重來</button></div>}
      </>}
    </section></>
  );
}
