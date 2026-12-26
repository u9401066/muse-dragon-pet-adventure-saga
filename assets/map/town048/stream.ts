import { PERSON_FOOT } from '../scale.ts';

/** 572 張標準立牌的非透明區落在 x=132..379、y=460..723。
 * 只在上傳城鎮貼圖時去除透明邊，保留腳點和原始像素密度。 */
export const crop = { x:120, y:Math.round((768-288)*PERSON_FOOT), width:272, height:288 };
export function compact(key: string, img: HTMLImageElement) {
  if (!key.startsWith('npc-') || img.width !== 512 || img.height !== 768) return img;
  const c = document.createElement('canvas'), {x,y,width,height} = crop;
  c.width = width; c.height = height;
  const g = c.getContext('2d');
  if (!g) return img;
  g.drawImage(img,x,y,width,height,0,0,width,height);
  return c;
}

/** 限制同時進行的下載和解碼，兩次切場要求同一張時共用結果。 */
export class ImageQueue<T> {
  private loading = new Map<string,Promise<T>>();
  private queue: (()=>void)[] = [];
  private running = 0;
  constructor(private read: (url:string)=>Promise<T>, private limit = 6) {}
  get(url:string) {
    const loading = this.loading.get(url);
    if (loading) return loading;
    const work = new Promise<T>((resolve,reject) => {
      const start = () => {
        this.running++;
        Promise.resolve().then(() => this.read(url)).then(resolve,reject).finally(() => {
          this.loading.delete(url);
          this.running--;
          this.queue.shift()?.();
        });
      };
      if (this.running < this.limit) start();
      else this.queue.push(start);
    });
    this.loading.set(url,work);
    return work;
  }
}

/** 舊場景卸載後才汰換。進出房間、休眠戰鬥與任務換景都保留同鎮圖。 */
export class TownSheets {
  private owned = new Set<string>();
  private next = new Set<string>();
  private revision = 0;
  plan(keys: readonly string[]) {
    this.next = new Set(keys);
    this.revision++;
  }
  added(key:string) { this.owned.add(key); }
  afterSwitch(drop: (key:string)=>void) {
    const revision = this.revision;
    return () => {
      if (revision !== this.revision) return;
      for (const key of this.owned) {
        if (this.next.has(key)) continue;
        this.owned.delete(key);
        drop(key);
      }
    };
  }
}
