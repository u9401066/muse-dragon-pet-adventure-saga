/** 碰一下，世界會回應（docs/react.md） */
import { describe, expect, test } from 'bun:test';
import { halted, QUIET, reactionOf, WAKES, type Call } from '../src/engine/react.ts';
import { quests, traceFiles, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { SFX_NAMES } from '../src/ui/audio.ts';

const thing = (name: string, sprite: string, kind: 'clue' | 'npc' | 'foe' | 'chest' | 'building' = 'clue', id = 'x') => ({ id, name, sprite, kind });
const placed = zones.flatMap((z) => [z, ...(z.rooms ?? [])].flatMap((r) => r.objects.map((o) => ({ z: z.id, o }))));

describe('東西會回應', () => {
  test('看名字認動物：羊會叫，羊圈的木柵不會；沒有借圖的東西各有各的反應', () => {
    const call = (...a: Parameters<typeof thing>) => reactionOf(thing(...a))?.call ?? null;
    expect([call('叫「湯匙」的羊', 'sheep'), call('羊圈的木柵', 'fence'), call('排隊的鵝', 'npc-goose', 'npc'), call('雞的牌子', 'detail-boat-tag'), call('草叢裡的小石牛', 'stone')]).toEqual(['baa', 'knock', 'quack', null, 'thud']);
    expect([call('水井', 'well'), call('爐火', 'hearth'), call('小龍的鼓', 'barrel'), call('乾草堆', 'haystack')]).toEqual(['splash', 'crackle', 'drum', 'rustle']);
  });
  test('人會自己說話、失名者要靠近、箱子有開箱聲：都不搶', () => {
    expect([thing('老木', 'man', 'npc'), thing('石像鬼', 'lion', 'foe'), thing('木箱', 'chest', 'chest')].map((o) => reactionOf(o))).toEqual([null, null, null]);
  });
  test('說明寫著推不動、不要摸、沒有點火的，碰了不出聲；名單上的東西真的都在地圖上', () => {
    for (const id of QUIET) expect([id, placed.some(({ o }) => o.id === id)]).toEqual([id, true]);
    for (const { o } of placed) if (QUIET.has(o.id)) expect(reactionOf(o)).toBeNull();
    const cold = placed.filter(({ z, o }) => reactionOf(o, z)?.call === 'crackle' && /冷掉|沒有點|罩起來/.test(o.name)).map(({ o }) => o.name);
    expect(cold).toEqual([]);
  });
  test('灰渡的煙停著不動，讀完天亮那一幕才往上飄；別的地方照常', () => {
    expect([halted('greyford'), halted('greyford', ['ch-g7-bread-still-hot']), halted('greyford', ['m7-before-daybreak']), halted('late-pear'), halted('seven-wells')]).toEqual([true, true, false, false, false]);
    expect(quests.some((q) => q.questId === 'm7-before-daybreak' && q.zone === 'greyford')).toBe(true);
  });
  test('時間停住的村子，醒來以前什麼都不動', () => {
    for (const [zone, at] of Object.entries(WAKES)) {
      const here = placed.filter(({ z }) => z === zone).map(({ o }) => o);
      expect(here.length).toBeGreaterThan(5);
      expect(here.flatMap((o) => reactionOf(o, zone, at - 1) ?? [])).toEqual([]);
      expect(here.some((o) => reactionOf(o, zone, at))).toBe(true);
    }
  });
  test('每一種聲音都有人用，也都放得出來；每個能走進去的地方至少有五樣東西會回應', () => {
    const all = [...placed.map(({ o }) => o), ...quests.flatMap((q) => q.adds ?? []), ...traceFiles.flatMap((f) => f.traces.flatMap((t) => 'name' in t && t.name ? [thing(t.name, ('sprite' in t && t.sprite) || '', t.kind === 'npc' ? 'npc' : 'clue', t.id)] : []))];
    const used = new Set<Call>(all.flatMap((o) => reactionOf(o)?.call ?? []));
    expect([...used].filter((c) => !SFX_NAMES.includes(c))).toEqual([]);
    for (const z of zones) expect([z.id, placed.filter((p) => p.z === z.id && reactionOf(p.o, z.id)).length >= 5]).toEqual([z.id, true]);
    const every: Record<Call, true> = { baa: true, meow: true, woof: true, cluck: true, quack: true, neigh: true, chirp: true, chime: true, splash: true, rustle: true, crackle: true, knock: true, thud: true, squeak: true, drum: true, pluck: true };
    expect([...used].sort()).toEqual((Object.keys(every) as Call[]).sort());
  });
  test('小龍接的話：一句話、臺灣用語', () => {
    const lines = [...new Set(placed.flatMap(({ o }) => reactionOf(o)?.thrice ?? []))];
    expect(lines.filter((l) => /[这们为说个湿污着裏]/.test(l) || l.length > 40)).toEqual([]);
  });
});
