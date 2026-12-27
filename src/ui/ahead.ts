import { mayWarm } from '../../assets/gentle/scenes.ts';
import { arrivalImages } from '../../assets/runtime/arrival.ts';
import { canWarm } from '../../assets/runtime/media.ts';

type List = Record<string, string[]>;
let load: (() => Promise<List>) | null = null, list: Promise<List> | null = null;
export const aheadFrom = (f: () => Promise<List>): void => { load = f; list = null; };

const seen = new Set<string>();
let turn = 0;
const one = (src: string): Promise<void> => new Promise((done) => {
  const img = new Image();
  img.onload = () => { seen.add(src); done(); };
  img.onerror = () => done();
  img.decoding = 'async';
  img.fetchPriority = 'low';
  img.src = src;
});

/** 進場先讓路給地圖與操作。一次一張，換區或切到背景就不再排下一張。 */
export async function aheadOf(zone: string): Promise<void> {
  const mine = ++turn;
  if (!load || !canWarm()) return;
  await new Promise(resolve => setTimeout(resolve, 350));
  if (mine !== turn || !canWarm()) return;
  const files = (await (list ??= load()).catch(() => { list = null; return {} as List; }))[zone];
  if (!files) return;
  for (const src of arrivalImages(files)) {
    if (mine !== turn || !canWarm()) return;
    if (!seen.has(src) && mayWarm(src)) await one(src);
  }
}
