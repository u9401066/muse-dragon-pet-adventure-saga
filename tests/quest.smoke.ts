/** Smoke：支線接得上地圖，走得完，旗標與證物算得對（docs/story-format.md） */
import { steady } from '../src/engine/steady.ts';
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { itemFileSchema, foeFileSchema, questSchema, storyChapterSchema, zoneSchema, type Quest, type StoryNode, type Zone } from '../src/content/schema.ts';
import { isBlocked, objectsOf, present, reachable, roomZone, routeTo, safePosition, standTiles, step, TILE } from '../src/engine/map.ts';
import { atEnd, clarity, loudness, printsAlong } from '../src/engine/trail.ts';
import { passed, sealed, turnTo, unfinished, volumeOf, actOf, changedTalk, dress, evidenceOf, has, closedTo, nextStop, onOffer, partsDone, AT_ONCE, stateOf, trackedOf } from '../src/engine/quest.ts';
import { apart, absent } from '../src/engine/company.ts';
import { scriptAt } from '../src/engine/trigger.ts';
import { defaultSave } from '../src/save/types.ts';

const json = (p: string): unknown => JSON.parse(readFileSync(p, 'utf-8'));
const load = <T,>(dir: string, parse: (v: unknown) => T): T[] => readdirSync(`src/content/${dir}`).filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).map((f) => parse(json(`src/content/${dir}/${f}`)));
// 同年級、同學期的先後沿用遊戲地圖索引的檔名順序，不能依賴檔案系統列舉順序。
const zones = load('maps', (v) => zoneSchema.parse(v)).sort((a, b) => a.id.localeCompare(b.id)), stories = load('story', (v) => storyChapterSchema.parse(v)), quests = load('quests', (v) => questSchema.parse(v));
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

/** 前置任務整條鏈，加上自己：目標可能是前面的任務擺上去的人 */
const chains = new Map<Quest, Quest[]>(), named = new Map(quests.map((q) => [q.questId, quests.filter((x) => x.questId === q.questId)] as const));
const chain = (q: Quest): Quest[] => { let all = chains.get(q); if (!all) chains.set(q, (all = [...new Set([...(q.needs ?? []).flatMap((f) => (named.get(f.split(':')[1] ?? '') ?? []).flatMap(chain)), q])])); return all; };
const played = (q: Quest) => { const p = defaultSave().progress; for (const x of chain(q)) for (const f of x.needs ?? []) { const [, id, end] = f.split(':'); if (f.startsWith('done:')) p.story[id!] = { beat: 9, at: null, ending: end ?? 'x', turns: [] }; else p.flags.push(f); } return p; };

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
    const p = played(q);
    expect([q.needs?.includes(story) ?? false, stateOf(q, p)][1]).toBe('open');
    const full = dress(zone, chain(q), p), ids = objectsOf(full).map((o) => o.id);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
    for (const b of q.beats) expect(ids).toContain(b.object);
    for (const c of q.changes) expect([...ids, ...(q.adds ?? []).map((a) => a.id)]).toContain(c.object);
    const ends = Object.values(q.nodes).flatMap((n) => (n.type === 'ending' ? [n.endingId] : []));
    for (const id of q.leaves ?? []) expect([...ids, ...(q.adds ?? []).map((a) => a.id)]).toContain(id);
    for (const c of q.changes) if (c.ending) expect(ends).toContain(c.ending);
    for (const [i, b] of q.beats.entries()) { expect(b.until).toBe(q.beats[i + 1]?.at); expect(walk(q.nodes, b.at).has(b.until ?? b.at)).toBe(true); }
    // 新擺上去的東西不擋路，也都碰得到
    const seen = reachable(full);
    for (const o of full.objects) expect([o.id, standTiles(o).some(([c, r]) => seen.has(`${c},${r}`))]).toEqual([o.id, true]);
    for (const r of full.rooms ?? []) { const inner = roomZone(full, r.id), way = reachable(inner); expect(way.has(r.door.join(','))).toBe(true); for (const o of inner.objects) expect([o.id, standTiles(o).some(([c, w]) => way.has(`${c},${w}`))]).toEqual([o.id, true]); }
  });
});

describe('smoke：跟著線索走', () => {
  // 主線與支線都查：腳印踩得到、終點就在目標旁邊、埋著的東西走得上去
  const all = [...zones.map((z) => ({ id: z.id, zone: z, beats: z.beats })), ...quests.map((q) => ({ id: q.questId, zone: dress(zones.find((z) => z.id === q.zone)!, chain(q), played(q)), beats: q.beats }))];
  test('每一條線索都走得通，也找得到目標', () => {
    for (const { id, zone, beats } of all) for (const b of beats) {
      if (!b.trail) continue;
      const seen = reachable(zone), target = zone.objects.find((o) => o.id === b.object);
      expect([id, b.object, !!target]).toEqual([id, b.object, true]);
      for (const { way } of [b.trail, ...(b.trail.others ?? [])]) for (const p of way) expect(`${id} ${p} ${seen.has(p.join(","))}`).toBe(`${id} ${p} true`);
      for (const p of printsAlong(b.trail.way)) expect([id, 'blocked', isBlocked(zone, Math.floor(p.x / TILE), Math.floor(p.y / TILE))]).toEqual([id, 'blocked', false]);
      const [c, r] = b.trail.way.at(-1)!;
      expect([id, Math.hypot(target!.at[0] - c, target!.at[1] - r) <= 2]).toEqual([id, true]);
    }
  });
  test('埋著的東西踩得到，也不擋路', () => {
    for (const { id, zone } of all) { const seen = reachable(zone); for (const o of zone.objects) if (o.buried) expect([id, o.id, seen.has(o.at.join(','))]).toEqual([id, o.id, true]); }
  });
  test('越近越清楚，走遠就看不見；腳印左右交替', () => {
    expect([clarity(0), clarity(TILE * 9)]).toEqual([1, 0]);
    expect(clarity(TILE * 3.6, 0.2)).toBeGreaterThan(0);
    expect(loudness(0)).toBeGreaterThan(loudness(TILE * 5));
    expect(loudness(TILE * 99)).toBeGreaterThan(0);
    const prints = printsAlong([[0, 0], [4, 0], [4, 3]]);
    expect(prints.length).toBeGreaterThan(8);
    expect(prints.every((p, i) => i === 0 || p.foot !== prints[i - 1]!.foot)).toBe(true);
    expect([atEnd({ way: [[0, 0], [4, 3]] }, 4.5 * TILE, 3.5 * TILE), atEnd({ way: [[0, 0], [4, 3]] }, 0, 0)]).toEqual([true, false]);
  });
});

