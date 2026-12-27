/** 一回合怎麼走：作答、換下一題、喊出真名、贏了領戰果 */
import { gentle } from '../../../assets/gentle/mode.ts';
import { battleCue } from '../../../assets/gentle/trials.ts';
import { useEffect, useRef, useState } from 'react';
import type { Question } from '../../content/schema.ts';
import { answer, callName, canCall, steady, tilesOf, type Duel } from '../../engine/duel.ts';
import { HAND } from '../../engine/duel-hand.ts';
import { speedBonus } from '../../engine/foe.ts';
import { judge } from '../../engine/hands-core.ts';
import type { Gains } from '../../save/actions.ts';
import { sound } from '../audio.ts';
import { foes } from '../content.ts';
import type { BattleProps } from './props.ts';
import type { Clock } from './useClock.ts';
import type { Questions } from './useQuestions.ts';
import type { Round } from './useRound.ts';
import { addGains, handQuestion, NOTHING, verseText } from './words.ts';

export function useTurn({ foe, rite, onAnswer, onWin }: BattleProps, questions: Questions, round: Round, { left, limit, late, refill }: Clock) {
  const { scene, rules, duel, q, options, task, draft, picked, live, intent, over, playing, casting, choosing, play } = round;
  /** 答錯的題，落敗後在營火邊看 */
  const missed = useRef<Question[]>([]);
  const [got, setGot] = useState(NOTHING), gain = (g: Gains) => setGot((s) => addGains(s, g));
  useEffect(() => {
    if (over !== 'won') return undefined;
    gain(onWin());
    const t = setTimeout(() => scene.restore(), playing ? 1380 : 200);
    return () => clearTimeout(t);
  }, [over]);

  const pick = (i: number) => {
    if (choosing || casting || playing || picked !== null) return;
    const right = i === options.answer, r = answer(duel, right, q, rules, late ? 0 : speedBonus(left, limit), task ? HAND.power : 1);
    // 營火邊回頭看的是四選一；動手題已經記進錯題本
    if (!right && !task) missed.current.push(q);
    round.setCasting(false);
    round.setPicked(i); round.setDuel(r.next); round.setNote(''); round.setTold(verseText(duel, r.next, intent === 'heavy'));
    gain(task ? onAnswer(q, -1, draft!) : onAnswer(q, q.choices!.indexOf(options.choices[i]!)));
    const counter = r.taken || r.blocked;
    const show = play(right && counter ? 1040 : 480);
    if (right) {
      scene.slash(r.dealt, () => show({ ...duel, foeHp: r.next.foeHp }));
      sound.play(...battleCue(gentle(), 'slash', 0.165));
    }
    if (counter) {
      scene.strike(r.taken, r.blocked, intent === 'heavy', () => show(r.next), right ? 700 : 0);
      sound.play(...battleCue(gentle(), r.blocked ? 'guard' : 'hurt', right ? 0.84 : 0.14));
    }
    if (r.burnt) { scene.singe(r.burnt); if (!right) show(r.next); }
  };
  /** 動手題按「寫好了」 */
  const submit = () => pick(judge(task!, draft!) ? options.answer : 0);
  const advance = (d: Duel) => {
    const h = questions.byHand(d);
    refill(); round.setPicked(null); round.setStruck([]); round.setNote(''); round.setTold(''); round.setCasting(false); round.setOrdered(false); round.setTask(h); round.setDraft(null);
    round.setQ(h ? handQuestion(h) : questions.next(d));
  };

  const [named, setNamed] = useState(false), [luck] = useState(Math.random);
  const nameable = !choosing && !casting && !rite && live && !playing && canCall(duel, foe.hp);
  // 混進去的字整場不變，重開幾次也比對不出來
  const openName = () => round.setCalling(tilesOf(foe.inscription, duel.foeHp, foe.hp, foes.filter((f) => f.id !== foe.id).map((f) => f.inscription), steady(luck)));
  const shout = (said: string) => {
    const r = callName(duel, said, foe.inscription, foe);
    round.setCalling(null); round.setDuel(r.next);
    if (r.right) { round.setShown(r.next); setNamed(true); round.setOver('won'); return; }
    const show = play(520);
    scene.strike(r.taken, r.blocked, false, () => show(r.next));
    sound.play(...battleCue(gentle(), r.blocked ? 'guard' : 'hurt', 0.14));
    if (gentle()) round.setNote(r.blocked ? '名字還差一點，護盾擋下了這一回。' : `名字還差一點，這回少了 ${r.taken} 點體力。`);
    else round.setNote(r.blocked ? '那不是牠的名字！牠撲了過來，護盾替你們擋下這一擊。' : '那不是牠的名字！牠撲了過來。');
    if (r.next.hp <= 0) round.setOver('lost');
  };

  return { pick, submit, advance, missed, got, /** 喊出真名而贏的 */ named, nameable, openName, shout };
}
export type Turn = ReturnType<typeof useTurn>;
