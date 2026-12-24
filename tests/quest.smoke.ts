/** Smoke：支線接得上地圖，走得完，旗標與證物算得對（docs/story-format.md） */
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { itemFileSchema, foeFileSchema, questSchema, storyChapterSchema, zoneSchema, type Quest, type StoryNode } from '../src/content/schema.ts';
import { objectsOf, reachable, roomZone, standTiles } from '../src/engine/map.ts';
import { changedTalk, dress, evidenceOf, has, questAt, stateOf } from '../src/engine/quest.ts';
import { defaultSave } from '../src/save/types.ts';

const json = (p: string): unknown => JSON.parse(readFileSync(p, 'utf-8'));
const load = <T,>(dir: string, parse: (v: unknown) => T): T[] => readdirSync(`src/content/${dir}`).filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).map((f) => parse(json(`src/content/${dir}/${f}`)));
const zones = load('maps', (v) => zoneSchema.parse(v)), stories = load('story', (v) => storyChapterSchema.parse(v)), quests = load('quests', (v) => questSchema.parse(v));
const foes = foeFileSchema.parse(json('src/content/foes.json')).foes.map((f) => f.id);
const items = ['items', 'gear', ...readdirSync('src/content/goods').filter((f) => f.endsWith('.json')).map((f) => `goods/${f.slice(0, -5)}`)].flatMap((f) => itemFileSchema.parse(json(`src/content/${f}.json`)).items.map((i) => i.id));

/** 從一個節點走得到的所有節點 */
const walk = (nodes: Record<string, StoryNode>, from: string): Set<string> => {
  const seen = new Set<string>(), queue = [from];
  while (queue.length) {
    const id = queue.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const n = nodes[id]!;
    if ('next' in n) queue.push(n.next);
    if (n.type === 'choice') queue.push(...n.options.map((o) => o.next));
    if (n.type === 'branch') queue.push(n.then, n.else);
  }
  return seen;
};

describe('smoke：劇本', () => {
  for (const s of [...stories.map((c) => ({ id: c.chapterId, start: c.startNode, nodes: c.nodes })), ...quests.map((q) => ({ id: q.questId, start: q.beats[0]!.at, nodes: q.nodes }))])
    test(`${s.id}：每個節點都走得到，對手與獎勵都存在`, () => {
      const seen = walk(s.nodes, s.start);
      expect(Object.keys(s.nodes).filter((n) => !seen.has(n))).toEqual([]);
      for (const n of Object.values(s.nodes)) {
        if (n.type === 'battle') expect(foes).toContain(n.foe);
        if (n.type === 'ending') for (const r of n.rewards ?? []) if (r.kind === 'item') expect(items).toContain(r.id);
      }
    });
  test('閱讀題的編號全作不重複', () => {
    const ids = [...stories, ...quests].flatMap((s) => Object.values(s.nodes)).flatMap((n) => (n.type === 'passage' ? n.questions.map((q) => q.id) : []));
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
  });
});

for (const q of quests) describe(`smoke：支線 ${q.questId}`, () => {
  const zone = zones.find((z) => z.id === q.zone)!, story = `done:${zone.story}`;
  test('段落、新增的物件與改變的話都對得上地圖', () => {
    const save = defaultSave(), p = save.progress;
    for (const f of q.needs ?? []) { const [, id, end] = f.split(':'); if (f.startsWith('done:')) p.story[id!] = { beat: 9, at: null, ending: end ?? 'x' }; else p.flags.push(f); }
    expect([q.needs?.includes(story) ?? false, stateOf(q, p)][1]).toBe('open');
    const full = dress(zone, [q], p), ids = objectsOf(full).map((o) => o.id);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
    for (const b of q.beats) expect(ids).toContain(b.object);
    for (const c of q.changes) expect([...ids, ...(q.adds ?? []).map((a) => a.id)]).toContain(c.object);
    for (const [i, b] of q.beats.entries()) { expect(b.until).toBe(q.beats[i + 1]?.at); expect(walk(q.nodes, b.at).has(b.until ?? b.at)).toBe(true); }
    // 新擺上去的東西不擋路，也都碰得到
    const seen = reachable(full);
    for (const o of full.objects) expect([o.id, standTiles(o).some(([c, r]) => seen.has(`${c},${r}`))]).toEqual([o.id, true]);
    for (const r of full.rooms ?? []) { const inner = roomZone(full, r.id), way = reachable(inner); expect(way.has(r.door.join(','))).toBe(true); for (const o of inner.objects) expect([o.id, standTiles(o).some(([c, w]) => way.has(`${c},${w}`))]).toEqual([o.id, true]); }
  });
});

describe('smoke：支線進度', () => {
  const end: StoryNode = { type: 'ending', endingId: 'kept', title: '收好了' };
  const quest = { questId: 'q3-demo', zone: 'millstone', needs: ['done:ch:good'], beats: [{ object: 'a', at: 'n1', until: 'n2', objective: '一' }, { object: 'b', at: 'n2', objective: '二' }], adds: [{ id: 'cup', kind: 'clue', sprite: 'stone', name: '杯子', at: [1, 1] }, { id: 'gone', kind: 'clue', sprite: 'stone', name: '灰', at: [2, 1], when: 'after' }], changes: [{ object: 'a', talk: ['謝謝'] }], nodes: { n1: { type: 'narration', text: '一', next: 'n2' }, n2: end } } as unknown as Quest;
  const bare = { id: 'millstone', objects: [], rooms: undefined } as unknown as Parameters<typeof dress>[0];
  test('條件到了才出現，做完之後物件與台詞改變', () => {
    const { progress: p } = defaultSave();
    expect(stateOf(quest, p)).toBe('hidden');
    p.story.ch = { beat: 1, at: null, ending: 'bad' };
    expect([has(p, 'done:ch'), has(p, 'done:ch:good'), stateOf(quest, p)]).toEqual([true, false, 'hidden']);
    p.story.ch = { beat: 1, at: null, ending: 'good' };
    expect(stateOf(quest, p)).toBe('open');
    expect(questAt([quest], 'millstone', 'a', p)?.questId).toBe('q3-demo');
    expect(dress(bare, [quest], p).objects.map((o) => o.id)).toEqual(['cup']);
    p.story['q3-demo'] = { beat: 1, at: null, ending: null };
    expect([stateOf(quest, p), questAt([quest], 'millstone', 'a', p), questAt([quest], 'millstone', 'b', p)?.questId]).toEqual(['taken', undefined, 'q3-demo']);
    expect(changedTalk([quest], 'millstone', 'a', p)).toBeUndefined();
    p.story['q3-demo'] = { beat: 2, at: null, ending: 'kept' };
    expect([stateOf(quest, p), changedTalk([quest], 'millstone', 'a', p)]).toEqual(['done', ['謝謝']]);
    expect(dress(bare, [quest], p).objects.map((o) => o.id)).toEqual(['cup', 'gone']);
  });
  test('每一題都答過的殘卷才算證物，答錯也算讀過', () => {
    const { progress: p } = defaultSave(), s = stories.find((c) => c.chapterId === 'ch-g3-millstone-wall')!, first = Object.values(s.nodes).find((n) => n.type === 'passage')!;
    if (first.type !== 'passage') throw new Error('缺少殘卷');
    expect(evidenceOf([s], p)).toEqual([]);
    first.questions.forEach((x, i) => { if (i) p.seen[x.id] = 1; else p.wrongBook.push(x.id); });
    expect(evidenceOf([s], p).map((e) => e.title)).toEqual([first.title]);
  });
});
