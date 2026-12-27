/** 往回看：照孩子實際走過的路，把讀過的劇情重新排出來（docs/story-format.md）。純函式 */
import type { StoryNode, Zone } from '../content/schema.ts';
import type { StoryProgress } from '../save/types.ts';

export interface Told { id: string; node: StoryNode; /** 第幾段 */ beat: number; /** 選擇題選了哪一句 */ chosen?: string; /** 正停在這一格，還沒做完 */ open?: true }
/** 存檔只記岔路：選擇記「下一個節點/第幾個選項」，分岔記「下一個節點」 */
export const turnOf = (next: string, option?: number): string => (option === undefined ? next : `${next}/${option}`);

type Spot = { beat: number; at: string | null; ending?: string | null | undefined };
/** 存檔記的是第幾段。改版後段數變少了，就算站在最後一段；走完的照原來的數 */
export const beatNow = (count: number, s: Spot | undefined): number => (!s ? 0 : s.ending ? s.beat : Math.max(0, Math.min(s.beat, count - 1)));
/** 存檔停的那一頁現在還在不在。不在了，或段數變少了，就退回這一段的開頭 */
export function placeOf(script: { nodes: Readonly<Record<string, StoryNode>>; beats: Zone['beats'] }, s: Spot, at: string | null | undefined = s.at): { at: string; until?: string | undefined } | null {
  const beat = script.beats[beatNow(script.beats.length, s)];
  return beat ? { at: at && script.nodes[at] ? at : beat.at, until: beat.until } : null;
}

/** 只會排出已經讀到的地方。舊存檔沒有記下的岔路，那一段就停在岔路口 */
export function retell(script: { nodes: Readonly<Record<string, StoryNode>>; beats: Zone['beats'] }, s: StoryProgress | undefined): Told[] {
  if (!s) return [];
  const out: Told[] = [], turns = [...s.turns], now = s.at ? beatNow(script.beats.length, s) : s.beat; // 段數已經數完，就是全都讀過
  for (const [beat, { at, until }] of script.beats.entries()) {
    if (beat > now || (beat === now && !s.at)) break;
    const part: Told[] = [];
    let id: string | undefined = at;
    // 劇本不會無限回頭；上限只防改壞的存檔
    for (let step = 0; id && id !== until && step < 600; step++) {
      const node: StoryNode | undefined = script.nodes[id];
      if (!node) break;
      // 出版以後才加的分岔，舊存檔不會有紀錄：從前讀的就是 else 那一邊
      if (node.type === 'branch') { id = turns[0] === node.then || turns[0] === node.else ? turns.shift() : !node.late ? undefined : s.ending === node.then ? node.then : node.else; continue; }
      const told: Told = { id, node, beat };
      part.push(told);
      if (beat === now && id === s.at && turns.length === 0) break;
      if (node.type === 'ending') break;
      if (node.type !== 'choice') { id = node.next; continue; }
      const pick = node.options.findIndex((o, i) => turns[0] === turnOf(o.next, i));
      id = pick < 0 ? undefined : node.options[pick]!.next;
      if (pick >= 0) { turns.shift(); told.chosen = node.options[pick]!.text; }
    }
    // 還沒讀到的不能先露出來
    const here = beat === now ? part.map((t) => t.id).lastIndexOf(s.at!) : part.length - 1;
    if (beat === now && part[here]) part[here].open = true;
    out.push(...part.slice(0, here + 1));
  }
  return out;
}

type Nodes = Readonly<Record<string, StoryNode>>;
/** 一路讀下去的格子：旁白與對話。其他的都要停下來想、停下來做 */
export type Flow = Extract<StoryNode, { type: 'narration' | 'line' }>;
export const flows = (n: StoryNode | undefined): n is Flow => n?.type === 'narration' || n?.type === 'line';

/** 現在讀的這一段：上一個停下來的地方之後，連著的旁白與對話。停在選擇或題目時，是它前面那一段 */
export function stretchOf(told: readonly Told[]): string[] {
  const last = told.at(-1);
  if (!last) return [];
  const end = flows(last.node) ? told.length : told.length - 1;
  let from = end;
  while (from > 0 && flows(told[from - 1]!.node) && told[from - 1]!.beat === last.beat) from--;
  return told.slice(from, end).map((t) => t.id);
}

export interface Step { id: string; /** 走到這一格要記下的岔路 */ turns: string[] }
/** 分岔不會停留，直接走到成立的那一邊 */
export function land(nodes: Nodes, to: string, until: string | undefined, holds: (flag: string) => boolean): Step {
  const turns: string[] = [];
  for (let n = nodes[to]; to !== until && n?.type === 'branch'; n = nodes[to]) { to = holds(n.if.flag) ? n.then : n.else; turns.push(turnOf(to)); }
  return { id: to, turns };
}
/** 同一段裡，這一格後面還有哪些 */
export function ahead(nodes: Nodes, from: string, until: string | undefined, holds: (flag: string) => boolean): Step[] {
  const out: Step[] = [];
  for (let node = nodes[from]; flows(node) && out.length < 400;) {
    const next = land(nodes, node.next, until, holds);
    if (next.id === until || !flows(nodes[next.id])) break;
    out.push(next); node = nodes[next.id];
  }
  return out;
}
