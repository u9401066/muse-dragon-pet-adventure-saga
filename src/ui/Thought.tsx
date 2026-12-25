/** 走完故事以後的手札日記：一小段話，有起有轉，不貼標籤（docs/first-principles.md） */
import type { StoryNode } from '../content/schema.ts';

type Ending = Extract<StoryNode, { type: 'ending' }>;
/** 還沒寫成日記的，先把四句接成一段 */
const textOf = ({ entry, thought: t }: Ending) => entry ?? (t && [t.saw, t.guessed, t.but, t.so].join(''));
export const Thought = ({ of }: { of: Ending }) => { const text = textOf(of); return text ? <p className="entry">{text}</p> : null; };
