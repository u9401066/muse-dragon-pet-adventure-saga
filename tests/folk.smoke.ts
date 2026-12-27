/** 認得你的人、順手幫忙、雙語牌子（docs/folk.md） */
import { describe, expect, test } from 'bun:test';
import { AGAIN, choreAt, DEAR, greeting, KNOWN, roundOf, taskOf, tend, TIP } from '../src/engine/folk.ts';
import { judge } from '../src/engine/hands-core.ts';
import { objectsOf } from '../src/engine/map.ts';
import { apply, type GameAction } from '../src/save/actions.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content, folkAt, folkFiles, quests, zoneById, zones } from '../src/ui/content.ts';
import { viewOf } from '../src/ui/aims.ts';
import '../src/ui/packs-all.ts';

const now = new Date('2026-12-27T12:00:00+08:00');
const does = (s: SaveData, a: GameAction) => apply(s, a, now, content);
const studied = (s: SaveData, n: number): SaveData => { const t = structuredClone(s); t.progress.subjects.math.answered += n; return t; };
const mill = folkAt('millstone')!, sacks = mill.chores[0]!;

describe('順手幫忙', () => {
  test('做完得到一點銅幣、被記得，東西換了說明；再答幾題以後又有得幫，三回輪流', () => {
    let s = defaultSave();
    expect(choreAt(mill, sacks.on, s.progress)).toBe(sacks);
    const once = does(s, { type: 'chore', zone: 'millstone', id: sacks.id });
    expect([once.refused, once.gains.coins, once.save.progress.helped.millstone]).toEqual([null, TIP, 1]);
    s = once.save;
    expect(choreAt(mill, sacks.on, s.progress)).toBeUndefined();
    expect(does(s, { type: 'chore', zone: 'millstone', id: sacks.id }).refused).toBe('not-ready');
    expect(objectsOf(viewOf(zoneById('millstone')!, s.progress)).find((o) => o.id === sacks.on)?.tended).toEqual(sacks.after.talk);
    s = studied(s, AGAIN);
    expect(choreAt(mill, sacks.on, s.progress)).toBe(sacks);
    expect(roundOf(sacks, s.progress)).toBe(sacks.rounds[1]!);
    expect(tend(zoneById('millstone')!, mill, s.progress)).toBe(zoneById('millstone')!);
  });
  test('沒有這件事就不給謝禮', () => {
    expect(does(defaultSave(), { type: 'chore', zone: 'millstone', id: 'c-none' }).refused).toBe('unknown');
    expect(does(defaultSave(), { type: 'chore', zone: 'three-lamps-harbor', id: sacks.id }).refused).toBe('unknown');
  });
  test('每一回都做得出來：正確的作答算對，一打開還沒動手的不算對', () => {
    for (const f of folkFiles) for (const c of f.chores) c.rounds.forEach((r, i) => {
      const t = taskOf(r.deed, `${c.id}/${r.prompt}`);
      expect([c.id, i, judge(t, t.accept[0]!)]).toEqual([c.id, i, true]);
      if (t.kind === 'order') expect([c.id, i, judge(t, t.items.map((_, n) => n).join())]).toEqual([c.id, i, false]);
      if (r.deed.kind === 'tiles') for (const also of r.deed.also) expect([c.id, i, [...also.replaceAll(' ', '')].sort().join('')]).toEqual([c.id, i, [...r.deed.words.join('').replaceAll(' ', '')].sort().join('')]);
    });
  });
});

describe('認得你的人', () => {
  test('沒幫過忙只說這個時候的話；幫過兩次認得你，五次很熟，熟人的話先說', () => {
    const say = (helped: number, turn = 0) => greeting(mill, 'rose', { helped: { millstone: helped } }, 'dawn', turn), line = (w: string) => mill.greet.rose!.find((l) => l.when === w)!.text;
    expect([say(0), say(KNOWN), say(DEAR), say(DEAR, 1), say(DEAR, 2)]).toEqual([line('dawn'), line('known'), line('dear'), line('known'), line('dawn')]);
    expect(greeting(mill, 'nobody', { helped: {} }, 'day', 0)).toBeUndefined();
  });
});

describe('內容', () => {
  test('人物、東西和牌子都真的在那個地方；句子不重複', () => {
    const seen = new Map<string, string>(), ids = new Set<string>();
    for (const f of folkFiles) {
      const z = zones.find((e) => e.id === f.zone)!, here = objectsOf(z), find = (id: string) => here.find((o) => o.id === id);
      const bad: string[] = [];
      for (const id of Object.keys(f.greet)) if (find(id)?.kind !== 'npc') bad.push(`${f.zone} 沒有 ${id} 這個人`);
      for (const c of f.chores) {
        const o = find(c.on); if (!o || o.kind === 'foe' || o.kind === 'chest') bad.push(`${c.id} 的 ${c.on} 不能放`);
        if (ids.has(c.id)) bad.push(`${c.id} 重複`); ids.add(c.id);
        if (quests.some((q) => q.zone === f.zone && q.changes.some((x) => x.object === c.on)) && o?.kind === 'building') bad.push(`${c.on} 已經被故事改過`);
      }
      for (const s of f.signs) if (!find(s.on)) bad.push(`${f.zone} 沒有 ${s.on}`);
      const said = [...Object.values(f.greet).flat().map((l) => l.text), ...f.chores.flatMap((c) => [c.ask, ...c.after.talk, ...c.rounds.flatMap((r) => [r.prompt, r.thanks])])];
      for (const t of said) { if (/希爾薇|騎士小姐/.test(t)) bad.push(`她不在的時候也會說到這句：${t}`); if (seen.has(t) && !/點出來。$/.test(t)) bad.push(`重複：${t}`); seen.set(t, f.zone); }
      expect(bad).toEqual([]);
    }
  });
});
