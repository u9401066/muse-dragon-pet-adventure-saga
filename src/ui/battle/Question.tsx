/** 題目區：星星與沙漏、可用的提示與熱湯、題目、選項或動手題、答完的解析 */
import { StarRow } from '../../../assets/ui/kit.tsx';
import { CHAIN, difficultyLabel, heal } from '../../engine/duel.ts';
import { isLost } from '../../engine/gen.ts';
import { Ask } from '../Ask.tsx';
import { toldIn } from '../content.ts';
import { Hands } from '../Hands.tsx';
import { OddButton } from '../OddButton.tsx';
import { Choices } from '../Quiz.tsx';
import { dataUri } from '../world/figures.ts';
import { partnerSwitch } from './Moves.tsx';
import type { Bout } from './useBout.ts';

/** 最上面一排：星星、連對，右邊是沙漏；答完換成「改成手動」 */
function Status({ bout: { round, clock: { limit, left, late }, moves, was } }: { bout: Bout }) {
  const { duel, picked, choosing, ended, setCasting, setChoosing } = round, { enhanced, ready } = moves;
  return (
    <div className="status">
      <StarRow value={duel.stars} before={Math.min(was.stars, duel.stars)} ready={ready && (choosing || picked !== null)} />
      <span role="status" className={enhanced ? 'chain full' : 'chain'}>{enhanced ? '下招加強' : '加強 ' + duel.chain + '/' + CHAIN.need}</span>
      {choosing ? <button type="button" className="partner-switch" onClick={() => { setCasting(false); setChoosing(false); }}>回到題目</button>
        : picked !== null ? (ended ? null : partnerSwitch(moves))
        : limit !== null ? <span className={late ? 'clock late' : 'clock'} role="timer"><i style={{ width: `${(left / limit) * 100}%` }} /><em>{late ? '時間到' : `${Math.ceil(left)} 秒`}</em></span>
        : <span className="soft">不限時</span>}
    </div>
  );
}

function Kit({ bout: { round: { duel, live, playing }, tools } }: { bout: Bout }) {
  const { free, hints, soups, canStrike, canDrink, strike, drink } = tools;
  return live && (canStrike || canDrink) && <div className="kit" inert={playing}>
    {canStrike && <button type="button" onClick={strike}>劃掉一個<small>{free > 0 ? `免費剩 ${free} 次` : `木籤剩 ${hints} 支`}</small></button>}
    {canDrink && <button type="button" onClick={drink}>喝熱湯<small>回 {heal(duel).hp - duel.hp} 點 · 剩 {soups}</small></button>}</div>;
}

/** 四選一，或自己動手寫的那一題 */
function Reply({ bout: { round, turn: { pick } } }: { bout: Bout }) {
  const { q, task, picked, struck, playing, options: { choices, answer }, setDraft } = round, done = picked !== null;
  if (!task) return <div inert={playing} className={choices.every((c) => c.length <= 14) ? 'brief-options' : undefined}>
    <Choices choices={choices} answer={answer} real={q.real} picked={done ? [picked] : []} done={done} struck={struck} once onPick={pick} /></div>;
  return <div key={task.id} className="hand-duel">{!done && <p className="soft">這題自己寫，沙漏慢一倍。</p>}
    <Hands h={task} voiced={false} done={done} onChange={setDraft} />
    {done && <p>{picked === answer ? '寫對了，這一劍特別重！' : <>正確答案：<b>{task.shown}</b></>}</p>}</div>;
}

export function Question({ bout }: { bout: Bout }) {
  const { props: { story = {}, voice = false }, round, fit } = bout, { q, task, options, picked, note, live, ended, casting, choosing, waiting } = round;
  const told = toldIn(q, story), done = picked !== null;
  return (
    <>
      <Status bout={bout} />
      <div className="scroll" ref={fit.sheet} inert={casting || choosing} onScroll={(e) => fit.scrolled(e.currentTarget.scrollTop)}>
        {waiting && !note && <p className="note" role="status">{bout.clock.limit !== null ? '慢慢看。點一下畫面，沙漏才會開始。' : '慢慢看。看好了，點一下再選。'}</p>}
        {note && <p className="note" role="status">{note}</p>}
        <Kit bout={bout} />
        <div className="question-text"><span className="question-rank">{difficultyLabel[q.difficulty]}</span>
          {isLost(q.id) && <span className="question-rank lost">{picked === options.answer ? '回來了' : '有東西消失了'}</span>}
          <Ask q={q} on={voice} done={done} className="prompt" /></div>
        {q.figure && <img className="figure" src={dataUri(q.figure)} alt="題目附圖" />}
        <Reply bout={bout} />
        {/* 一開始就在，答完才放字進去，讀屏才會念（docs/access.md） */}
        <div role="status">{done && <p className="why" ref={fit.why}>{q.explanation}{told && <><br /><b>這件事，你在〈{told}〉裡讀過。</b></>}</p>}</div>
        {done && !ended && !task && <OddButton key={q.id} id={q.id} />}
      </div>
      {live && !choosing && !casting && fit.more && <p className="more" role="status">往下滑，還有選項</p>}
    </>
  );
}
