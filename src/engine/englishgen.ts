/** 英語題產生器：句型在 englishgen-g3.ts 到 englishgen-g7.ts，字詞在 englishgen-words.ts 與 englishgen-words467.ts，出題的機器是各科共用的 gen.ts */
import { GRADE3 } from './englishgen-g3.ts';
import { GRADE4 } from './englishgen-g4.ts';
import { GRADE5 } from './englishgen-g5.ts';
import { GRADE6 } from './englishgen-g6.ts';
import { GRADE7 } from './englishgen-g7.ts';
import { maker } from './gen.ts';

export const { skills: englishSkills, question: englishQuestion, byId: englishById, batch: englishBatch } = maker('english', { 3: GRADE3, 4: GRADE4, 5: GRADE5, 6: GRADE6, 7: GRADE7 }, 'englishgen');