describe('smoke：支線進度', () => {
  /** 只有一章、章也走完了的小鎮 */
  const spot = { id: 'millstone', story: 'ch', beats: [], objects: [] } as unknown as Zone;
  const end: StoryNode = { type: 'ending', endingId: 'kept', title: '收好了', entry: '測試用的日記：我們把東西收回原來的地方，門關好，燈也熄了，隔天早上再來看一次，一樣也沒有少，大家才放心回家。' };
  const quest = { questId: 'q3-demo', zone: 'millstone', needs: ['done:ch:good'], beats: [{ object: 'a', at: 'n1', until: 'n2', objective: '一' }, { object: 'b', at: 'n2', objective: '二' }], adds: [{ id: 'cup', kind: 'clue', sprite: 'stone', name: '杯子', at: [1, 1] }, { id: 'gone', kind: 'clue', sprite: 'stone', name: '灰', at: [2, 1], when: 'after' }], changes: [{ object: 'a', talk: ['謝謝'] }], nodes: { n1: { type: 'narration', text: '一', next: 'n2' }, n2: end } } as unknown as Quest;
  const bare = { id: 'millstone', objects: [], rooms: undefined } as unknown as Parameters<typeof dress>[0];
  test('條件到了才出現，做完之後物件與台詞改變', () => {
    const { progress: p } = defaultSave();
    expect(stateOf(quest, p)).toBe('hidden');
    p.story.ch = { beat: 1, at: null, ending: 'bad', turns: [] };
    expect([has(p, 'done:ch'), has(p, 'done:ch:good'), stateOf(quest, p)]).toEqual([true, false, 'hidden']);
    p.story.ch = { beat: 1, at: null, ending: 'good', turns: [] };
    expect(stateOf(quest, p)).toBe('open');
    expect(scriptAt([quest], spot, 'a', p, [])).toBe('q3-demo');
    expect(dress(bare, [quest], p).objects.map((o) => o.id)).toEqual(['cup']);
    p.story['q3-demo'] = { beat: 1, at: null, ending: null, turns: [] };
    expect([stateOf(quest, p), scriptAt([quest], spot, 'a', p, []), scriptAt([quest], spot, 'b', p, [])]).toEqual(['taken', undefined, 'q3-demo']);
    expect(changedTalk([quest], 'millstone', 'a', p)).toBeUndefined();
    p.story['q3-demo'] = { beat: 2, at: null, ending: 'kept', turns: [] };
    expect([stateOf(quest, p), changedTalk([quest], 'millstone', 'a', p)]).toEqual(['done', ['謝謝']]);
    expect(dress(bare, [quest], p).objects.map((o) => o.id)).toEqual(['cup', 'gone']);
    // 依結局說不同的話；別的結局退回共用版
    const two = { ...quest, changes: [{ object: 'a', talk: ['共用'] }, { object: 'a', ending: p.story['q3-demo']!.ending!, talk: ['只有這個結局'] }] };
    expect(changedTalk([two], 'millstone', 'a', p)).toEqual(['只有這個結局']);
    p.story['q3-demo']!.ending = '別的';
    expect(changedTalk([two], 'millstone', 'a', p)).toEqual(['共用']);
  });
  test('同一個人有好幾件事做完，說的是最近那一件', () => {
    const { progress: p } = defaultSave(), about = (id: string) => ({ ...quest, questId: id, changes: [{ object: 'a', talk: [id] }] }) as unknown as Quest, end = { beat: 9, at: null, ending: 'x', turns: [] };
    p.story['q3-late'] = end; p.story['q3-early'] = end;
    expect(changedTalk([about('q3-early'), about('q3-late')], 'millstone', 'a', p)).toEqual(['q3-early']);
  });
  test('主線的下一幕最優先，做完才換下一幕', () => {
    const { progress: p } = defaultSave(), act = (n: number, needs: string) => ({ ...quest, questId: `m3-${n}`, thread: 'main', act: n, needs: [needs] }) as unknown as Quest;
    const list = [{ ...quest, questId: 'q3-side', needs: [] } as unknown as Quest, act(3, 'done:m3-2'), act(2, 'done:ch')];
    expect(actOf(list, 'millstone', p)).toBeUndefined();
    p.story.ch = { beat: 1, at: null, ending: 'x', turns: [] }; p.story['q3-side'] = { beat: 0, at: 'n1', ending: null, turns: [] };
    expect([actOf(list, 'millstone', p)?.questId, scriptAt(list, spot, 'a', p, [])]).toEqual(['m3-2', 'm3-2']);
    p.story['m3-2'] = { beat: 2, at: null, ending: 'x', turns: [] };
    expect(actOf(list, 'millstone', p)?.questId).toBe('m3-3');
  });
  test('每一題都答過的殘卷才算證物，答錯也算讀過', () => {
    const { progress: p } = defaultSave(), s = stories.find((c) => c.chapterId === 'ch-g3-millstone-wall')!, first = Object.values(s.nodes).find((n) => n.type === 'passage')!;
    if (first.type !== 'passage') throw new Error('缺少殘卷');
    expect(evidenceOf([s], p)).toEqual([]);
    first.questions.forEach((x, i) => { if (i) p.seen[x.id] = 1; else p.wrongBook.push(x.id); });
    expect(evidenceOf([s], p).map((e) => e.title)).toEqual([first.title]);
  });
});

