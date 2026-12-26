/**
 * 出題程式的插座。句型和知識卡超過一百萬字元，封面用不到，所以分開下載；
 * 還沒插上以前，一律當成「沒有這種題目」。畫面和戰鬥只從這裡拿，不直接引用 made.ts 與 hands.ts。
 */
import type * as All from './makers-all.ts';

type Makers = typeof All;
let all: Makers | null = null;
export const plugMakers = (m: Makers): void => { all = m; };

export const madeBatch: Makers['madeBatch'] = (...a) => all?.madeBatch(...a) ?? [];
export const lostBatch: Makers['lostBatch'] = (...a) => all?.lostBatch(...a) ?? [];
export const recallBatch: Makers['recallBatch'] = (...a) => all?.recallBatch(...a) ?? [];
export const madeById: Makers['madeById'] = (id) => all?.madeById(id);
export const taleOf: Makers['taleOf'] = (q) => all?.taleOf(q);
export const hand: Makers['hand'] = (...a) => all?.hand(...a);
export const handSkills: Makers['handSkills'] = (...a) => all?.handSkills(...a) ?? [];
export const handBatch: Makers['handBatch'] = (...a) => all?.handBatch(...a) ?? [];
export const handById: Makers['handById'] = (id) => all?.handById(id);
