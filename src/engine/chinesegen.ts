/**
 * 國語出題器：人工寫好、逐筆檢查過的資料表，加上程式組合。
 * 同一個題號一定做出同一題；答案由資料或程式算出，錯誤選項來自孩子真的會犯的錯。
 */
import { maker } from './gen.ts';
import { GRADE3 } from './chinesegen-g3.ts';
import { GRADE4 } from './chinesegen-g4.ts';
import { GRADE5 } from './chinesegen-g5.ts';
import { GRADE6 } from './chinesegen-g6.ts';
import { GRADE7 } from './chinesegen-g7.ts';

export const { skills: chineseSkills, question: chineseQuestion, byId: chineseById, batch: chineseBatch } = maker('chinese', { 3: GRADE3, 4: GRADE4, 5: GRADE5, 6: GRADE6, 7: GRADE7 }, 'chinesegen');