describe('石磨鎮開場尋路', () => {
  const town = zones.find(z => z.id === 'millstone')!;
  const map = dress(present(town, false), quests, defaultSave().progress);
  const elder = map.objects.find(o => o.id === 'thomas')!;
  const goals = standTiles(elder);

  test('從鎮口、磨坊死角和舊存檔走到湯瑪身旁，不穿過支線的大秤或寶箱', () => {
    expect(map.objects.find(o => o.id === 'big-scale')?.at).toEqual([4, 11]);
    expect(safePosition(map, [236, 598])).toEqual([236, 598]);
    for (const saved of [null, [236, 598], [264, 648], [216, 552], [229, 648]] as const) {
      const [x, y] = safePosition(map, saved);
      const route = routeTo(map, x, y, goals);
      expect(route.length).toBeGreaterThan(0);
      let p = { x, y };
      for (const [tx, ty] of route) {
        // 每次走一小步，若轉彎抄過牆角或起點仍卡住，就到不了下一個格心。
        for (let i = 0; i < 16; i++) {
          const dx = tx - p.x, dy = ty - p.y, k = Math.min(1, 4 / Math.hypot(dx, dy));
          if (!dx && !dy) break;
          p = step(map, p.x, p.y, dx * k, dy * k);
        }
        expect(p).toEqual({ x: tx, y: ty });
      }
      expect(goals).toContainEqual([Math.floor(p.x / TILE), Math.floor(p.y / TILE)]);
    }
  });

  test('無路時不穿牆，已經站在目標格時只需回到格心', () => {
    expect(routeTo(map, 236, 598, [[4, 11], [5, 13]])).toEqual([]);
    expect(routeTo(map, 408, 264, goals)).toEqual([[408, 264]]);
  });
});

test('同一個地方最多四條支線、一人一件事；出現過的不會被擠掉，最後每一條都輪得到', () => {
  const p = defaultSave().progress, side = quests.filter((q) => q.thread !== 'main'), finish = (id: string) => { p.story[id] = { beat: 9, at: null, ending: 'x', turns: [] }; };
  const open = () => onOffer(quests, p).filter((q) => q.thread !== 'main' && ['open', 'taken'].includes(stateOf(q, p)));
  const seen = new Set<string>(); let before: string[] = [];
  const look = (ended?: string) => {
    // 旅伴不在身邊的時候，有她的都收著；before 留到人回來再比，一件也不能少
    if (apart(p)) return expect(open().filter((q) => !q.solo || absent('dragon', p))).toEqual([]);
    const now = open(), ids = now.map((q) => q.questId);
    for (const z of new Set(now.map((q) => q.zone))) {
      const here = now.filter((q) => q.zone === z);
      expect(here.length).toBeLessThanOrEqual(AT_ONCE);
      expect(new Set(here.map((q) => q.beats[0]!.object)).size).toBe(here.length);
    }
    expect(before.filter((id) => id !== ended && !ids.includes(id))).toEqual([]);
    ids.forEach((id) => seen.add(id)); before = ids;
  };
  look();
  // 先把主線走到底，再一條一條做支線；每次都先接下再做完
  for (const z of zones) { finish(z.story); look(); }
  for (const q of quests.filter((x) => x.thread === 'main').sort((a, b) => a.act! - b.act!)) { finish(q.questId); look(); }
  for (let i = 0; i < side.length && open().length; i++) {
    const q = open()[0]!;
    p.story[q.questId] = { beat: 1, at: null, ending: null, turns: [] }; look();
    finish(q.questId); look(q.questId);
  }
  expect(side.map((q) => q.questId).filter((id) => !seen.has(id))).toEqual([]);
}, 30_000);

test('城區的任務也是走到才下載：加進同一個陣列以後，城區的支線照樣看得到', () => {
  const late = quests.find((q) => q.thread !== 'main' && zones.find((z) => z.id === q.zone)?.ward)!, had = quests.filter((q) => q.zone !== late.zone), p = defaultSave().progress;
  for (const n of late.needs ?? []) if (n.startsWith('done:')) p.story[n.slice(5)] = { beat: 9, at: null, ending: 'done', turns: [] };
  expect(onOffer(had, p).filter((q) => q.zone === late.zone)).toEqual([]);
  had.push(...quests.filter((q) => q.zone === late.zone));
  expect(onOffer(had, p).filter((q) => q.zone === late.zone).length).toBeGreaterThan(0);
});

