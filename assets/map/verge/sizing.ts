import { PER_METER } from '../scale.ts';
import { TILE } from '../../../src/engine/map.ts';

// 依 docs/npc-list.md 暫借通用墨線圖的鎮民。正式圖一到，沿用立牌自己的身高。
const heights: Readonly<Record<string, number>> = {
  奧登: 1.80, 守塔的老阿嬤: 1.50, 守塔的阿嬤: 1.50, 安塞: 1.84, 妮妲: 1.42,
  哈根: 1.68, 佛列: 1.88, 哥文: 1.64, 尤安: 1.32, 尤安的母親: 1.74,
  多姆: 1.72, 補衣服的女人: 1.67, 船長: 1.75, 朵兒: 1.24, 比爾: 1.38,
  海菈: 1.45, 里歐: 1.80, 愛爾莎: 1.72, 柯莉: 1.52, 擺渡人: 1.70,
  哈爾: 1.76, 羅恩: 1.68, 席拉: 1.66,
};

export function borrowedScale(name: string, key: string, height: number): number | undefined {
  // 老狗以肩高計。town.ts 的 62 像素畫布中，肩膀到腳掌約 33 像素。
  if (name === '老狗' && key === 'sheepdog') return .50 * PER_METER / 33;
  // figures.ts 的人物在 92 格的畫布內從頭頂 8 到腳底 84。
  const metres = heights[name];
  if (!metres || !/^(boy|girl|woman|man|elder|smith|sailor|hunter|innkeeper|shepherd)$/.test(key)) return;
  return metres * PER_METER * 92 / (76 * height);
}

// 出口的圖示以底部為原點，高 38、向上浮動最多 8。留在門外的第一階。
export const stepPin = (gate: {x:number; y:number}): [number,number] =>
  [gate.x, gate.y + TILE + 14];
