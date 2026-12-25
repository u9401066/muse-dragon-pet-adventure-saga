import type { Foe } from '../../../src/content/schema.ts';
import { BREATH, breathOf } from '../../../src/engine/breath.ts';

/** 開戰以前看得到的事：氣息、難易，以及「困難」。題目是幾年級的，進了戰鬥才在角落標出來。 */
export function Challenge({ foe, hard = false, difficulty, mixed = false }: {
  foe: Foe; /** 超過孩子的程度 */ hard?: boolean; difficulty?: string; mixed?: boolean;
}) {
  const air = BREATH[breathOf(foe.kind)];
  return <div className="challenge">
    {hard && <b>困難</b>}
    <span><i aria-hidden="true" style={{ backgroundColor: mixed ? '#916525' : air.color }} />{mixed ? '混合試煉' : air.name}</span>
    {difficulty && <span>{difficulty}</span>}
  </div>;
}
