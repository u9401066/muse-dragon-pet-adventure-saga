import { paintPause } from '../../runtime/paintPause.ts';

/** 小尺寸的世界座標霧層。以較淡的值為準，避免每次經過或讀檔時又抹掉一層。 */
export class Mist {
  readonly fringe: Float32Array;
  constructor(private paper: Paper, kept = false) {
    const { width, height } = paper;
    // 同尺寸只共用初始霧紋。足跡一定擦在自己的畫布上。
    if (ready?.width === width && ready.height === height) {
      this.fringe = ready.fringe;
      if (!kept) paper.data.set(ready.data);
    } else {
      this.fringe = new Float32Array(width * height);
      fill(paper, this.fringe, 0, height, kept);
    }
  }

  clear(cx:number,cy:number,r:number): boolean {
    if (!(r>0)) return false;
    const {data,width,height}=this.paper;
    const left=Math.max(0,Math.floor(cx-r)),right=Math.min(width,Math.ceil(cx+r));
    const top=Math.max(0,Math.floor(cy-r)),bottom=Math.min(height,Math.ceil(cy+r));
    let changed=false;
    for(let y=top; y<bottom; y++) for(let x=left; x<right; x++) {
      const i=y*width+x, k=4*i+3;
      if (!data[k]) continue;
      const d=Math.sqrt((x+.5-cx)**2+(y+.5-cy)**2)/r;
      if (d>=1) continue;
      // 中心清晰，只有過渡帶受雲紋影響。邊界不擴大靴子的視距。
      const t=Math.min(1, Math.max(0,(d-.54+this.fringe[i]!)/.37));
      const a=Math.round(255*t*t*(3-2*t));
      if (a<data[k]!) { data[k]=a; changed=true; }
    }
    return changed;
  }
}

type Paper = Pick<ImageData, 'data' | 'width' | 'height'>;
type BlankSky = Paper & { fringe: Float32Array };
let ready: BlankSky | undefined;
let pending: Promise<void> | undefined;
export const FOG = 96;

function fill({ data, width }: Paper, fringe: Float32Array, start: number, end: number, kept: boolean) {
  for (let y = start, i = start * width; y < end; y++) {
    const shift = Math.cos(y * .23);
    for (let x = 0; x < width; x++, i++) {
      // 幾層波長不同的細雲，停留原地時不會抖動
      const wisp = .45*Math.sin(x*.37+y*.24) + .35*Math.cos(y*.68-x*.09) + .2*Math.sin(x*1.49-y*.73);
      const bank = Math.sin(x*.13 + shift) * Math.cos(y*.21 + wisp);
      fringe[i] = wisp*.082 + bank*.058;
      if (kept) continue;
      const ink = 5*bank+4*wisp;
      data[i*4] = 241+ink; data[i*4+1] = 233+ink; data[i*4+2] = 213+ink;
      data[i*4+3] = 231+ink*2;
    }
  }
}

/** 只為大地圖準備一張空白底稿，與地表下載重疊。每八列檢查一次時間，
 * 留給瀏覽器繪製載入提示和處理觸控。半成品不會被讀到。 */
export function prepareMist(size: readonly number[], scale: number): Promise<void> {
  const width = Math.ceil(size[0]! * scale / FOG), height = Math.ceil(size[1]! * scale / FOG);
  if (ready?.width === width && ready.height === height) return Promise.resolve();
  if (pending) return pending;
  const make = async () => {
    const sky = { width, height, data: new Uint8ClampedArray(width * height * 4), fringe: new Float32Array(width * height) };
    let until = performance.now() + 4;
    for (let y = 0; y < height; y += 8) {
      fill(sky, sky.fringe, y, Math.min(height, y + 8), false);
      if (y + 8 < height && performance.now() >= until) {
        await paintPause();
        until = performance.now() + 4;
      }
    }
    ready = sky;
  };
  pending = make().finally(() => { pending = undefined; });
  return pending;
}
