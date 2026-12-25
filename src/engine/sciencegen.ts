/** 自然題產生器：句型在 sciencegen-g3.ts 與 sciencegen-g5.ts，出題的機器是各科共用的 gen.ts */
import { maker } from './gen.ts';
import { GRADE3 } from './sciencegen-g3.ts';
import { GRADE5 } from './sciencegen-g5.ts';

export const { skills: scienceSkills, question: scienceQuestion, byId: scienceById, batch: scienceBatch } = maker('science', { 3: GRADE3, 5: GRADE5 }, 'sciencegen');
