/** 任務頁：分得出正在跟的、答應過的、等人接的（docs/quest-board.md） */
import { expect, test } from 'bun:test';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { aimsOf, boardOf } from '../src/ui/aims.ts';
import { quests, zones } from '../src/ui/content.ts';
import { beatOf } from '../src/engine/quest.ts';
import '../src/ui/packs-all.ts';

const at = (beat: number, ending: string | null = null) => ({ beat, at: null, ending, turns: [] });
const town = zones.find((z) => z.id === 'millstone')!, trap = quests.find((q) => q.questId === 'q3-ink-trap')!;
const save = (tracked: string | null, story: SaveData['progress']['story']): SaveData => { const s = defaultSave(); s.player.grade = 3; Object.assign(s.progress, { tracked, story }); return s; };

test('沒有接委託：跟著的是主線，寫得出下一步與第幾步', () => {
  const b = boardOf(save(null, { 'ch-g0-last-line': at(9, 'end'), [town.story]: at(1) }), 'millstone');
  expect(b.now).toMatchObject({ id: town.story, zone: 'millstone', step: 1, steps: town.beats.length, next: town.beats[1]!.objective });
  expect(b.taken).toEqual([]);
  expect(b.open.length).toBeGreaterThan(0);
});
test('跟著委託：它排最上面，不重複列在答應過的事，主線還找得到', () => {
  const story = { 'ch-g0-last-line': at(9, 'end'), [town.story]: at(1), [trap.questId]: at(1) }, s = save(trap.questId, story), b = boardOf(s, 'millstone');
  expect(b.now).toMatchObject({ id: trap.questId, giver: trap.giver });
  expect(b.taken.map((t) => t.id)).not.toContain(trap.questId);
  expect(b.main?.id).toBe(town.story);
  expect(aimsOf(s, town).about).toEqual({ side: true, title: trap.title });
  // 改回主線：委託回到「答應過的事」
  const back = boardOf(save(null, story), 'millstone');
  expect(back.now?.id).toBe(town.story);
  expect(back.taken.map((t) => t.id)).toContain(trap.questId);
});
test('做完的依地點分，寫得出這裡有幾件委託', () => {
  const b = boardOf(save(null, { 'ch-g0-last-line': at(9, 'end'), [town.story]: at(9, 'seventy-six'), [trap.questId]: at(9, 'end') }), 'millstone');
  const here = b.done.find((z) => z.zone === 'millstone')!;
  expect(here.ids).toEqual([town.story, trap.questId]);
  expect(here.side).toBe(1);
  expect(here.all).toBeGreaterThan(here.side);
});
test('改版後多了幾步的故事，舊存檔走完的不會又被叫回去做', () => {
  for (const z of zones) {
    const save = defaultSave();
    save.progress.story[z.story] = { beat: 1, at: null, ending: 'z', turns: [] };
    expect([z.id, aimsOf(save, z).goal]).toEqual([z.id, undefined]);
  }
  const long = quests.find((q) => q.beats.length > 2 && !q.needs)!, save = defaultSave();
  save.progress.story[long.questId] = { beat: 1, at: null, ending: 'z', turns: [] };
  expect(beatOf(long, save.progress)).toBeUndefined();
});
