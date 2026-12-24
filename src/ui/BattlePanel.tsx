/** 校銘戰的下半畫面：血量、限時、題目、龍息 */
import { useEffect, useRef, useState } from 'react';
import type { Foe, Question } from '../content/schema.ts';
import { answer, breath, draw, newDuel, PLAYER_HP, timeout, type Duel } from '../engine/duel.ts';
import { speedBonus, timeLimit, type TimeMode } from '../engine/foe.ts';
import { questionsFor } from './content.ts';
import { Choices, useShuffled } from './Quiz.tsx';
import { dataUri } from './world/figures.ts';
import type { World } from './world/index.ts';

const Bar = ({ label, value, max, foe }: { label: string; value: number; max: number; foe?: boolean }) => (
  <div className={foe ? 'bar foe' : 'bar'}><span>{label}</span><i><b style={{ width: `${(value / max) * 100}%` }} /></i></div>
);

export function BattlePanel({ foe, grade, time, world, onEnd, onMiss }: {
  foe: Foe; grade: number; time: TimeMode; world: World; onEnd: (won: boolean) => void; onMiss: (q: Question) => void;
}) {
  const pool = useRef(questionsFor(foe)).current;
  const used = useRef(new Set<string>());
  const next = (d: Duel) => { const q = draw(pool, used.current, d.difficulty, Math.random); used.current.add(q.id); return q; };
  const [duel, setDuel] = useState<Duel>(() => newDuel(foe.hp));
  const [q, setQ] = useState<Question>(() => next(newDuel(foe.hp)));
  const [picked, setPicked] = useState<number | null>(null);
  const [intro, setIntro] = useState(true);
  const [over, setOver] = useState<'won' | 'lost' | null>(null);
  const [note, setNote] = useState('');
  const s = useShuffled(q.id, q.choices ?? [], q.answer as number);
  const limit = timeLimit(q.difficulty, q.prompt.length + (q.choices ?? []).join('').length, grade, time);
  const [left, setLeft] = useState(limit ?? 0);
  const late = limit !== null && left <= 0;
  const live = !intro && !over && picked === null;

  useEffect(() => { setLeft(limit ?? 0); }, [q.id]);
  useEffect(() => {
    if (!live || limit === null || late) return;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) setLeft((v) => Math.max(0, v - Math.min(0.5, (now - last) / 1000)));
      last = now;
    }, 100);
    return () => clearInterval(t);
  }, [live, limit, late, q.id]);
  useEffect(() => {
    if (!late || !live) return;
    const after = timeout(duel, foe.power);
    world.battleScene.strike(duel.hp - after.hp);
    setDuel(after); setNote('牠先動了。題目還在，慢慢想。');
    if (after.hp <= 0) setOver('lost');
  }, [late]);
  useEffect(() => { if (over === 'won') world.battleScene.restore(); }, [over]);

  const pick = (i: number) => {
    if (picked !== null) return;
    const right = i === s.answer, r = answer(duel, right, q, foe.power, late ? 0 : speedBonus(left, limit));
    setPicked(i); setDuel(r.next); setNote('');
    if (right) world.battleScene.slash(r.damage);
    else { world.battleScene.strike(r.damage); onMiss(q); }
  };
  const forward = () => {
    if (duel.foeHp <= 0) return setOver('won');
    if (duel.hp <= 0) return setOver('lost');
    setPicked(null); setQ(next(duel));
  };
  const fire = () => {
    const r = breath(duel);
    world.battleScene.breath(r.damage, r.combo);
    setDuel(r.next);
    setNote(r.combo ? '希爾薇與幼龍一起出手！' : '幼龍吐出龍息！');
    if (r.next.foeHp <= 0) setOver('won');
  };

  return (
    <div className="battle">
      <div className="bars"><Bar label="隊伍" value={duel.hp} max={PLAYER_HP} /><Bar label={foe.name} value={duel.foeHp} max={foe.hp} foe /></div>
      <section className="desk">
        {intro ? (
          <><h2>{foe.name}</h2><p>{foe.intro}</p><p className="soft">念對牠身上的字，希爾薇就能替你開路。</p>
            <button type="button" className="go" onClick={() => setIntro(false)}>開始校銘</button></>
        ) : over ? (
          <><h2>{over === 'won' ? '牠想起來了' : '先退回鎮上'}</h2>
            <p>{over === 'won' ? foe.restored : '希爾薇扶住你。「休息一下，我們再來。」你什麼都沒有失去。'}</p>
            <p className="soft">作答 {duel.answered} 題，答對 {duel.correct} 題</p>
            <button type="button" className="go" onClick={() => onEnd(over === 'won')}>{over === 'won' ? '繼續' : '好'}</button></>
        ) : (
          <>
            <div className="status">
              {limit !== null
                ? <span className={late ? 'clock late' : 'clock'} role="timer"><i style={{ width: `${(left / limit) * 100}%` }} /><em>{late ? '時間到' : `${Math.ceil(left)} 秒`}</em></span>
                : <span className="soft">不限時</span>}
              <button type="button" className={duel.energy >= 100 ? 'breath ready' : 'breath'} disabled={duel.energy < 100 || !live} onClick={fire}>
                <i style={{ height: `${duel.energy}%` }} /><em>龍息</em></button>
            </div>
            <div className="scroll">
              {note && <p className="note" role="status">{note}</p>}
              <p className="prompt">{q.prompt}</p>
              {q.figure && <img className="figure" src={dataUri(q.figure)} alt="題目附圖" />}
              <Choices choices={s.choices} answer={s.answer} picked={picked === null ? [] : [picked]} done={picked !== null} once onPick={pick} />
              {picked !== null && <p className="why">{q.explanation}</p>}
            </div>
            {picked !== null && <button type="button" className="go" onClick={forward}>{duel.foeHp <= 0 || duel.hp <= 0 ? '繼續' : '下一題'}</button>}
          </>
        )}
      </section>
    </div>
  );
}
