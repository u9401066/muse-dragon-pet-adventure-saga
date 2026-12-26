/** 線索：把散在各篇的碎片，依同一個謎收在一起。文字在 content/clues，只列走完的篇（docs/clues.md） */
import { files } from '../content/clues/index.ts';
import { type ClueThread, clueFileSchema } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';

export const threads: readonly ClueThread[] = files.flatMap((f) => clueFileSchema.parse(f).threads);
export type Clue = Pick<ClueThread, 'id' | 'title' | 'ask'> & { /** 找到的碎片，照故事的順序 */ got: string[]; /** 還有沒找到的 */ more: boolean; answer?: string };

export const cluesOf = (p: Pick<SaveData['progress'], 'story'>): Clue[] => {
  const read = (id: string) => !!p.story[id]?.ending;
  return threads.flatMap(({ id, title, ask, pieces, answer }) => {
    const got = pieces.filter((x) => read(x.from)).map((x) => x.text), solved = answer && read(answer.from);
    return got.length || solved ? [{ id, title, ask, got, more: !solved, ...(solved ? { answer: answer.text } : {}) }] : [];
  });
};
/** 走完這一篇，哪幾條線索會多一塊 */
export const cluesFrom = (id: string): ClueThread[] => threads.filter((t) => t.pieces.some((x) => x.from === id) || t.answer?.from === id);
