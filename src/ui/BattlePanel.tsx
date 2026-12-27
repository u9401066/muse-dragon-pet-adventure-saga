/** 喚名戰（docs/battle.md）：現在顯示哪一塊。接線在 battle/useBout.ts，出招與規則各有自己的檔，對照表在 docs/battle.md */
import { gentleText } from '../../assets/gentle/display.ts';
import { isLost } from '../engine/gen.ts';
import { Bars } from './battle/Bars.tsx';
import { Ending, RoadEnding } from './battle/Ending.tsx';
import { Intro } from './battle/Intro.tsx';
import { Leave } from './battle/Leave.tsx';
import { Moves } from './battle/Moves.tsx';
import type { BattleProps } from './battle/props.ts';
import { Question } from './battle/Question.tsx';
import { type Bout, useBout } from './battle/useBout.ts';
import { companionOf } from './battle/words.ts';
import { NameCall } from './NameCall.tsx';

/** 下半頁：開場 → 答題與出招（中間可以喊真名）→ 結算 */
function Desk({ bout }: { bout: Bout }) {
  const { props: { foe, road }, round: { duel, intro, over, playing, calling, setCalling }, turn } = bout;
  if (intro) return <Intro bout={bout} />;
  if (over && !playing) return road ? <RoadEnding bout={bout} /> : <Ending bout={bout} />;
  if (calling) return <NameCall foe={foe} name={companionOf(foe)} text={foe.inscription} foeHp={duel.foeHp} max={foe.hp} clue={gentleText(foe.intro)} tiles={calling} onCall={turn.shout} onBack={() => setCalling(null)} />;
  return <><Question bout={bout} /><Moves bout={bout} /></>;
}

export function BattlePanel(props: BattleProps) {
  const bout = useBout(props), { round, fit } = bout, { q, options, picked, intro, over, ended, leaving } = round;
  return (
    <div className="battle" data-fit={intro || over ? 0 : fit.step} data-lost={intro || over || !isLost(q.id) ? undefined : picked === options.answer ? 'back' : 'gone'}>
      <Bars bout={bout} />
      <Leave bout={bout} />
      <section className="desk" inert={leaving && !over && !ended}><Desk bout={bout} /></section>
    </div>
  );
}
