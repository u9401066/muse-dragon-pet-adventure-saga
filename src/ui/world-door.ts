/**
 * 遊戲世界（Phaser 和三個場景）另外一包：封面用不到它，封面出現以後才在背後抓（docs/packs.md「先出封面，再抓遊戲世界」）。
 * 主程式一律從這裡拿，不直接引用 world/index.ts；要用型別就寫 import type。
 */
import { again, patience } from '../../assets/runtime/steady.ts';
import { faultOf, type Fault } from './edition.ts';
import { whyLost } from './part.ts';

type Kit = typeof import('./world/index.ts');
const load = (): Promise<Kit> => import('./world/index.ts').catch(async (e: unknown) => { throw await whyLost(e, '遊戲世界'); });

/** 封面的字型和圖最多讓這麼久；網路太慢就一起抓，不讓孩子一直對著沒有圖的封面 */
export const YIELD = 8000;
let job: Promise<Kit> | null = null, clear = true, passed = Promise.resolve();
/** 開始抓；已經在抓就等同一次，抓不到的不留著，下次再抓 */
export function openWorld(get: () => Promise<Kit> = load): Promise<Kit> {
  if (job) return job;
  let done = (): void => undefined;
  passed = new Promise((ok) => { done = () => { clear = true; ok(); }; });
  clear = false;
  const late = setTimeout(done, YIELD);
  // 第一次就抓不到：多半是斷線，封面的圖不必陪著等
  const first = () => get().finally(() => { clearTimeout(late); done(); });
  return job = again(first).catch((e: unknown) => { job = null; throw e; });
}
/**
 * 抓到為止的經過，useWalk.ts 用。回傳的函式叫幾次都只有一趟在抓；抓到了就不再抓。
 * say：為什麼還沒有。停住超過一分鐘先說 slow，那一趟仍然在等，到了照樣叫 got。
 */
export function seekWorld(say: (why: Fault) => void, got: (kit: Kit) => void, get: () => Promise<Kit> = openWorld): () => Promise<void> {
  let busy = false, turn = 0;
  return async () => {
    if (busy) return;
    busy = true;
    const mine = ++turn, long = setTimeout(() => say('slow'), patience.long), kit = await get().catch(async (e: unknown) => {
      console.error('遊戲世界沒有送到', e);
      // 先放下再去問原因：問要幾秒，網路剛好在這時回來也能再抓。又抓了一趟，就不說這一趟的事
      busy = false; clearTimeout(long);
      const why = await faultOf(e);
      if (mine === turn) say(why);
      return null;
    });
    clearTimeout(long);
    if (kit) got(kit);
  };
}
/** 網路是不是空出來了。沒有在抓世界時一律是，封面可以馬上放圖 */
export const laneClear = (): boolean => clear;
/** 等遊戲世界先下載完，或決定不等了 */
export const lane = (): Promise<void> => passed;