test('走到新的地方才下載那裡的任務：先算過一次委託，再加進同一個陣列，新的支線照樣看得到', () => {
  // 主線都走完的人：每個地方都有等人接的支線。最後一個地方當成還沒下載
  const p = defaultSave().progress;
  for (const q of quests) if (q.thread === 'main') p.story[q.questId] = { beat: 9, at: null, ending: 'done', turns: [] };
  for (const z of zones) p.story[z.story] = { beat: 9, at: null, ending: 'done', turns: [] };
  const late = onOffer(quests, p).filter((q) => q.thread !== 'main').at(-1)!, had = quests.filter((q) => q.zone !== late.zone);
  expect(onOffer(had, p).filter((q) => q.zone === late.zone)).toEqual([]);
  had.push(...quests.filter((q) => q.zone === late.zone));
  expect(onOffer(had, p).filter((q) => q.zone === late.zone).length).toBeGreaterThan(0);
});
test('edge：走到第二個地方，劇本才一包一包加進來，新來的委託照樣輪得到', () => {
  const p = defaultSave().progress, side = quests.filter((q) => q.thread !== 'main'), first = side.find((q) => q.needs?.length)!, pack = [first];
  for (const f of side.flatMap((q) => q.needs ?? [])) { const [, id, end] = f.split(':'); if (f.startsWith('done:') && !side.some((q) => q.questId === id)) p.story[id!] = { beat: 9, at: null, ending: end ?? 'x', turns: [] }; }
  onOffer(pack, p);
  pack.push(...quests.filter((q) => q !== first)); // 遊戲就是這樣加的：同一個陣列，後面多幾件
  expect(onOffer(pack, p).map((q) => q.questId)).toEqual(onOffer([...pack], p).map((q) => q.questId));
});

