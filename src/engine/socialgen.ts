/** 社會題產生器：句型在 socialgen-g3.ts 與 socialgen-g5.ts，出題的機器是各科共用的 gen.ts */
import { maker } from './gen.ts';
import { GRADE3 } from './socialgen-g3.ts';
import { GRADE5 } from './socialgen-g5.ts';

export const { skills: socialSkills, question: socialQuestion, byId: socialById, batch: socialBatch } = maker('social', { 3: GRADE3, 5: GRADE5 }, 'socialgen');
