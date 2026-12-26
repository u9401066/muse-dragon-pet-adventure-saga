/** 自然題產生器：句型在 sciencegen-g3.ts 到 sciencegen-g7.ts，出題的機器是各科共用的 gen.ts */
import { maker } from './gen.ts';
import { GRADE3 } from './sciencegen-g3.ts';
import { GRADE4 } from './sciencegen-g4.ts';
import { GRADE5 } from './sciencegen-g5.ts';
import { WEATHER5 } from './sciencegen-g5b.ts';
import { GRADE6A } from './sciencegen-g6.ts';
import { GRADE6B } from './sciencegen-g6b.ts';
import { GRADE7A } from './sciencegen-g7.ts';
import { GRADE7B } from './sciencegen-g7b.ts';

export const { skills: scienceSkills, question: scienceQuestion, byId: scienceById, batch: scienceBatch } = maker('science', { 3: GRADE3, 4: GRADE4, 5: [...GRADE5, ...WEATHER5], 6: [...GRADE6A, ...GRADE6B], 7: [...GRADE7A, ...GRADE7B] }, 'sciencegen');
