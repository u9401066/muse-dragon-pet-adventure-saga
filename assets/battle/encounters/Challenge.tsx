import type { Foe } from '../../../src/content/schema.ts';
import { BREATH, breathOf } from '../../../src/engine/breath.ts';
import { gradeLabel } from '../../../src/engine/duel.ts';

/** 年級屬於題庫。限時仍依孩子的閱讀速度計算。 */
export function Challenge({ foe, grade, difficulty, mixed = false }: {
  foe: Foe; grade: number; difficulty?: string; mixed?: boolean;
}) {
  const air = BREATH[breathOf(foe.kind)];
  return <div className="challenge">
    <b>{gradeLabel(grade)}</b>
    <span><i aria-hidden="true" style={{ backgroundColor: mixed ? '#916525' : air.color }} />{mixed ? '混合試煉' : air.name}</span>
    {difficulty && <span>{difficulty}</span>}
  </div>;
}
