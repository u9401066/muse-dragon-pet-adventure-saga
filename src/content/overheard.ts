/** 路上聽見的話（docs/small-map.md「路上的話」）：overheard.json 的格式。id 出版以後不改，已聽紀錄靠它 */
import { z } from 'zod';

const flag = z.string().regex(/^[a-z0-9:-]+$/);
/** road 是旁白：沒有人開口，只是路過時看見的事 */
const lines = z.array(z.object({ who: z.enum(['dragon', 'sylvie', 'road']), text: z.string().min(1).max(48) })).length(2);
const cell = z.number().int().nonnegative();
const talkSchema = z.object({
  /** 地區/主題/第幾次來 */
  id: z.string().regex(/^[a-z-]+\/[a-z]+\/[012]$/),
  /** 0 初訪、1 事後、2 重遊；照這個地方的 gates 走到哪一關 */
  visit: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  /** 手札上寫的地點 */
  spot: z.string().min(1).max(12),
  /** 走進這一塊才會說：[欄, 列, 寬, 高]，單位是格 */
  area: z.tuple([cell, cell, cell.min(1), cell.min(1)]),
  /** 都成立才說；任一個 until 成立就過期 */
  needs: z.array(flag).optional(),
  until: z.array(flag).optional(),
  lines,
  /** 手札裡展開才看得到 */
  note: z.string().max(120).optional(),
  /** 照孩子選過的路換一種說法，由上往下第一個成立的；都不成立就用上面的 lines */
  versions: z.array(z.object({ key: z.string().regex(/^[a-z]+$/), if: flag, lines, note: z.string().max(120).optional() })).optional(),
});
export const overheardFileSchema = z.object({
  /** 這段時間整套安靜：國一暑假起風以後，大家都離開家了 */
  hush: z.object({ from: flag, until: flag }),
  overheard: z.array(z.object({ zone: z.string(), /** 三次造訪各從哪一幕走完開始 */ gates: z.tuple([z.string(), z.string(), z.string()]), talks: z.array(talkSchema).min(1) })).min(1),
});
export type Overheard = z.infer<typeof overheardFileSchema>;
export type Talk = Overheard['overheard'][number]['talks'][number];
