/** 數學題產生器：句型在 mathgen-g3.ts 與 mathgen-g5.ts，出題的機器是各科共用的 gen.ts */
import { maker } from './gen.ts';
import { GRADE3 } from './mathgen-g3.ts';
import { GRADE5 } from './mathgen-g5.ts';

export const { skills: mathSkills, question: mathQuestion, byId: mathById, batch: mathBatch } = maker('math', { 3: GRADE3, 5: GRADE5 }, 'mathgen');
