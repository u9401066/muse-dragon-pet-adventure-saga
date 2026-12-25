/** 數學題產生器：句型在 mathgen-g3.ts、mathgen-g5.ts 與 mathgen-lost.ts（消失的規則），出題的機器是各科共用的 gen.ts */
import { maker } from './gen.ts';
import { GRADE3 } from './mathgen-g3.ts';
import { GRADE5 } from './mathgen-g5.ts';
import { LOST3, LOST5 } from './mathgen-lost.ts';

export const { skills: mathSkills, question: mathQuestion, byId: mathById, batch: mathBatch } = maker('math', { 3: [...GRADE3, LOST3], 5: [...GRADE5, LOST5] }, 'mathgen');