describe('smoke：任務指引', () => {
  const route = (grade: number) => [...zones].sort((a, b) => Number(!!b.home) - Number(!!a.home) || Math.abs(a.grade - grade) - Math.abs(b.grade - grade) || ['first', 'winter', 'second', 'summer'].indexOf(a.term) - ['first', 'winter', 'second', 'summer'].indexOf(b.term) || (a.seq ?? 0) - (b.seq ?? 0));
  for (const [grade, places] of [[3, ['millstone', 'three-lamps-harbor']], [5, ['north-store', 'silent-granary', 'thunder-cliff']]] as const)
    test(`${grade} 年級：每走完一幕都知道下一站，寒假走完就是第一部結尾`, () => {
      const p = defaultSave('測', grade).progress, stops: string[] = [];
      p.flags.push(`volume-${grade}`);
      for (let i = 0; i < 90 && !partsDone(route(grade), quests, p, grade).length; i++) {
        const z = nextStop(route(grade), quests, p, grade)!;
        expect(z?.id).toBeDefined();
        stops.push(z.id);
        p.story[p.story[z.story]?.ending ? actOf(quests, z.id, p)!.questId : z.story] = { beat: 9, at: null, ending: 'x', turns: [] };
      }
      expect([...new Set(stops)]).toEqual(['everlight', ...places]);
      // 幕數照劇本算，補新的幕不用回來改
      // 回長明城演的那幾幕，也算在這一卷裡
      expect(stops.length).toBe(1 + quests.filter((q) => q.thread === 'main' && q.zone === 'everlight' && q.needs?.includes(`volume-${grade}`)).length + places.reduce((n, id) => n + 1 + quests.filter((q) => q.thread === 'main' && q.zone === id).length, 0));
    });
  test('春天的地方，第一部走完才進得去；已經走過的存檔照常', () => {
    const inn = zones.find((z) => z.id === 'crossroads-inn')!, p = defaultSave().progress;
    expect(closedTo(inn, p)).toBe(true);
    expect(closedTo(inn, { ...p, flags: ['part-one-read-3'] })).toBe(false);
    p.story[inn.story] = { beat: 1, at: null, ending: null, turns: [] };
    expect(closedTo(inn, p)).toBe(false);
    // 國一的地點不用告示：還沒走到以前，大地圖上連名字也不會有
    for (const z of zones.filter((x) => x.grade < 7)) expect(!!z.closed).toBe(z.term === 'second' || z.term === 'summer');
  });
  test('東橋接在回頭礁後面、東境哨站接在風鈴哨塔後面，沒走過就先不開', () => {
    for (const [id, before] of [['east-bridge', 'm5-how-long-dark'], ['east-post', 'm3-walking-griffin']] as const) {
      const z = zones.find((x) => x.id === id)!, p = structuredClone(defaultSave().progress);
      p.flags.push(`volume-${z.grade}`, `part-one-read-${z.grade}`, `part-two-read-${z.grade}`);
      expect(z.after && quests.some((q) => q.questId === before) ? z.after : null).toBe(before);
      expect(closedTo(z, p)).toBe(true);
      p.story[before] = { beat: 9, at: null, ending: 'x', turns: [] };
      expect(closedTo(z, p)).toBe(false);
    }
  });
  test('第一部結尾看過以後，接著往春天走，走完就是第二部結尾', () => {
    const p = defaultSave('測', 3).progress;
    for (const z of zones) if (!z.closed) p.story[z.story] = { beat: 9, at: null, ending: 'x', turns: [] };
    for (const q of quests) if (q.thread === 'main' && !zones.find((z) => z.id === q.zone)!.closed) p.story[q.questId] = { beat: 9, at: null, ending: 'x', turns: [] };
    expect(partsDone(route(3), quests, p, 3).map((x) => x.id)).toEqual(['one']);
    expect(nextStop(route(3), quests, p, 3)).toBeUndefined();
    p.flags.push('part-one-read-3');
    expect(partsDone(route(3), quests, p, 3).map((x) => x.id)).toEqual(['one']);
    const next = nextStop(route(3), quests, p, 3)!;
    expect(next.id).toBe('crossroads-inn');
    // 春天的主線也走完，就是第二部結尾；只先走春天的，不會跳過第一部
    p.story[next.story] = { beat: 9, at: null, ending: 'x', turns: [] };
    const spring = quests.filter((q) => q.thread === 'main' && q.zone === next.id).length;
    for (let i = 0; i < spring; i++) { expect(partsDone(route(3), quests, p, 3)).toHaveLength(1); p.story[actOf(quests, next.id, p)!.questId] = { beat: 9, at: null, ending: 'x', turns: [] }; }
    expect(partsDone(route(3), quests, p, 3).map((x) => x.id)).toEqual(['one', 'two']);
    // 夏天的路，看過第二部的結尾頁才開
    const tower = zones.find((z) => z.id === 'chime-watch')!;
    expect(closedTo(tower, p)).toBe(true); expect(nextStop(route(3), quests, p, 3)).toBeUndefined(); p.flags.push('part-two-read-3');
    // 夏天九幕在兩個地方來回走：哨塔兩幕、哨站一幕、回哨塔、再回哨站走到底。走完才是第三部結尾
    const LAST_POST = quests.filter((q) => q.thread === 'main' && q.zone === 'east-post'), summer: string[] = [];
    for (let i = 0; i < 4 + LAST_POST.length; i++) {
      expect(partsDone(route(3), quests, p, 3)).toHaveLength(2);
      const z = nextStop(route(3), quests, p, 3)!; summer.push(z.id);
      p.story[p.story[z.story]?.ending ? actOf(quests, z.id, p)!.questId : z.story] = { beat: 9, at: null, ending: 'x', turns: [] };
    }
    expect(summer).toEqual(['chime-watch', 'chime-watch', 'east-post', 'chime-watch', ...LAST_POST.map(() => 'east-post')]);
    expect(partsDone(route(3), quests, p, 3).map((x) => x.id)).toEqual(['one', 'two', 'three']);
    p.flags = []; delete p.story['ch-g3-millstone-wall'];
    for (const q of quests) if (q.zone === 'millstone' && q.thread === 'main') delete p.story[q.questId];
    expect(partsDone(route(3), quests, p, 3)).toEqual([]);
  });
  test('五年級的夏天：回頭礁走完，再往東橋走，才是第三部結尾', () => {
    const p = structuredClone(defaultSave().progress), done = (id: string) => { p.story[id] = { beat: 9, at: null, ending: 'x', turns: [] }; };
    for (const z of route(5).filter((x) => x.term !== 'summer')) { done(z.story); for (const q of quests.filter((x) => x.zone === z.id && x.thread === 'main')) done(q.questId); }
    p.flags.push('volume-5', 'part-one-read-5', 'part-two-read-5');
    const summer: string[] = [], acts = (zone: string) => 1 + quests.filter((q) => q.zone === zone && q.thread === 'main').length, reef = acts('turnback-reef'), bridge = acts('east-bridge');
    for (let i = 0; i < reef + bridge; i++) {
      expect(partsDone(route(5), quests, p, 5)).toHaveLength(2);
      const z = nextStop(route(5), quests, p, 5)!; summer.push(z.id);
      done(p.story[z.story]?.ending ? actOf(quests, z.id, p)!.questId : z.story);
    }
    expect(summer).toEqual([...Array<string>(reef).fill('turnback-reef'), ...Array<string>(bridge).fill('east-bridge')]);
    expect(partsDone(route(5), quests, p, 5).map((x) => x.id)).toEqual(['one', 'two', 'three']);
  });
  test('後來補寫的幕：走過後面的舊存檔可以補看，不擋路、不叫人回頭；燈也不會熄', () => {
    const acts = quests.filter((q) => q.zone === 'millstone' && q.thread === 'main').sort((a, b) => a.act! - b.act!), gap = acts[0]!, last = acts.at(-1)!, town = zones.find((z) => z.id === 'millstone')!;
    const p = structuredClone(defaultSave('測', 3).progress);
    for (const id of [town.story, ...acts.slice(1).map((q) => q.questId)]) p.story[id] = { beat: 9, at: null, ending: 'x', turns: [] };
    expect(passed(gap.questId, quests, zones, p)).toBe(true);
    expect(actOf(quests, 'millstone', p, zones)).toBeUndefined(); expect(unfinished(town, quests, p, zones)).toBe(false);
    expect(nextStop(route(3), quests, p, 3)!.id).toBe('three-lamps-harbor');
    expect(scriptAt(quests, town, gap.beats[0]!.object, p, zones)).toBe(gap.questId); // 找到那個人，還是演得到
    // 新的一幕接在最後面，就照常往下走
    delete p.story[last.questId];
    expect(actOf(quests, 'millstone', p, zones)!.questId).toBe(last.questId);
  });
  describe('四年級五條支線升成主線、後來又補兩幕：從前的存檔不卡住、不重演', () => {
    const over = (p: Progress, ...ids: string[]) => { for (const id of ids) p.story[id] = { beat: 9, at: null, ending: 'x', turns: [] }; };
    /** 支線升上來的五幕，和後來才寫的兩幕（村子的名字、第五封信）：從前的存檔都沒有 */
    const RAISED = ['q4-chalk-line', 'q4-knocking-cook', 'q4-laundry-list', 'q4-missing-post', 'q4-oar-goes-west'] as const, ADDED = ['m4-salt-grass-end', 'm4-fifth-letter'] as const;
    const LATER: readonly string[] = [...RAISED, ...ADDED];
    type Progress = ReturnType<typeof defaultSave>['progress'];
    const town = (id: string) => zones.find((z) => z.id === quests.find((q) => q.questId === id)!.zone)!;
    const line = (zone: string) => quests.filter((q) => q.thread === 'main' && q.zone === zone).sort((a, b) => a.act! - b.act!).map((q) => q.questId);
    /** 四年級照讀的順序，每一幕。地點先後照遊戲的路線 */
    const book = route(4).filter((z) => !z.home && z.grade === 4).flatMap((z) => [z.story, ...line(z.id)]);
    /** 從前的存檔：走到 id 前一幕為止，升格的、新寫的幕一律還沒接 */
    const old = (upTo: string) => { const p = structuredClone(defaultSave('測', 4).progress); p.flags.push('volume-4', 'part-one-read-4', 'part-two-read-4'); over(p, zones.find((z) => z.home)!.story, ...book.slice(0, book.indexOf(upTo)).filter((id) => !LATER.includes(id))); return p; };
    /** 照手札一幕一幕走完這一卷，記下走過哪些 */
    const rest = (p: Progress) => {
      const told: string[] = [];
      for (let i = 0; i < 60; i++) {
        const z = nextStop(route(4), quests, p, 4); if (!z || z.grade !== 4) break;
        const id = p.story[z.story]?.ending ? actOf(quests, z.id, p, zones)!.questId : z.story;
        expect(p.story[id]?.ending).toBeFalsy(); // 做完的不會再叫人做一次
        told.push(id); over(p, id);
      }
      return told;
    };
    test('新的存檔：四十幕照順序走完，才看得到第三部結尾', () => {
      const p = old(book[0]!);
      expect(rest(p)).toEqual(book); expect(book).toHaveLength(40);
      expect(book.slice(book.indexOf('m4-one-seat'), book.indexOf('m4-wax-seal'))).toEqual(['m4-one-seat', 'm4-salt-grass-end', 'q4-knocking-cook']);
      expect(book.slice(book.indexOf('m4-unscraped-sheet'), book.indexOf('ch-g4-unseen-river') + 1)).toEqual(['m4-unscraped-sheet', 'm4-fifth-letter', 'ch-g4-unseen-river']);
      for (const id of LATER) expect(quests.find((q) => q.questId === id)!.thread).toBe('main');
      expect(partsDone(route(4), quests, p, 4).map((x) => x.id)).toEqual(['one', 'two', 'three']);
    });
    for (const id of LATER) {
      const q = quests.find((x) => x.questId === id)!, at = book.indexOf(id), next = book[at + 1];
      test(`${id}：從前做完的，不再演，直接走下一幕`, () => {
        const p = old(id); over(p, id);
        expect(stateOf(q, p)).toBe('done');
        expect(scriptAt(quests, town(id), q.beats[0]!.object, p, zones)).not.toBe(id);
        const told = rest(p); expect(told[0]).toBe(next); expect(told).not.toContain(id);
        expect(partsDone(route(4), quests, p, 4)).toHaveLength(3);
      });
      test(`${id}：從前做到一半的，照原來那一段接著演`, () => {
        for (const beat of q.beats.keys()) {
          const p = old(id); p.story[id] = { beat, at: beat ? null : 'a02', ending: null, turns: [] };
          expect(stateOf(q, p)).toBe('taken'); expect(actOf(quests, q.zone, p, zones)!.questId).toBe(id);
          expect(scriptAt(quests, town(id), q.beats[beat]!.object, p, zones)).toBe(id);
          expect(rest(p)).toEqual(book.slice(at));
        }
        // 做到一半，後面的主線卻已經走過了：留著可以接著演，不擋後面的路
        const later = [...book.slice(at + 1)], p = old(id); p.story[id] = { beat: 1, at: null, ending: null, turns: [] }; p.tracked = id;
        if (!next) p.flags.push('part-three-read-4'); else over(p, later[0]!);
        expect(trackedOf(quests, p)).toBe(q); expect(scriptAt(quests, town(id), q.beats[1]!.object, p, zones)).toBe(id);
        expect(rest(p)).toEqual(later.slice(1));
      });
      test(`${id}：沒接過、後面的主線已經走過的，變成補看，不擋路也不叫人回頭`, () => {
        const p = old(id), later = book.slice(at + 1);
        if (!next) p.flags.push('part-three-read-4'); else over(p, later[0]!);
        expect(passed(id, quests, zones, p)).toBe(true);
        expect(actOf(quests, q.zone, p, zones)?.questId).not.toBe(id);
        // 同一個人身上，前面還有一幕沒看過的，先演那一幕
        const ahead = book.slice(0, at).filter((x) => { const e = quests.find((y) => y.questId === x); return LATER.includes(x) && e?.zone === q.zone && e.beats[0]!.object === q.beats[0]!.object; });
        for (const x of ahead) { expect(scriptAt(quests, town(id), q.beats[0]!.object, p, zones)).toBe(x); over(p, x); }
        expect(scriptAt(quests, town(id), q.beats[0]!.object, p, zones)).toBe(id); // 找到那個人，還是演得到
        expect(rest(p)).toEqual(later.slice(1)); expect(partsDone(route(4), quests, p, 4)).toHaveLength(3);
        // 後一幕只走到一半也一樣
        if (next) { const half = old(id); half.story[next] = { beat: 1, at: null, ending: null, turns: [] }; expect(actOf(quests, q.zone, half, zones)?.questId ?? next).toBe(next); expect(rest(half)).toEqual(later); }
      });
    }
    test('洗衣單從前可以比〈半塊拓片〉早做：早做完的，那一幕照樣要走，後面也打得開', () => {
      for (const ending of ['x', null]) {
        const p = old('m4-half-rubbing'); p.story['q4-laundry-list'] = { beat: 1, at: null, ending, turns: [] };
        expect(passed('m4-half-rubbing', quests, zones, p)).toBe(false);
        const told = rest(p); expect(told[0]).toBe('m4-half-rubbing'); expect(told).toContain('m4-read-to-him'); expect(p.story['m4-unscraped-sheet']?.ending).toBe('x');
      }
    });
    test('敲門的廚子做到一半、還沒聽過鹹草尾的：接著敲門，村子的名字留著補看', () => {
      const p = old('q4-knocking-cook'), q = quests.find((x) => x.questId === 'm4-salt-grass-end')!; p.story['q4-knocking-cook'] = { beat: 2, at: null, ending: null, turns: [] };
      expect(actOf(quests, 'evening-bell', p, zones)!.questId).toBe('q4-knocking-cook'); expect(passed(q.questId, quests, zones, p)).toBe(true);
      expect(rest(p)).toEqual(book.slice(book.indexOf('q4-knocking-cook')));
    });
    test('紙坊從前走完了：還沒上牧場的，先陪希爾薇去石磨鎮；已經在牧場的，不叫人走回頭路', () => {
      const p = old('ch-g4-unseen-river');
      expect(nextStop(route(4), quests, p, 4)!.id).toBe('parchment-mill'); expect(actOf(quests, 'parchment-mill', p, zones)!.questId).toBe('m4-fifth-letter');
      expect(rest(p)).toEqual(book.slice(book.indexOf('m4-fifth-letter')));
      const there = old('ch-g4-unseen-river'); there.story['ch-g4-unseen-river'] = { beat: 1, at: null, ending: null, turns: [] };
      expect(nextStop(route(4), quests, there, 4)!.id).toBe('cloud-pasture'); expect(actOf(quests, 'parchment-mill', there, zones)).toBeUndefined();
    });
    test('剛走完五張紙條、還沒看結尾頁的，接著演埃德；看過結尾頁的不用回頭', () => {
      const p = old('q4-oar-goes-west');
      expect(partsDone(route(4), quests, p, 4)).toHaveLength(2); expect(nextStop(route(4), quests, p, 4)!.id).toBe('old-ferry');
      p.flags.push('part-three-read-4');
      expect(partsDone(route(4), quests, p, 4)).toHaveLength(3); expect(unfinished(town('q4-oar-goes-west'), quests, p, zones)).toBe(false);
    });
  });
  describe('支線升上來的三幕：編號不變，舊存檔不卡關、不重演', () => {
    const over = (p: ReturnType<typeof defaultSave>['progress'], ...ids: string[]) => { for (const id of ids) p.story[id] = { beat: 9, at: null, ending: 'x', turns: [] }; };
    const actsOf = (zone: string) => [zones.find((z) => z.id === zone)!.story, ...quests.filter((q) => q.zone === zone && q.thread === 'main').sort((a, b) => a.act! - b.act!).map((q) => q.questId)];
    /** 從這個存檔一路往下走，記下每一幕 */
    const walk = (zone: string, p: ReturnType<typeof defaultSave>['progress']) => { const seen: string[] = []; for (let q = actOf(quests, zone, p, zones); q && seen.length < 20; q = actOf(quests, zone, p, zones)) { seen.push(q.questId); over(p, q.questId); } return seen; };
    for (const [id, zone] of [['q5-steady-shepherd', 'thunder-cliff'], ['q6-attic-table', 'star-tower'], ['q6-ten-steps-a-day', 'road-tower']] as const) {
      const acts = actsOf(zone), i = acts.indexOf(id), town = zones.find((z) => z.id === zone)!, q = quests.find((x) => x.questId === id)!, grade = town.grade as 5 | 6;
      const save = (n: number) => { const p = structuredClone(defaultSave('測', grade).progress); over(p, ...acts.slice(0, n)); return p; };
      test(`${id}：新存檔照順序走到`, () => {
        expect(i).toBeGreaterThan(0);
        expect(walk(zone, save(1))).toEqual(acts.slice(1));
      });
      test(`${id}：從前做完了，不重演，直接接下一幕`, () => {
        const p = save(i); over(p, id);
        expect(actOf(quests, zone, p, zones)?.questId).toBe(acts[i + 1]);
        expect(walk(zone, p)).toEqual(acts.slice(i + 1));
      });
      test(`${id}：從前做到一半，從那一段接下去`, () => {
        for (const start of [i, acts.length]) { // 主線剛走到這裡；主線早就走完了
          const p = save(start);
          p.story[id] = { beat: 1, at: q.beats[1]!.at, ending: null, turns: [] };
          expect(scriptAt(quests, town, q.beats[1]!.object, p, zones)).toBe(id);
          if (start === i) expect(actOf(quests, zone, p, zones)!.questId).toBe(id);
          over(p, id);
          expect(walk(zone, p)).toEqual(acts.slice(start === i ? i + 1 : acts.length));
        }
      });
      test(`${id}：沒有接過，主線已經走到後面，只算補看`, () => {
        const p = save(acts.length); delete p.story[id];
        if (id === 'q5-steady-shepherd') p.story['ch-g5-missing-word'] = { beat: 0, at: 'a02', ending: null, turns: [] }; // 雷痕崖最後一幕，後面是封印書庫
        expect(passed(id, quests, zones, p)).toBe(true);
        expect(actOf(quests, zone, p, zones)).toBeUndefined(); expect(unfinished(town, quests, p, zones)).toBe(false);
        expect(scriptAt(quests, town, q.beats[0]!.object, p, zones)).toBe(id); // 要看還是看得到
        if (i < acts.length - 1) { // 下一幕才做到一半：留在那一幕，不叫人回頭
          const half = save(i); half.story[acts[i + 1]!] = { beat: 0, at: quests.find((x) => x.questId === acts[i + 1])!.beats[0]!.at, ending: null, turns: [] };
          expect(actOf(quests, zone, half, zones)!.questId).toBe(acts[i + 1]!);
          over(half, acts[i + 1]!); expect(walk(zone, half)).toEqual(acts.slice(i + 2));
        }
      });
    }
    test('〈來借宿的信使〉從前第一幕之後就能做：先做過它，前面的七幕一幕也不會被跳過', () => {
      const acts = actsOf('thunder-cliff');
      for (const n of [1, 3, 8]) for (const ending of ['x', null]) {
        const p = structuredClone(defaultSave('測', 5).progress); over(p, ...acts.slice(0, n));
        p.story['q5-steady-shepherd'] = { beat: 1, at: 'g01', ending, turns: [] };
        expect(walk('thunder-cliff', p)).toEqual(acts.slice(n).filter((id) => ending === null || id !== 'q5-steady-shepherd'));
      }
    });
    test('雷痕崖走完了、還沒進封印書庫的舊存檔：先補這一幕，再往西走', () => {
      const p = structuredClone(defaultSave('測', 5).progress), acts = actsOf('thunder-cliff'), library = zones.find((z) => z.id === 'sealed-library')!;
      for (const z of route(5).filter((x) => x.term !== 'summer' && x.id !== 'sealed-library')) over(p, ...actsOf(z.id));
      p.flags.push('volume-5', 'part-one-read-5');
      delete p.story['q5-steady-shepherd'];
      expect(nextStop(route(5), quests, p, 5)!.id).toBe('thunder-cliff'); expect(closedTo(library, p)).toBe(true);
      expect(actOf(quests, 'thunder-cliff', p, zones)!.questId).toBe('q5-steady-shepherd');
      over(p, acts.at(-1)!);
      expect(nextStop(route(5), quests, p, 5)!.id).toBe('sealed-library'); expect(closedTo(library, p)).toBe(false);
    });
  });
  test('五卷接著讀：上一卷讀完才翻得到下一卷，設定改回來也不會漏看', () => {
    const base = zones.find((z) => z.id === 'millstone')!, four = { ...base, id: 'four', grade: 4, story: 'ch-g4-x' } as Zone, seven = { ...base, id: 'seven', grade: 7, story: 'ch-g7-x' } as Zone;
    const two = route(3).filter((z) => z.home || z.grade === 3 || z.grade === 5), all = [...two, four, seven], p = structuredClone(defaultSave('測', 3).progress);
    expect(turnTo(all, p, 3)).toBe(3); p.flags.push('volume-3'); expect(turnTo(all, p, 3)).toBeUndefined();
    expect([sealed(four, p), closedTo(four, p), sealed(seven, p)]).toEqual([true, true, true]);
    p.flags.push('part-three-read-3');
    expect(turnTo(all, p, 3)).toBe(4); expect([sealed(four, p), sealed(seven, p)]).toEqual([false, true]);
    expect(turnTo(two, p, 3)).toBeUndefined(); // 下一卷還沒寫好，就留在這一卷
    expect(volumeOf(two, 4)).toBe(3); expect(volumeOf(all, 4)).toBe(4);
    // 新書走不到第五卷；從前走山路直接讀第五卷的存檔，原地接著讀，前面的也能回頭補
    const five = { ...base, id: 'five', grade: 5, story: 'ch-g5-x' } as Zone;
    p.flags = ['volume-3']; expect(sealed(five, p)).toBe(true);
    p.flags = ['volume-5']; expect([sealed(four, p), sealed(five, p), sealed(seven, p)]).toEqual([false, false, true]);
  });
  test('跟著的支線做完就放開', () => {
    const q = quests.find((x) => x.thread !== 'main' && x.beats.length > 1)!, p = { ...defaultSave().progress, tracked: q.questId };
    expect(trackedOf(quests, p)).toBeUndefined();
    p.story[q.questId] = { beat: 1, at: null, ending: null, turns: [] };
    expect(trackedOf(quests, p)).toBe(q);
    p.story[q.questId] = { beat: 2, at: null, ending: 'x', turns: [] };
    expect(trackedOf(quests, p)).toBeUndefined();
  });
});

