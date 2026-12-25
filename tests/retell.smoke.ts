/** 往回看：重現的內容要和實際走過的路一模一樣（src/engine/retell.ts） */
import { describe, expect, test } from 'bun:test';
import { retell, turnOf } from '../src/engine/retell.ts';
import { defaultSave } from '../src/save/types.ts';
import { parseSave } from '../src/save/schema.ts';
import '../src/ui/packs-all.ts';
import { quests, scriptOf, zones } from '../src/ui/content.ts';

/** 固定種子的亂數，失敗時可以重現 */
const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

describe('smoke：往回看', () => {
  test('每一份劇本，走到哪裡都能原樣重現，也不會露出後面的內容', () => {
    let steps = 0;
    for (const id of [...zones.map((z) => z.story), ...quests.map((q) => q.questId)]) for (let run = 0; run < 6; run++) {
      const script = scriptOf(id), roll = dice(run * 97 + id.length * 31 + 7), s = { beat: 0, at: null as string | null, ending: null, turns: [] as string[] }, seen: string[] = [], said: string[] = [];
      for (const [beat, b] of script.beats.entries()) {
        s.beat = beat; s.at = null;
        for (let at = b.at, held: string[] = [], n = 0; at !== b.until; n++) {
          const node = script.nodes[at]!;
          if (n > 400) break;
          if (node.type === 'branch') { at = roll() < 0.5 ? node.then : node.else; held.push(turnOf(at)); if (at === b.until) s.turns.push(...held.splice(0)); continue; }
          seen.push(at);
          // 戰鬥不存位置：贏了才把前面的岔路一起記下
          if (node.type !== 'battle') { s.at = at; s.turns.push(...held.splice(0)); }
          if (node.type !== 'battle') expect(retell(script, s).map((t) => t.id)).toEqual(seen);
          steps++;
          if (node.type === 'ending') break;
          if (node.type === 'choice') { const i = Math.floor(roll() * node.options.length), o = node.options[i]!; said.push(o.text); held.push(turnOf(o.next, i)); at = o.next; } else at = node.next;
          if (at === b.until) s.turns.push(...held.splice(0));
        }
      }
      s.beat = script.beats.length; s.at = null;
      const all = retell(script, s);
      expect(all.map((t) => t.id)).toEqual(seen);
      expect(all.flatMap((t) => t.chosen ?? [])).toEqual(said);
    }
    expect(steps).toBeGreaterThan(10_000);
  });
  test('舊存檔沒有記岔路：讀得進來，也不會露出還沒讀到的內容', () => {
    const old = JSON.parse(JSON.stringify(defaultSave('測', 3)));
    const script = scriptOf('m3-growing-granary'), at = script.beats[1]!.at;
    old.progress.story['m3-growing-granary'] = { beat: 1, at, ending: null };
    const s = parseSave(old).progress.story['m3-growing-granary']!;
    expect(s.turns).toEqual([]);
    const told = retell(script, s);
    expect(told.at(-1)!.id).toBe(at);
    expect(told.every((t) => t.beat <= 1)).toBe(true);
  });
});
