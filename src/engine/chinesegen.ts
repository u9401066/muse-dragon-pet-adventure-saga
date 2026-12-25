/**
 * 國語出題器：人工寫好、逐筆檢查過的資料表，加上程式組合。
 * 同一個題號一定做出同一題；答案由資料或程式算出，錯誤選項來自孩子真的會犯的錯。
 */
import { maker } from './gen.ts';
import { GRADE3 } from './chinesegen-g3.ts';
import { GRADE5 } from './chinesegen-g5.ts';

export const { skills: chineseSkills, question: chineseQuestion, byId: chineseById, batch: chineseBatch } = maker('chinese', { 3: GRADE3, 5: GRADE5 }, 'chinesegen');