test('smoke：時候沒到的門打不開，前一件事做完就開', () => {
  const z = structuredClone(zones.find((x) => x.id === 'millstone')!), p = defaultSave().progress, house = z.objects.find((o) => o.door)!;
  house.door!.needs = 'done:m3-line-46';
  const door = () => dress(z, [], p).objects.find((o) => o.id === house.id)!.door;
  expect(door()).toBeUndefined();
  p.story['m3-line-46'] = { beat: 9, at: null, ending: 'x', turns: [] };
  expect(door()?.to).toBe(house.door!.to);
});

test('選項的位置打散：同一題每次一樣，正解不會老是落在同一格', () => {
  expect(steady('s5-a/c1', 4)).toEqual(steady('s5-a/c1', 4));
  const spot = [0, 0, 0];
  for (let i = 0; i < 900; i++) spot[steady(`story-${i}/c01`, 3).indexOf(2)]!++;
  for (const n of spot) expect(n).toBeGreaterThan(240);
});

test('支線也可以有手札小註：有來源、讀完看得到，來源都是 https', () => {
  const noted = quests.map((q) => questSchema.parse(q)).filter((q) => q.remark);
  expect(noted.map((q) => q.questId)).toContain('q5-across-the-street');
  for (const q of noted) for (const u of q.remark!.sources) expect(`${q.questId} ${u.startsWith('https://')}`).toBe(`${q.questId} true`);
});

test('走了的人不再站在原地；補看以前的一幕還要找他時留著', () => {
  const p = defaultSave('測', 4).progress, zone = zones.find((z) => z.id === 'parchment-mill')!, ids = () => objectsOf(dress(zone, quests, p)).map((o) => o.id), end = { beat: 9, at: null, ending: 'x', turns: [] };
  expect(ids()).toContain('old-penman');
  for (const q of quests) if (q.zone === zone.id) p.story[q.questId] = { ...end };
  expect(ids().filter((id) => ['apprentice', 'old-penman'].includes(id))).toEqual([]);
  p.story['m4-same-word'] = { beat: scriptBeat('m4-same-word', 'old-penman'), at: null, ending: null, turns: [] };
  expect(ids()).toContain('old-penman');
});
const scriptBeat = (id: string, object: string) => quests.find((q) => q.questId === id)!.beats.findIndex((b) => b.object === object);
