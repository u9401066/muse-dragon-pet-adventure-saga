import { thin } from '../route-depth/thin.ts';

/** 只根據目前在場的立牌判定，不從任務表猜測人物或寶箱。 */
interface Figure { x: number; y: number; visible: boolean; depth: number }
interface Screen { img: Figure; l: number; r: number; t: number; b: number }

/** 只看附近，否則整個村子的房子都會為遠處的人變透明。 */
export function sheltered(screen: Screen, player: { x: number; y: number },
  actors: readonly { img: Figure }[], objects: readonly Figure[]): boolean {
  const behind = (fig: Figure) => {
    if (!fig.visible || fig === screen.img || fig.depth >= screen.b) return false;
    const dx = fig.x - player.x, dy = fig.y - player.y;
    return dx * dx + dy * dy <= 180 * 180 && fig.y > screen.t - 8 &&
      fig.x > screen.l - 10 && fig.x < screen.r + 10 && overlaps(screen.img, fig);
  };
  for (const actor of actors) if (behind(actor.img)) return true;
  return objects.some(behind);
}

/** 透明屋簷不擋人。只有附近真有候選目標時，才縮一次立牌讀取輪廓。 */
interface Facade extends Figure {
  originX: number; originY: number; displayWidth: number; displayHeight: number;
  flipX: boolean; frame: { cutX:number; cutY:number; cutWidth:number; cutHeight:number; source: { image: unknown } };
}
const side = 32;
const silhouettes = new WeakMap<Facade['frame'], Uint8ClampedArray | null>();
export function overlaps(front: Figure, target: Figure) {
  if (!('frame' in front)) return true;
  const img = front as Facade, f = img.frame;
  let alpha = silhouettes.get(f);
  if (alpha === undefined) {
    try {
      const sheet = document.createElement('canvas');
      sheet.width = sheet.height = side;
      const g = sheet.getContext('2d', { willReadFrequently: true })!;
      // 大地圖的樹已經在背景縮好一份小的。有就用它，不必在主執行緒把整張原圖解開
      const whole = f.source.image as CanvasImageSource & { width: number }, small = thin.get(whole), k = small ? small.width / whole.width : 1;
      g.drawImage(small ?? whole,f.cutX*k,f.cutY*k,f.cutWidth*k,f.cutHeight*k,0,0,side,side);
      alpha = g.getImageData(0,0,side,side).data;
    } catch {
      // 在外部圖包不允許讀回畫素的情形，保守沿用外框。
      alpha = null;
    }
    silhouettes.set(f,alpha);
  }
  if (!alpha) return true;
  for (const lift of [8,19,30]) for (const shift of [0,-6,6]) {
    const u = Math.floor((img.originX + (target.x-img.x+shift)/img.displayWidth*(img.flipX?-1:1))*side);
    const v = Math.floor((img.originY + (target.y-img.y-lift)/img.displayHeight)*side);
    if (u>=0 && u<side && v>=0 && v<side && alpha[(v*side+u)*4+3]! > 96) return true;
  }
  return false;
}
