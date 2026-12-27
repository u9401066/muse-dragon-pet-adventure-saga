/** 任務頁：分得出正在跟的、答應過的、等人接的（docs/quest-board.md） */
import { expect, test } from 'bun:test';
import type { StoryNode } from '../src/content/schema.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { aimsOf, boardOf } from '../src/ui/aims.ts';
import { quests, scriptOf, zones } from '../src/ui/content.ts';
import { eventOf, pilesOf, sagaOf } from '../src/ui/events.ts';
import { lead, shotsOf } from '../src/ui/shots.ts';
import { retell, turnOf } from '../src/engine/retell.ts';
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
const past = (more: SaveData['progress']['story'] = {}) => save(null, { 'ch-g0-last-line': at(9, 'end'), [town.story]: at(9, 'seventy-six'), 'm3-line-46': at(9, 'read-aloud'), ...more });
test('做完的依地點分，主線和委託各數各的', () => {
  const here = pilesOf(past({ [trap.questId]: at(9, 'end') })).find((z) => z.zone === 'millstone')!;
  expect(here.acts.map((a) => [a.id, a.n])).toEqual([[town.story, 1], ['m3-line-46', 2]]);
  expect(here.errands).toEqual([trap.questId]);
  expect([here.main.done, here.side.done]).toEqual([2, 1]);
  expect(here.main.all).toBe(1 + quests.filter((q) => q.zone === 'millstone' && q.thread === 'main').length);
  expect(here.side.all).toBe(quests.filter((q) => q.zone === 'millstone' && q.thread !== 'main').length);
});
test('長明城沒有委託，也不先說後面幾卷還會回來', () => {
  const home = pilesOf(past()).find((z) => z.zone === 'everlight')!;
  expect([home.main, home.side]).toEqual([{ done: 1, all: 1 }, { done: 0, all: 0 }]);
});
test('總數對得起來：每一疊加起來，就是存檔裡走完的故事', () => {
  // 全部走完，再逐一核對；五卷都要算得對
  for (const grade of [3, 4, 5, 6, 7] as const) {
    const s = past(), done = [...new Set(zones.map((z) => z.story)), ...quests.map((q) => q.questId)]; s.player.grade = grade;
    for (const id of done) s.progress.story[id] ??= at(9, 'end');
    const piles = pilesOf(s), n = (f: (z: (typeof piles)[number]) => number) => piles.reduce((sum, z) => sum + f(z), 0);
    expect(n((z) => z.main.done) + n((z) => z.side.done)).toBe(done.length);
    expect(n((z) => z.acts.length) + n((z) => z.errands.length)).toBe(done.length);
    for (const z of piles) expect(z.main.done <= z.main.all && z.side.done <= z.side.all, z.zone).toBe(true);
    const saga = sagaOf(s);
    expect([saga.volume, saga.done]).toEqual([grade, saga.all]);
    expect(saga.stops.every((x) => x.state === 'done')).toBe(true);
  }
});
test('主線走到哪裡：這一站是第幾幕、還沒去的為什麼去不了', () => {
  const saga = sagaOf(past()), by = (id: string) => saga.stops.find((x) => x.id === id)!;
  expect(by('everlight').state).toBe('done');
  expect(by('millstone')).toMatchObject({ state: 'now', done: 2, next: 3 });
  expect(by('crossroads-inn')).toMatchObject({ state: 'ahead', why: '雪融化了才走得到' });
  expect(saga.stops.every((x) => zones.find((z) => z.id === x.id)!.grade === 3)).toBe(true);
  expect(saga.last?.id).toBe('m3-line-46');
});
test('事件回顧：有結果、經過，也找得回當時選了什麼', () => {
  // 每一篇都走一次，每個岔路選最後一項
  for (const { id, nodes, beats } of [...zones.map((z) => z.story), ...quests.map((q) => q.questId)].map(scriptOf)) {
    const turns: string[] = [], asked: string[] = []; let ending = '';
    walk: for (const { at: from, until } of beats) for (let k: string | undefined = from, i = 0; k && k !== until; i++) {
      const n: StoryNode = nodes[k]!; if (i > 900) break walk;
      if (n.type === 'ending') { ending = n.endingId; break walk; }
      if (n.type === 'branch') { turns.push(turnOf(n.else)); k = n.else; } else if (n.type === 'choice') { const o: number = n.options.length - 1; turns.push(turnOf(n.options[o]!.next, o)); asked.push(k); k = n.options[o]!.next; } else k = n.next;
    }
    if (!ending) continue; // 一直選同一項會繞回來的，不在這裡走
    const e = eventOf(id, { ...defaultSave().progress, story: { [id]: { beat: beats.length, at: null, ending, turns } } })!;
    expect(e.result.length > 0 && e.entry.length > 0, id).toBe(true);
    expect(e.picks.length, id).toBe(new Set(asked).size);
  }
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

test('插圖回顧：只有走過的格子，一張只出現一次，圖說不印記號也不切斷句子', () => {
  // 序章照存檔真的走過的路；走到一半的事，後面的圖不先露出來
  const id = 'ch-g0-last-line', script = scriptOf(id), all = { [id]: at(script.beats.length, 'end') };
  const shots = shotsOf([id], all), walked = new Set(retell(script, all[id]).map((n) => `${id}/${n.id}`));
  expect(shots.length).toBeGreaterThan(1);
  expect(shots.every((s) => walked.has(s.key))).toBe(true);
  expect(new Set(shots.map((s) => s.src)).size).toBe(shots.length);
  expect(shotsOf([id], { [id]: at(1) }).length).toBeLessThan(shots.length);
  expect(shotsOf(['沒做過'].filter((x) => x in all), all)).toEqual([]);
  expect(lead('{name}，你來了。')).toBe('');
  expect(lead('「你來了。」他說。\n\n他坐下。')).toBe('「你來了。」他說。他坐下。');
  expect(lead('長'.repeat(80) + '。短。')).toBe('長'.repeat(80) + '。');
});
