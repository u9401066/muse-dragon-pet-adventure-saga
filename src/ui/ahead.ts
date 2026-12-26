import { mayWarm } from '../../assets/gentle/scenes.ts';
/** 網站版：走進一個地區以後，在背景先抓那一區的頭像與插圖，對話時不必等。網路慢、省流量或切到別的分頁時就停下 */
import { canWarm } from '../../assets/runtime/media.ts';

type List = Record<string, string[]>;
let load: (() => Promise<List>) | null = null, list: Promise<List> | null = null;
export const aheadFrom = (f: () => Promise<List>): void => { load = f; list = null; };

const seen = new Set<string>();
let turn = 0;
const one = (src: string): Promise<void> => new Promise((done) => { const img = new Image(); img.onload = img.onerror = () => done(); img.fetchPriority = 'low'; img.src = src; });

/** 同時抓兩張；走到別的地區就改抓新的那一區 */
export async function aheadOf(zone: string): Promise<void> {
  if (!load) return;
  const mine = ++turn, todo = (await (list ??= load()).catch(() => { list = null; return {} as List; }))[zone]?.filter((s) => !seen.has(s)) ?? [];
  const next = async (): Promise<void> => { for (let s = todo.shift(); s && mine === turn && canWarm(); s = todo.shift()) { if (mayWarm(s)) { await one(s); seen.add(s); } } };
  await Promise.all([next(), next()]);
}
