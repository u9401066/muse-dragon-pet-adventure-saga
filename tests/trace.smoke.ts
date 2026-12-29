/** 世界的痕跡：做完的事要留在畫面上（docs/traces.md） */
import { describe, expect, test } from 'bun:test';
import { traceFileSchema, type TraceFile, type Zone, type ZoneObject } from '../src/content/schema.ts';
import { activeTraces, artOf, leaveTraces, shareOf, stageOf } from '../src/engine/trace.ts';
import { defaultSave } from '../src/save/types.ts';
import { objectsOf } from '../src/engine/map.ts';
import { freshIn, sawFlags, townOf, viewOf } from '../src/ui/aims.ts';
import { quests, traceFiles, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { scripts } from '../src/ui/content.ts';
import { markObject, marksIn, realm, roadTraces } from '../src/ui/realm.ts';
import { bodyOf, SHEETS } from '../src/ui/world/props.ts';
import { CLOSE } from '../src/ui/Telling.tsx';
import { checkPlaces, loadWorld } from '../scripts/check-quests.ts';

const file = (traces: object[]): TraceFile => traceFileSchema.parse({ zone: 'town', stages: [0, 0.34, 0.67, 1].map((share) => ({ share, text: '一句話', see: ['一件事'] })), traces });
const prop = { id: 'tr-pot', from: 'done:q3-pot', kind: 'prop', sprite: 'barrel', name: '鍋子', at: [2, 2], talk: ['還是熱的。'] };
const town = { id: 'town', story: 'ch-town', spawn: [1, 1], rows: ['....', '....', '....', '....'], beats: [], objects: [{ id: 'desk', kind: 'clue', sprite: 'desk', name: '桌子', at: [3, 3], talk: ['一張桌子。'] }, { id: 'ann', kind: 'npc', sprite: 'woman', name: '安', at: [0, 3], talk: ['你好。'] }] } as unknown as Zone;
const progress = (...done: string[]) => { const p = defaultSave().progress; for (const d of done) { const [id, ending] = d.split(':'); p.story[id!] = { beat: 1, at: null, ending: ending ?? 'end', turns: [] }; } return p; };

describe('世界的痕跡', () => {
  test('要數數量的東西查看時會放大：番薯三個階段和麥苗都認得，借同一張圖的馬鈴薯不放大', () => {
    const near = traceFiles.flatMap((f) => f.traces).filter((t) => CLOSE[artOf(t)]).map((t) => t.name);
    expect(near.sort()).toEqual(['冒芽的番薯', '分出去的番薯枝', '爬上窗框的番薯藤', '結霜的麥苗'].sort());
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
  test('疊在屋簷下的東西也換得掉：燕子窩孵出小燕子，位置不變，前一件不留', () => {
    const eave = { ...prop, id: 'tr-nest', at: [3, 3], on: 'desk', name: '燕子窩' }, chicks = { id: 'tr-chicks', from: 'stage:3', kind: 'swap', sprite: 'basket', name: '小燕子', replaces: 'tr-nest', talk: ['嘴巴一起張開。'] };
    const left = (...list: object[]) => (leaveTraces(town, file(list).traces).objects as ZoneObject[])[0]!.left?.map((t) => [t.id, t.name, t.at, t.sprite, t.talk]);
    expect(left(eave, chicks)).toEqual([['tr-chicks', '小燕子', [3, 3], 'basket', ['嘴巴一起張開。']]]);
    // 前一件還沒出現，就沒有東西可換
    expect(left(chicks)).toBeUndefined();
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
