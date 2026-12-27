/** 以起手時的世界座標排招，重排時只換鏡頭。影子、裝備、龍息與目標共用同一個倍率。 */
export function battleView(w: number, h: number, top: number, width: number, height: number, hud: number) {
  // 地面固定在可見區底部。旋轉後可能變得又寬又矮，先保留文字區，再容納最高的角色。
  const room = Math.max(Math.min(36, height), height - hud - 3);
  const zoom = Math.min(width / w, room / Math.max(1, h - top));
  const wide = width / zoom, tall = height / zoom;
  return { zoom, x: (w - wide) / 2, y: h - tall, wide, tall };
}
