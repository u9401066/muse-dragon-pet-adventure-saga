/** 英語題產生器：句型在 englishgen-g3.ts 與 englishgen-g5.ts，字詞在 englishgen-words.ts，出題的機器是各科共用的 gen.ts */
import { GRADE3 } from './englishgen-g3.ts';
import { GRADE5 } from './englishgen-g5.ts';
import { maker } from './gen.ts';

export const { skills: englishSkills, question: englishQuestion, byId: englishById, batch: englishBatch } = maker('english', { 3: GRADE3, 5: GRADE5 }, 'englishgen');
