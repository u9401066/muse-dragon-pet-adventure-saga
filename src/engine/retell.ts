/** 往回看：照孩子實際走過的路，把讀過的劇情重新排出來（docs/story-format.md）。純函式 */
import type { StoryNode, Zone } from '../content/schema.ts';
import type { StoryProgress } from '../save/types.ts';

export interface Told { id: string; node: StoryNode; /** 第幾段 */ beat: number; /** 選擇題選了哪一句 */ chosen?: string }
/** 存檔只記岔路：選擇記「下一個節點/第幾個選項」，分岔記「下一個節點」 */
export const turnOf = (next: string, option?: number): string => (option === undefined ? next : `${next}/${option}`);

/** 只會排出已經讀到的地方。舊存檔沒有記下的岔路，那一段就停在岔路口 */
export function retell(script: { nodes: Readonly<Record<string, StoryNode>>; beats: Zone['beats'] }, s: StoryProgress | undefined): Told[] {
  if (!s) return [];
  const out: Told[] = [], turns = [...s.turns];
  for (const [beat, { at, until }] of script.beats.entries()) {
    if (beat > s.beat || (beat === s.beat && !s.at)) break;
    const part: Told[] = [];
    let id: string | undefined = at;
    // 劇本不會無限回頭；上限只防改壞的存檔
    for (let step = 0; id && id !== until && step < 600; step++) {
      const node: StoryNode | undefined = script.nodes[id];
      if (!node) break;
      if (node.type === 'branch') { id = turns[0] === node.then || turns[0] === node.else ? turns.shift() : undefined; continue; }
      const told: Told = { id, node, beat };
      part.push(told);
      if (beat === s.beat && id === s.at && turns.length === 0) break;
      if (node.type === 'ending') break;
      if (node.type !== 'choice') { id = node.next; continue; }
      const pick = node.options.findIndex((o, i) => turns[0] === turnOf(o.next, i));
      id = pick < 0 ? undefined : node.options[pick]!.next;
      if (pick >= 0) { turns.shift(); told.chosen = node.options[pick]!.text; }
    }
    // 還沒讀到的不能先露出來
    const here = beat === s.beat ? part.map((t) => t.id).lastIndexOf(s.at!) : part.length - 1;
    out.push(...part.slice(0, here + 1));
  }
  return out;
}
