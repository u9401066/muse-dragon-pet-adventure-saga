import { TILE } from '../../../src/engine/map.ts';

// 出口的圖示以底部為原點，高 38、向上浮動最多 8。留在門外的第一階。
export const stepPin = (gate: {x:number; y:number}): [number,number] =>
  [gate.x, gate.y + TILE + 14];
