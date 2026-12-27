/** 舊圖 768 × 640。取不透明度至少一半、實體覆蓋可見寬度至少 15% 的最下列。
 * 用可見寬度決定接地影，不放大圖，也不在手機上讀回像素。 */
const bases: Readonly<Record<string, readonly [bottom: number, width: number]>> = {
  'amber-spring': [577, 531],
  'snow-marker': [559, 533],
  'rain-gauge': [563, 471],
  'estuary-sketch': [546, 479],
  'turtle-lookout': [536, 502],
};

/** 木牌以裱好後的牌腳為準。裁過透明邊的路旁見聞沿用原有尺寸與落腳點。 */
export function waysideGround(id: string, tall: number | null) {
  const base = tall === null ? undefined : bases[id];
  return base
    ? { tall, foot: base[0] / 640, shade: base[1] / 768, inset: 2, flatten: true }
    : { tall, foot: tall === null ? .97 : .94, shade: .94, inset: 4, flatten: false };
}
