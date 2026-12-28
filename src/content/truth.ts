/** 「真的有這種事」的資料格式（docs/truth.md）。自己一檔，才不會跟著 schema.ts 進到一開始就下載的主程式 */
import { z } from 'zod';

/** 「真的有這種事」的一條（docs/truth.md）。mark：real 真的有、adapted 改編的、made 遊戲編的 */
const truthSchema = z.object({
  id: z.string().regex(/^[a-z-]+$/), grade: z.number().int().min(3).max(7), mark: z.enum(['real', 'adapted', 'made']), /** 標題 */ what: z.string().min(4).max(20),
  /** 走完這一段故事、讀完這篇書庫短文（r5-006）或排好這塊名字石（stone:book）才會出現；以前連標題都不說 */
  after: z.string().min(1),
  /** 真的：世界上真的有的事；改編的：遊戲照著它做了什麼；編的：哪些是寫故事的人想出來的 */
  real: z.string().min(40).max(320).optional(), adapted: z.string().min(6).max(80).optional(), made: z.string().min(6).max(160),
  sources: z.array(z.object({ /** 來源叫什麼 */ from: z.string().min(2).max(40), url: z.string().url().startsWith('http'), /** 不是中文的才寫 */ lang: z.enum(['英文', '德文', '西班牙文', '日文', '法文', '義大利文']).optional() }).strict()).max(5),
}).strict().superRefine((t, ctx) => {
  const bad = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${t.id}：${message}` });
  if (t.mark === 'made' ? t.real || t.sources.length : !t.real || !t.sources.length) bad(t.mark === 'made' ? '遊戲編的不寫「真的」，也不附來源' : '要寫真的是什麼，並附上來源');
  if (t.mark === 'adapted' && !t.adapted) bad('改編的要寫遊戲照著做了什麼');
});
export const truthFileSchema = z.object({ truths: z.array(truthSchema).min(1) }).refine((f) => new Set(f.truths.map((t) => t.id)).size === f.truths.length, '代號不可重複');
export type Truth = z.infer<typeof truthSchema>;
/** 網站的中文名字，照語言分開放；子網域沒有寫就用上一層的 */
export const siteFileSchema = z.object({ sites: z.record(z.enum(['中文', '英文', '日文', '法文', '義大利文']), z.record(/** 網域；同一個網站有別種語言的，後面可以加路徑 */ z.string().regex(/^[a-z0-9.-]+(\/[\w.-]+)*$/), z.string().min(2).max(30))) });
