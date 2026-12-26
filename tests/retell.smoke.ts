/** 往回看：重現的內容要和實際走過的路一模一樣（src/engine/retell.ts） */
import { describe, expect, test } from 'bun:test';
import { ahead, flows, land, retell, stretchOf, turnOf } from '../src/engine/retell.ts';
import { defaultSave } from '../src/save/types.ts';
import { parseSave } from '../src/save/schema.ts';
import '../src/ui/packs-all.ts';
import { quests, scriptOf, tales, zones } from '../src/ui/content.ts';
import { stretches } from '../scripts/stretches.ts';
import { batchSchema } from '../src/save/server.ts';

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

describe('smoke：連讀頁', () => {
  const all = [...zones.map((z) => z.story), ...quests.map((q) => q.questId), ...tales.map((t) => t.taleId)];
  test('一句一句讀和整段展開，看到的字、存下的岔路都一樣；中途離開再回來，前面幾句都還在', () => {
    let pages = 0;
    for (const id of all) for (let run = 0; run < 4; run++) {
      const script = scriptOf(id), { nodes } = script, roll = dice(run * 97 + id.length * 31 + 7), s = { beat: 0, at: null as string | null, ending: null, turns: [] as string[] };
      // 同一趟裡，同一個旗標的答案要一樣
      const flags = new Map<string, boolean>(), holds = (f: string) => { if (!flags.has(f)) flags.set(f, roll() < 0.5); return flags.get(f)!; };
      for (const [beat, b] of script.beats.entries()) {
        s.beat = beat; s.at = null;
        let page: string[] = [], whole: string[] = [], late: string[] = [], step = land(nodes, b.at, b.until, holds);
        for (let n = 0; step.id !== b.until && n < 400; n++) {
          const { id: at } = step, node = nodes[at]!;
          s.turns.push(...step.turns);
          if (flows(node)) {
            if (!page.length) { const rest = ahead(nodes, at, b.until, holds); whole = [at, ...rest.map((r) => r.id)]; late = rest.flatMap((r) => r.turns); pages++; } else late.splice(0, step.turns.length).forEach((t, i) => expect(t).toBe(step.turns[i]!));
            page.push(at);
          }
          if (node.type !== 'battle') { s.at = at; expect(stretchOf(retell(script, s))).toEqual(page); }
          const next = node.type === 'ending' ? undefined : node.type === 'choice' ? Math.floor(roll() * node.options.length) : null;
          if (next === undefined) break;
          if (node.type === 'choice') for (const e of node.options[next!]!.effects ?? []) if (e.kind === 'flag') flags.set(e.flag, true);
          const to = next === null ? (node as { next: string }).next : (node as { options: { next: string }[] }).options[next]!.next;
          step = land(nodes, to, b.until, holds);
          if (next !== null) step.turns.unshift(turnOf(to, next));
          if (page.length && (step.id === b.until || !flows(nodes[step.id]))) { expect(page).toEqual(whole); expect(late).toEqual([]); }
          if (!flows(node)) page = [];
        }
        s.turns.push(...(step.id === b.until ? step.turns : []));
      }
    }
    expect(pages).toBeGreaterThan(5_000);
  });
  test('量測：分岔兩邊都算、停在該停的地方，每一格旁白與對話都量得到', () => {
    const line = (next: string, text: string) => ({ type: 'narration' as const, text, next });
    const got = stretches({ beats: [{ objective: '', object: '', at: 'a', until: 'z' }], nodes: {
      a: line('b', '一二三，abc。'), b: { type: 'branch', if: { flag: 'x' }, then: 'c', else: 'd' }, c: line('q', '四五'), d: line('z', '六'),
      q: { type: 'choice', prompt: '？', options: [{ text: '甲', next: 'e' }, { text: '乙', next: 'e' }] }, e: line('z', '七八九十'), z: line('z', '下一段') } });
    expect(got.map((s) => [s.ids.join(''), s.chars, s.stop])).toEqual([['ac', 5, 'choice'], ['e', 4, 'walk'], ['ad', 4, 'walk']]);
    for (const id of all) {
      const script = scriptOf(id), measured = new Set(stretches(script).flatMap((s) => s.ids));
      expect({ id, missed: Object.entries(script.nodes).filter(([k, n]) => flows(n) && !measured.has(k)).map(([k]) => k) }).toEqual({ id, missed: [] });
    }
  });
  test('出版以後才加的分岔：舊存檔往回看，走的是從前讀過的那一邊', () => {
    const script = scriptOf('m5-count-together'), s = { beat: script.beats.length, at: null, ending: 'end1', turns: ['a06e/1', 'e07/0', 'f03'] };
    const ids = retell(script, s).map((t) => t.id);
    expect([ids.includes('b01'), ids.includes('s01'), ids.at(-1)]).toEqual([true, false, 'end1']);
    const late = [...quests, ...zones.map((z) => scriptOf(z.story))].flatMap((q) => Object.values(q.nodes).filter((n) => n.type === 'branch' && n.late));
    expect(late.length).toBeGreaterThan(10);
  });
  test('舊存檔沒有這個設定，從一句一句開始；換成整段也存得進伺服器', () => {
    const old = JSON.parse(JSON.stringify(defaultSave('測', 3)));
    delete old.settings.pace;
    expect(parseSave(old).settings.pace).toBe('line');
    const sent = (pace: string) => batchSchema.shape.actions.safeParse([{ type: 'pace', pace }]).success;
    expect(sent('whole')).toBe(true);
    expect(sent('fast')).toBe(false);
  });
});
