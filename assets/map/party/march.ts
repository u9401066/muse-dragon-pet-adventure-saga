/** 八格只在第一次行走時畫進圖集。腳下和腳影共用同一個地面高度。 */
export function groundOrigin(foot: number, height: number, rise: number) {
  return height ? foot + rise / height : foot;
}

/** 抬翼晚於落腳。翅膀以肩胛為軸，上拍時向後展開，下拍時收回。 */
export function beat(frame: number, frames: number) {
  const t = (frame / frames) * Math.PI * 2;
  return .5 - .5 * Math.cos(t - .48);
}

type Context = CanvasRenderingContext2D;
type Box = { x: number; y: number; w: number; h: number };
type Shape = [number, number][];
/** 原圖上的近翼。從頸側沿前緣繞到翼尖，再沿三道翼骨回到肩。 */
const sideWing: Shape = [[.62,.25],[.53,.22],[.26,.22],[-.02,.41],[-.02,.78],[.16,.60],[.23,.63],[.33,.51],[.43,.51],[.54,.44],[.65,.46]];
const outerWing: Shape = [[.36,.19],[.24,.11],[-.03,.28],[-.03,.65],[.13,.78],[.20,.60],[.31,.45]];

/** 各方向保留原本肩甲、尾巴與披風。肢體分離處以收起的翼根覆蓋。 */
export function dragonStep(g: Context, src: CanvasImageSource, box: Box, side: boolean, frame: number, frames: number) {
  const { x, y, w, h } = box, t = frame / frames * 2 * Math.PI;
  const reach = Math.cos(t), lift = Math.sin(t), spread = beat(frame, frames);
  const wing = (right: boolean) => {
    const shape = side ? sideWing : outerWing, dx = (u: number) => (right ? 1-u : u) * w;
    const px = dx(side ? .59 : .32), py = h * (side ? .38 : .3);
    g.save();
    g.translate(px,py);
    g.rotate((right ? -1 : 1) * spread * (side ? .73 : .63));
    g.translate(-px,-py);
    g.beginPath();
    for (const [u,v] of shape) g.lineTo(dx(u),v*h);
    g.closePath(); g.clip();
    g.drawImage(src,x,y,w,h,0,0,w,h);
    g.restore();
  };
  // 讓遠翼稍早露出，側身時近翼蓋在身體前面。
  if (!side) { wing(false); wing(true); }
  const hip = Math.floor(h * (side ? .75 : .78)), mid = Math.floor(w * (side ? .57 : .50));
  const bob = Math.abs(lift) * h * .024;
  for (const sign of [-1, 1]) {
    const left = sign < 0 ? 0 : mid, wide = sign < 0 ? mid : w - mid;
    const raise = Math.max(0, sign*lift);
    const push = side ? sign * reach * h * .115 : sign * h * .016 * reach;
    // 支撐腳的腳底維持原高，只把另一隻腳提離地面。
    g.save(); g.translate(0,hip-bob);
    g.transform(1,0,push/(h-hip),1 + (bob-raise*h*.079)/(h-hip),0,0);
    g.drawImage(src,x+left,y+hip,wide,h-hip,left,0,wide,h-hip);
    g.restore();
  }
  g.translate(0,-bob);
  g.drawImage(src,x,y,w,hip+1,0,0,w,hip+1);
  if (side) wing(false);
}
