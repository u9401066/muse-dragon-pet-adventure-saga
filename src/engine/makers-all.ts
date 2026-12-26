/** 全部的出題程式與知識卡，一整包。遊戲在翻開存檔時才下載它（src/ui/main-packs.ts），測試、伺服器與單一檔案版一開始就載入 */
export { hand, handBatch, handById, handSkills } from './hands.ts';
export { lostBatch, madeBatch, madeById, recallBatch, taleOf } from './made.ts';
