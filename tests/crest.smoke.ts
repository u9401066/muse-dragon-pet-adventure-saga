/** Smoke：認名以後的紋路（issue #33 第十三題 C，docs/dragon-lineage.md 第 9 節） */
import { expect, test } from 'bun:test';
import type { StoryNode } from '../src/content/schema.ts';
import { TABLE } from '../src/engine/closing.ts';
import { crestOf, namedItself, NAMING } from '../src/engine/crest.ts';
import { nextStage } from '../src/engine/growth.ts';
import { statsOf } from '../src/engine/stats.ts';
import { apply, type GameAction } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { dragonIn } from '../src/save/server.ts';
import { defaultSave, type DragonStage, type SaveData, type StoryProgress } from '../src/save/types.ts';
import { content, scriptOf } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

const NOW = new Date('2026-12-26T03:00:00Z'), { nodes } = scriptOf(NAMING.script);
const at = (p: Partial<StoryProgress> | null, stage: DragonStage = 'hatchling'): SaveData => { const s = defaultSave(undefined, 7, NOW); s.dragon.stage = stage; if (p) s.progress.story[NAMING.script] = { beat: 0, at: null, ending: null, turns: [], ...p }; return s; };
const run = (s: SaveData, ...actions: GameAction[]) => actions.reduce((x, a) => apply(x, a, NOW, content).save, s);

test('說出名字以前沒有，說完就有；清單剛好是名字以後、下一段以前的格子', () => {
  expect(NAMING.script).toBe(TABLE.quest);
  const after: string[] = [], todo = [(nodes.n16 as { next: string }).next];
  for (let k = todo.pop(); k; k = todo.pop()) { if (k === 'b01' || after.includes(k)) continue; after.push(k); const n: StoryNode = nodes[k]!; if (n.type === 'branch') todo.push(n.then, n.else); else if ('next' in n && n.next) todo.push(n.next); }
  expect(after.sort()).toEqual([...NAMING.after].sort());
  expect(nodes.n16b).toMatchObject({ type: 'narration', show: 'dragon' });
  expect([at(null), at({}), at({ at: 'n15' }), at({ at: 'n16' })].map(crestOf)).toEqual(['none', 'none', 'none', 'none']);
  for (const k of NAMING.after) expect(crestOf(at({ at: k }))).toBe('part');
  for (const beat of [1, 2]) expect(namedItself(at({ beat }))).toBe(true);
});
test('先認名或先成古龍都可以；換樣子、重讀、換名字都不會不見', () => {
  const named = at({ beat: 2, ending: 'margin' });
  for (const stage of ['hatchling', 'juvenile', 'young', 'adult'] as const) expect(crestOf(at({ beat: 1 }, stage))).toBe('part');
  expect([crestOf(at({ beat: 1 }, 'ancient')), crestOf(at({ at: 'n15' }, 'ancient'))]).toEqual(['full', 'none']);
  const again = run(named, { type: 'story', chapter: NAMING.script, beat: 2, at: 'a01' }, { type: 'callDragon', name: '閃電' }, { type: 'look', look: 'silver' });
  expect(again.progress.story[NAMING.script]!.at).toBe('a01');
  expect(crestOf(again)).toBe('part');
  expect(crestOf(parseSave(JSON.parse(JSON.stringify(again))))).toBe('part');
});
test('三個結局都算；力氣、進化條件一樣，房間看不到', () => {
  for (const ending of Object.values(nodes).flatMap((n) => (n.type === 'ending' ? [n.endingId] : []))) expect(crestOf(at({ beat: 2, ending }))).toBe('part');
  const a = at({ at: 'n15' }, 'adult'), b = at({ at: 'n17' }, 'adult'), stats = (s: SaveData) => statsOf(s, { slash: 0, breath: 0 });
  expect(stats(b)).toEqual(stats(a));
  expect(nextStage(b)).toEqual(nextStage(a));
  expect(dragonIn(b, b.dragon.location)).toEqual(dragonIn(a, a.dragon.location));
  expect(Object.keys(b.dragon)).toEqual(Object.keys(a.dragon));
});
