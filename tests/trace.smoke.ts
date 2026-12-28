/** 世界的痕跡：做完的事要留在畫面上（docs/traces.md） */
import { describe, expect, test } from 'bun:test';
import { traceFileSchema, type Trace, type TraceFile, type Zone, type ZoneObject } from '../src/content/schema.ts';
import { activeTraces, artOf, leaveTraces, shareOf, stageOf } from '../src/engine/trace.ts';
import { defaultSave } from '../src/save/types.ts';
import { objectsOf } from '../src/engine/map.ts';
import { freshIn, sawFlags, townOf, viewOf } from '../src/ui/aims.ts';
import { quests, traceFiles, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { scripts } from '../src/ui/content.ts';
import { markObject, marksIn, realm, roadTraces } from '../src/ui/realm.ts';
import { foeOf } from '../src/ui/world/foe-map.ts';
import { bodyOf, isDrawn, settle, SHEETS } from '../src/ui/world/props.ts';
import { checkPlaces, loadWorld } from '../scripts/check-quests.ts';

const file = (traces: object[]): TraceFile => traceFileSchema.parse({ zone: 'town', stages: [0, 0.34, 0.67, 1].map((share) => ({ share, text: '一句話', see: ['一件事'] })), traces });
const prop = { id: 'tr-pot', from: 'done:q3-pot', kind: 'prop', sprite: 'barrel', name: '鍋子', at: [2, 2], talk: ['還是熱的。'] };
const town = { id: 'town', story: 'ch-town', spawn: [1, 1], rows: ['....', '....', '....', '....'], beats: [], objects: [{ id: 'desk', kind: 'clue', sprite: 'desk', name: '桌子', at: [3, 3], talk: ['一張桌子。'] }, { id: 'ann', kind: 'npc', sprite: 'woman', name: '安', at: [0, 3], talk: ['你好。'] }] } as unknown as Zone;
const progress = (...done: string[]) => { const p = defaultSave().progress; for (const d of done) { const [id, ending] = d.split(':'); p.story[id!] = { beat: 1, at: null, ending: ending ?? 'end', turns: [] }; } return p; };

describe('世界的痕跡', () => {
  test('每一筆留下的東西都畫得出來：有登記的圖、程式畫的圖，或是失名者。疊在別的東西上的失名者，也走失名者的畫法', async () => {
    const all = [...traceFiles.flatMap((f) => f.traces), ...roadTraces].filter((t) => t.sprite), has = (name: string) => !!SHEETS[name] || !!SHEETS[name.replace(/-lit$/, '')] || isDrawn(name);
    expect(all.length).toBeGreaterThan(50);
    // 換了樣子的人（swap）和人一樣，用鎮民的立牌
    const person = (t: (typeof all)[number]) => t.kind === 'npc' || t.kind === 'swap', drawn = (t: (typeof all)[number]) => { const name = settle(artOf(t)); return has(name) || !!foeOf(name) || (person(t) && has(bodyOf({ ...markObject(t as Trace), kind: 'npc' }))); };
    // 窗裡的盔甲還沒有圖（docs/trace-art-list.md 的 glove-flower）。疊在塔上的東西沒有圖就先不擺，畫好以後從這裡刪掉
    expect(all.filter((t) => !drawn(t)).map((t) => t.id)).toEqual(['tr-glove-flower']);
    expect(all.filter((t) => 'on' in t && t.on && foeOf(t.sprite!)).map((t) => t.id)).toContain('tr-straw-knight');
    // 直接拿名字去找立牌的圖，會變成一塊綠框黑底
    const zone = await Bun.file(new URL('../src/ui/world/ZoneScene.ts', import.meta.url)).text(), lay = zone.slice(zone.indexOf('private lay('), zone.indexOf('private glints'));
    expect(lay.indexOf('mapBody(')).toBeGreaterThan(0); expect(lay.indexOf('mapBody(')).toBeLessThan(lay.indexOf('props.look(')); expect(lay).toContain('textures.exists(look.key)');
  });
  test('做完才出現；不同的結局留下不同的東西', () => {
    const f = file([prop, { ...prop, id: 'tr-a', ending: 'a' }, { ...prop, id: 'tr-b', ending: 'b' }]);
    expect(activeTraces(f, progress(), 0)).toEqual([]);
    expect(activeTraces(f, progress('q3-pot:b'), 0).map((t) => t.id)).toEqual(['tr-pot', 'tr-b']);
  });
  test('鎮子的樣子照完成的比例一階一階往上', () => {
    const own = ['a', 'b'].map((questId) => ({ questId, zone: 'town' })), f = file([prop]);
    expect([progress(), progress('a'), progress('a', 'b'), progress('a', 'b', 'ch-town')].map((p) => stageOf(f, shareOf(town, own, p)))).toEqual([0, 0, 1, 3]);
  });
  test('只有兩件事的小地方，做到一半也看得出變化', () => {
    const own = [{ questId: 'a', zone: 'town' }], p = progress('ch-town');
    expect(shareOf(town, own, p)).toBe(0.5);
    p.story.a = { beat: 1, at: null, turns: [], ending: null };
    expect(shareOf(town, own, p)).toBe(0.75);
    p.story.a = { beat: 0, at: null, turns: [], ending: null };
    expect(shareOf(town, own, p)).toBe(0.5);
  });
  test('疊在桌上的不佔格子；任務優先，被佔的格子不擺', () => {
    const f = file([{ ...prop, on: 'desk' }, { ...prop, id: 'tr-late', at: [0, 3] }, { id: 'tr-go', from: 'done:q3-pot', kind: 'move', replaces: 'ann', at: [2, 0] }]);
    const p = progress('q3-pot'), after = leaveTraces(town, activeTraces(f, p, 0));
    expect(after.objects.map((o) => o.id)).toEqual(['desk', 'ann']);
    expect((after.objects[0] as ZoneObject).left?.map((t) => t.id)).toEqual(['tr-pot']);
    expect(after.objects[1]!.at).toEqual([2, 0]);
    // 安正要跟你說話，就留在原地；原來的地圖資料不能被改到
    expect(leaveTraces(town, activeTraces(f, p, 0), new Set(['ann'])).objects[1]!.at).toEqual([0, 3]);
    expect((town.objects[0] as ZoneObject).left).toBeUndefined();
  });
  test('糧倉的大字照孩子選的結局改寫', () => {
    const z = zones.find((e) => e.id === 'millstone')!, wall = (ending: string) => objectsOf(viewOf(z, progress(`ch-g3-millstone-wall:${ending}`))).find((o) => o.id === 'granary')!.wall;
    expect(wall('seventy-six')).toEqual({ text: '七十六', strike: true });
    expect(wall('fourth-count')?.strike).toBeUndefined();
    // 靠牆擺的東西不可以擋住字：字寫在糧倉左邊三格
    const all = traceFiles.find((f) => f.zone === 'millstone')!.traces.filter((t) => t.from.startsWith('done:')).map((t) => `${t.from.slice(5)}:${t.ending ?? 'end'}`);
    const left = objectsOf(viewOf(z, progress(...all))).find((o) => o.id === 'granary')!.left ?? [];
    expect(left.map((t) => t.id)).toContain('tr-first-day-list');
    expect(left.filter((t) => t.at && t.at[0] >= 7 && t.at[0] <= 9).map((t) => t.id)).toEqual([]);
  });
  test('看過的痕跡不再閃光', () => {
    const z = zones.find((e) => e.id === 'millstone')!, p = progress('ch-g3-millstone-wall:seventy-six', 'q3-ahoy-downstream'), shown = viewOf(z, p), fresh = freshIn(shown, p);
    expect(fresh.length).toBeGreaterThan(0);
    const o = objectsOf(shown).find((e) => e.id === fresh[0])!;
    p.flags.push(...sawFlags(o, p));
    expect(freshIn(viewOf(z, p), p)).not.toContain(o.id);
  });
  test('每個寫好的地方，每一件任務都留下看得見的東西，而且真的擺得出來', () => {
    const world = loadWorld();
    expect(checkPlaces({ ...world, quests: [...world.quests] }, 'millstone').problems).toEqual([]);
    for (const f of traceFiles) expect(townOf(zones.find((z) => z.id === f.zone)!, defaultSave().progress)?.stage).toBe(0);
    expect(quests.length).toBeGreaterThan(0);
  }, 30_000);
  test('鎮上多出來的小物件（detail-）都有圖，不會變成黑色方框', () => {
    const blank = traceFiles.flatMap((f) => f.traces).filter((t) => t.kind === 'prop' || t.kind === 'swap').map((t) => ({ id: t.id, key: t.sprite ?? '' })).filter((t) => t.key.startsWith('detail-') && !SHEETS[t.key]);
    expect(blank).toEqual([]);
  });
  test('大道旁的痕跡：故事真的存在、圖拿得到、擺在走得到的地方，做完才出現', () => {
    const boats = new Set(['tr-r-both-wave', 'tr-r-slow-boats', 'tr-r-either-end']); // 停在水上的船
    expect(new Set(roadTraces.map((t) => t.id)).size).toBe(roadTraces.length);
    for (const t of roadTraces) {
      const id = t.from.slice(5), s = scripts.find((e) => ('questId' in e ? e.questId : 'taleId' in e ? e.taleId : e.chapterId) === id);
      expect(s, `${t.id} 的 ${t.from}`).toBeDefined();
      if (t.ending) expect(Object.values(s!.nodes).some((n) => n.type === 'ending' && n.endingId === t.ending), `${t.id} 的結局 ${t.ending}`).toBe(true);
      expect(SHEETS[bodyOf(markObject(t))], `${t.id} 的圖`).toBeDefined();
      if (!boats.has(t.id)) expect(realm().dryLand(t.at[0], t.at[1]), `${t.id} 擺在走不到的地方`).toBe(true);
    }
    expect(marksIn(progress())).toEqual([]);
    expect(marksIn(progress('ch-g0-last-line')).length).toBeGreaterThan(0);
  });
});
