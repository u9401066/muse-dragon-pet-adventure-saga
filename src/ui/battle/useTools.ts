/** 答題時用的東西：劃掉一個選項、喝熱湯 */
import { useEffect, useState } from 'react';
import { heal, hintChoice, PLAYER_HP } from '../../engine/duel.ts';
import type { BattleProps } from './props.ts';
import type { Round } from './useRound.ts';

export function useTools({ team, tools, onUse }: BattleProps, round: Round) {
  const { scene, duel, options, struck, live, playing, intro, dressed } = round;
  /** 裝備送的免費提示，每場重新算；戰前換裝也重新算 */
  const [free, setFree] = useState(team.perks.hint);
  useEffect(() => { if (intro) setFree(team.perks.hint); }, [dressed]);
  const strike = () => {
    if (!live || playing || struck.length || options.choices.length <= 2) return;
    const wrong = hintChoice(options.choices.length, options.answer, Math.random);
    if (wrong === null) return;
    if (free > 0) setFree(free - 1); else if (!onUse('hint')) return;
    round.setStruck([wrong]);
  };
  const drink = () => {
    if (!live || playing) return;
    const after = heal(duel);
    if (after === duel || !onUse('heal')) return;
    round.setDuel(after);
    scene.recover(after.hp - duel.hp);
    round.setNote(`喝下熱湯，恢復 ${after.hp - duel.hp} 點體力。`);
  };
  const hints = free + tools.hint;
  return {
    free, hints, strike, drink, soups: tools.heal,
    canStrike: hints > 0 && struck.length === 0 && options.choices.length > 2, canDrink: tools.heal > 0 && duel.hp < PLAYER_HP,
  };
}
export type Tools = ReturnType<typeof useTools>;
