/** 社會題產生器：句型在 socialgen-g3.ts 到 socialgen-g7.ts，出題的機器是各科共用的 gen.ts */
import { maker } from './gen.ts';
import { GRADE3 } from './socialgen-g3.ts';
import { GRADE4 } from './socialgen-g4.ts';
import { GRADE5 } from './socialgen-g5.ts';
import { GRADE6A } from './socialgen-g6.ts';
import { GRADE6B } from './socialgen-g6b.ts';
import { GRADE7A } from './socialgen-g7.ts';
import { GRADE7B } from './socialgen-g7b.ts';

export const { skills: socialSkills, question: socialQuestion, byId: socialById, batch: socialBatch } = maker('social', { 3: GRADE3, 4: GRADE4, 5: GRADE5, 6: [...GRADE6A, ...GRADE6B], 7: [...GRADE7A, ...GRADE7B] }, 'socialgen');
