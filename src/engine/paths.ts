/** 同一件事走過的路：世界只看現在的結果，手札留著每一次，龍記得做過的（docs/dragon-lineage.md 第 10 節）。純函式 */
import type { Habit, StoryNode } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { dragonSpeaks } from './ponder.ts';
import { has } from './quest.ts';

type Progress = Pick<SaveData['progress'], 'flags' | 'story' | 'endings'>;

/** 真的走完過的每一種結局，照第一次走到的先後；now 是世界現在的樣子 */
export const pathsOf = (p: Pick<Progress, 'story' | 'endings'>, id: string): { ending: string; now: boolean }[] =>
  (p.endings[id] ?? []).map((ending) => ({ ending, now: ending === p.story[id]?.ending }));

/** 這份劇本的選擇會立下的旗標 */
export const marksOf = (nodes: Readonly<Record<string, StoryNode>>): string[] =>
  [...new Set(Object.values(nodes).flatMap((n) => (n.type === 'choice' ? n.options.flatMap((o) => (o.effects ?? []).flatMap((e) => (e.kind === 'flag' ? [e.flag] : []))) : [])))];

/** 再走一次的時候旗標成不成立：自己這一篇的只看這一次選的，別篇的照世界現在的樣子 */
export const hasAgain = (p: Pick<Progress, 'flags' | 'story'>, id: string, marks: readonly string[], flag: string): boolean =>
  marks.includes(flag) ? !!p.story[id]?.again?.flags.includes(flag) : has(p, flag);

/** 冒險裡的龍學到的習慣。走過不只一條路，就換成兩邊都做得到的那一句；牠不在身邊時不說 */
export function habitOf(list: readonly Habit[], p: Progress): string | undefined {
  if (!dragonSpeaks(p)) return undefined;
  const order = Object.keys(p.story), last = list.filter((h) => p.story[h.quest]?.ending).sort((a, b) => order.indexOf(a.quest) - order.indexOf(b.quest)).at(-1);
  if (!last) return undefined;
  const been = pathsOf(p, last.quest).map((x) => x.ending);
  return Object.keys(last.after).every((e) => been.includes(e)) ? last.all : last.after[p.story[last.quest]!.ending!];
}
