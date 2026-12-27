/** 給家長看的全書規劃（plan.json 的形狀）。由 scripts/plan.ts 產生 */
import { z } from 'zod';

const amount = z.object({ /** 中文字數，含選項與解析 */ chars: z.number().int(), /** 喚名戰場數 */ fights: z.number().int(), /** 閱讀題數 */ questions: z.number().int() }).strict();
const planTermSchema = z.object({ term: z.enum(['上學期', '寒假', '下學期', '暑假']), acts: z.number().int(), chars: z.number().int(), skills: z.array(z.object({ subject: z.string(), list: z.array(z.string()).min(1) }).strict()) }).strict();
export const planFileSchema = z.object({ volumes: z.array(z.object({ grade: z.number().int().min(3).max(7), acts: z.number().int(), main: amount, /** 沿主線走一遍真的讀到的字，沒走到的岔路不算 */ told: z.number().int(), /** 主線大約幾小時：讀得順的到還在學的 */ hours: z.tuple([z.number().int(), z.number().int()]), /** 主線閱讀題四種各幾題 */ levels: z.object({ retrieve: z.number().int(), infer: z.number().int(), interpret: z.number().int(), evaluate: z.number().int() }).strict(), sides: z.number().int(), side: amount, /** 書庫短文 */ books: z.number().int(), terms: z.array(planTermSchema).length(4) }).strict()).length(5) }).strict();
export type Plan = z.infer<typeof planFileSchema>;
export type PlanTerm = z.infer<typeof planTermSchema>;
