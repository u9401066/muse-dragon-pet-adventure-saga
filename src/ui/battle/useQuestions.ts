/** 這一場出哪些題：平常的題、消失的知識、讀過的故事、隔幾天該再遇到的題，以及一題動手題 */
import { available, practiceSet } from '../../../assets/gentle/quiz.ts';
import { useRef } from 'react';
import type { Question } from '../../content/schema.ts';
import { draw, lostDue, mixedDraw, type Duel } from '../../engine/duel.ts';
import { handFor, handTurn } from '../../engine/duel-hand.ts';
import { KIND_SUBJECT } from '../../engine/foe.ts';
import { isLost } from '../../engine/gen.ts';
import type { Hand } from '../../engine/hands-core.ts';
import { levelAt } from '../../engine/reach.ts';
import { lookup, owedQuestions, questionsFor, recalled } from '../content.ts';
import type { BattleProps } from './props.ts';

export function useQuestions({ foe, grade, reach, seen, wrong, story = {}, study, rite, deck, most }: BattleProps) {
  const fits = (q: Question) => !most || q.difficulty <= most;
  const pool = useRef<Question[] | null>(null);
  pool.current ??= practiceSet(deck?.() ?? questionsFor(foe, seen, wrong, story, reach, study?.units));
  if (most && !pool.current.every(fits)) {
    const easy = pool.current.filter(fits);
    // 只剩難題沒答過，就複習答過的
    pool.current = easy.length >= 10 ? easy : practiceSet(questionsFor(foe, {}, [], {}, reach)).filter(fits);
  }
  /** 補對過、隔了幾天該再遇到的題：不另外說，混在平常的題裡 */
  const owed = useRef<Question[] | null>(null);
  owed.current ??= rite || deck || !study ? [] : practiceSet(owedQuestions(foe, study.review, seen, study.today)).filter(fits);
  const used = useRef(new Set<string>());
  const lostTurn = useRef(Math.floor(Math.random() * 3)).current;
  /** 讀過的路邊故事，或聽過的海語：大約兩場遇到一題，和消失題錯開 */
  const recallTurn = useRef(Math.random() < 0.5 ? 3 : -1).current, memory = useRef<Question[] | null>(null);
  memory.current ??= rite || deck ? [] : practiceSet(recalled(foe, story)).filter(fits);
  /** 和消失題、讀過的故事錯開 */
  const owedTurns = [lostTurn === 1 ? 2 : 1, 4];
  const mixed = useRef<ReturnType<typeof mixedDraw> | null>(null);
  if (rite === 'curse') mixed.current ??= mixedDraw(pool.current, (id) => lookup(id)?.subject);
  const depth = reach === undefined ? foe.level : levelAt(reach);
  /** 五年級以上，一場一題動手題。解咒和試煉不出 */
  const handAt = useRef(rite || deck ? -1 : handTurn(Math.max(grade, depth), lostTurn, Math.random)).current;

  /** 照目前的難度抽下一題 */
  const next = (d: Duel): Question => {
    if (mixed.current) return mixed.current(d.difficulty);
    const n = used.current.size, due = n === owedTurns[0] || n === owedTurns[1] ? owed.current!.shift() : undefined;
    if (due) { used.current.add(due.id); return due; }
    const back = n === recallTurn ? memory.current! : [];
    const from = rite ? pool.current! : back.length > 0 ? back : lostDue(pool.current!, used.current, lostTurn, isLost);
    const q = draw(from, used.current, d.difficulty, Math.random);
    used.current.add(q.id);
    return q;
  };
  /** 輪到動手題就出一題；還沒輪到、或這一科湊不出短的，回傳 undefined */
  const byHand = (d: Duel): Hand | undefined => {
    if (used.current.size !== handAt) return undefined;
    // 安心顯示會略過少數題目，略過就另外出一題
    for (let tries = 0; tries < 4; tries++) {
      const h = handFor(KIND_SUBJECT[foe.kind], Math.max(5, depth), most && most < d.difficulty ? most : d.difficulty, Math.random);
      if (!h) return undefined;
      if (available(h)) { used.current.add(h.id); return h; }
    }
    return undefined;
  };
  return { pool: pool.current, /** 這一場的題目大約幾年級 */ depth, next, byHand };
}
export type Questions = ReturnType<typeof useQuestions>;
