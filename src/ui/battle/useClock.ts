/** 沙漏：這一題有幾秒、什麼時候停、漏完了對手搶先出手 */
import { gentle } from '../../../assets/gentle/mode.ts';
import { battleCue } from '../../../assets/gentle/trials.ts';
import { useEffect, useState } from 'react';
import { timeout } from '../../engine/duel.ts';
import { sound } from '../audio.ts';
import type { BattleProps } from './props.ts';
import type { Round } from './useRound.ts';
import { limitOf } from './words.ts';

export function useClock({ grade, time, team }: BattleProps, round: Round) {
  const { scene, rules, duel, q, task, live, intent, playing, casting, choosing, leaving, waiting, play } = round;
  const limit = limitOf(q, !!task, grade, time, team.perks.time);
  const [left, setLeft] = useState(limit ?? 0), late = limit !== null && left <= 0;
  const refill = () => setLeft(limit ?? 0);

  useEffect(refill, [q.id, limit]);
  useEffect(() => {
    if (waiting || choosing || casting || leaving || playing || !live || limit === null || late) return;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) setLeft((v) => Math.max(0, v - Math.min(0.5, (now - last) / 1000)));
      last = now;
    }, 100);
    return () => clearInterval(t);
  }, [live, limit, late, q.id, playing, casting, choosing, leaving, waiting]);
  useEffect(() => {
    if (!late || !live) return;
    round.setCasting(false); round.setChoosing(false);
    const r = timeout(duel, rules);
    if (r.taken || r.blocked) {
      const show = play(520);
      scene.strike(r.taken, r.blocked, intent === 'heavy', () => show(r.next));
      sound.play(...battleCue(gentle(), r.blocked ? 'guard' : 'hurt', 0.14));
    }
    round.setDuel(r.next);
    round.setNote(intent === 'charge' ? '沙漏漏完了，牠還在蓄力。題目還在，慢慢想。' : '沙漏漏完了，牠搶先出手。題目還在，慢慢想。');
    if (r.next.hp <= 0) round.setOver('lost');
  }, [late]);

  return { /** 不限時是 null */ limit, left, late, refill };
}
export type Clock = ReturnType<typeof useClock>;
