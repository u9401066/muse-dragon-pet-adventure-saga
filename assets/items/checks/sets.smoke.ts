/** 套用 sets.patch 後，走同一條入袋、換裝、存讀和組隊路徑。 */
import { expect, test } from 'bun:test';
import '../../../src/ui/packs-all.ts';
import { content, itemById, scriptOf, sets, zoneById } from '../../../src/ui/content.ts';
import { perksIn, teamFor } from '../../../src/ui/useBattle.ts';
import items from '../../../src/content/items.json';
import gear from '../../../src/content/gear.json';
import { files } from '../../../src/content/goods/index.ts';
import finds from '../../../src/content/finds.json';
import { findFileSchema, itemFileSchema, type Gear } from '../../../src/content/schema.ts';
import { CAP, NO_PERKS, perksOf, setsWorn } from '../../../src/engine/gear.ts';
import { present, reachable, standTiles } from '../../../src/engine/map.ts';
import { apply, countOf, type GameAction } from '../../../src/save/actions.ts';
import { parseSave } from '../../../src/save/schema.ts';
import { defaultSave, SLOTS, type SaveData } from '../../../src/save/types.ts';

const now = new Date('2026-12-25T09:00:00Z');
const catalogue = [items, gear, ...files].flatMap(f => itemFileSchema.parse(f).items);
const wear = catalogue.filter((g): g is Gear => g.kind === 'gear');
const materials = catalogue.filter(i => i.kind === 'material').map(i => i.id);
const sources = findFileSchema.parse(finds);
const begin = (...ids: string[]) => {
  const save = defaultSave('旅人', 3, now);
  save.player.coins = 80;
  for (const item of new Set(ids)) save.inventory.push({ item, count: ids.filter(id => id === item).length });
  return save;
};
function act(s: SaveData, a: GameAction) {
  const result = apply(s, a, now, content);
  expect([a, result.refused]).toEqual([a, null]);
  return result.save;
}
function reject(s: SaveData, a: GameAction) {
  const before = structuredClone(s);
  const result = apply(s, a, now, content);
  expect(result.refused).not.toBeNull();
  expect(result.save).toEqual(before);
  expect(result.gains.coins).toBe(0);
}
const load = (s: SaveData) => parseSave(JSON.parse(JSON.stringify(s)));
const equip = (s: SaveData, item: string) => act(s, { type: 'equip', item });

test('十二個欄位都有可穿的實物，裝備代號不重複', () => {
  expect(new Set(wear.map(g => g.slot))).toEqual(new Set(SLOTS));
  expect(new Set(wear.map(g => g.id)).size).toBe(wear.length);
});

for (const g of wear) test(`穿戴、打磨、刻銘、讀檔與卸下：${g.name}`, () => {
  const item = g.id, mat = materials[0]!;
  const temper = (n: number): GameAction => ({ type: 'temper', item, with: Array<string>(n).fill(mat) });
  let s = equip(begin(item, ...Array<string>(6).fill(mat)), item);
  expect(s.equipment[g.slot]).toBe(item);
  expect(teamFor(s, 'stone-ox').perks[g.perk.kind]).toBe(g.perk.amount);
  reject(s, { type: 'sell', item });
  if (g.curse) {
    const side = g.curse.side, lift = { type: 'lift', item } as const;
    expect(perksIn(s)[side.kind]).toBe(-side.amount);
    reject(s, { type: 'equip', item });
    reject(s, temper(2));
    for (const other of wear.filter(i => i.slot === g.slot && i.id !== item)) {
      const otherSave = structuredClone(s);
      otherSave.inventory.push({ item: other.id, count: 1 });
      reject(otherSave, { type: 'equip', item: other.id });
    }
    s = act(s, { type: 'lose', foe: 'curse:' + item, back: 0.6 });
    expect(perksIn(s)[side.kind]).toBe(-side.amount);
    const result = apply(s, lift, now, content);
    expect([result.refused, result.gains.xp, result.gains.coins]).toEqual([null, 60, 20]);
    s = load(result.save);
    expect(s.progress.losses['curse:' + item]).toBeUndefined();
    expect(perksIn(s)[side.kind]).toBe(0);
    reject(s, lift);
  }
  if (['hint', 'stars', 'berry'].includes(g.perk.kind)) {
    reject(s, temper(2));
  } else {
    const base = Math.round(g.perk.amount * 100);
    for (const [times, cost] of [[1, 20], [2, 60]] as const) {
      const old = s.player.coins;
      s = load(act(s, temper(times * 2)));
      expect([s.player.coins, countOf(s, mat)]).toEqual([old - cost, times === 1 ? 4 : 0]);
      const after = (base + times * Math.max(1, Math.round(base / 4))) / 100;
      expect(teamFor(s, 'stone-ox').perks[g.perk.kind]).toBe(after);
    }
    s.inventory.push({ item: mat, count: 4 });
    s.player.coins = 200;
    reject(s, temper(4));
  }
  s = equip(s, item);
  expect(perksIn(s)).toEqual(NO_PERKS);
  if (s.progress.tempered[item]) reject(s, { type: 'sell', item });
});

for (const mat of materials) test(`材料逐件混用，扣料或退還：${mat}`, () => {
  const item = 'mill-blade', other = materials.find(i => i !== mat)!;
  const s = equip(begin(item, mat, other), item);
  const temper = (...ids: string[]): GameAction => ({ type: 'temper', item, with: ids });
  for (const a of [temper(mat), temper(mat, mat), temper(mat, item), temper(mat, 'star-berry')]) reject(s, a);
  reject({ ...s, player: { ...s.player, coins: 19 } }, temper(mat, other));
  const next = act(s, temper(mat, other));
  expect([countOf(next, mat), countOf(next, other), next.player.coins, perksIn(next).slash]).toEqual([0, 0, 60, 0.1]);
});

function collect(s: SaveData, g: Gear): SaveData {
  for (const [chapter, ids] of Object.entries(sources.endings)) if (ids.includes(g.id)) {
    const node = Object.values(scriptOf(chapter).nodes).find(n => n.type === 'ending');
    if (node?.type !== 'ending') throw Error(chapter);
    return act(s, { type: 'ending', chapter, ending: node.endingId });
  }
  for (const [zone, spots] of Object.entries(sources.spots)) for (const [object, id] of Object.entries(spots)) if (id === g.id) {
    if (['crossroads-inn', 'thunder-cliff', 'sealed-library'].includes(zone)) for (const done of [false, true]) {
      const town = present(zoneById(zone), done), area = reachable(town), o = town.objects.find(o => o.id === object);
      expect(o?.talk?.length).toBeGreaterThan(0);
      expect(standTiles(o!).some(([x, y]) => area.has(x + ',' + y))).toBe(true);
    }
    const open = { type: 'open', zone, object } as const, got = act(s, open);
    reject(got, open);
    return got;
  }
  throw Error(g.id + ' 找不到出處');
}

for (const grade of [3, 5] as const) test(`第 ${grade} 年級的套裝能從實際來源取得、穿齊且同時生效`, () => {
  let s = defaultSave('旅人', grade, now);
  const have = wear.filter(g => g.set?.endsWith('-' + grade));
  const active = sets.filter(set => have.some(g => g.set === set.id));
  expect(active.length).toBeGreaterThanOrEqual(grade === 3 ? 3 : 2);
  for (const set of active) {
    const parts = have.filter(g => g.set === set.id);
    const need = Math.max(...set.bonus.map(b => b.pieces));
    expect(new Set(parts.map(g => g.slot)).size).toBeGreaterThanOrEqual(need);
    for (const [idx, g] of parts.entries()) {
      s = equip(collect(s, g), g.id);
      const row = setsWorn(s.equipment, itemById, sets).find(r => r.name === set.name);
      expect(row?.count).toBe(idx + 1);
      expect(!!row?.text).toBe(set.bonus.some(b => b.pieces <= idx + 1));
      const expected = perksOf(s.equipment, itemById, [], [], s.sylvie);
      for (const bonus of sets) for (const b of bonus.bonus) {
        if (wear.filter(p => p.set === bonus.id && s.equipment[p.slot] === p.id).length >= b.pieces)
          expected[b.perk.kind] = Math.min(CAP[b.perk.kind], expected[b.perk.kind] + b.perk.amount);
      }
      const got = teamFor(load(s), 'stone-ox').perks;
      for (const k of Object.keys(expected) as (keyof typeof expected)[]) expect(got[k]).toBeCloseTo(expected[k], 8);
    }
  }
  expect(setsWorn(s.equipment, itemById, sets).filter(r => r.text)).toHaveLength(active.length);
  for (const g of have) s = equip(s, g.id);
  expect(setsWorn(s.equipment, itemById, sets)).toEqual([]);
});

test('套裝欄位錯置不重算，同一件只給一次，正負能力抵銷後歸零', () => {
  const s = equip(begin('mill-watch-blade'), 'mill-watch-blade');
  s.equipment.helm = s.equipment.belt = s.equipment.weapon;
  expect(setsWorn(s.equipment, itemById, sets)).toEqual([{ name: '麥鎮守望', count: 1, text: '' }]);
  expect(perksIn(s).slash).toBe(0.1);
  const t = ['debt-sword', 'door-shield', 'wayfarer-quilted-coat'].reduce(equip, begin('debt-sword', 'door-shield', 'wayfarer-quilted-coat'));
  expect(perksIn(t).guard).toBe(0);
});

test('打磨和學會技能後，全身的加成仍受上限保護', () => {
  const ids = ['debt-sword', 'snowpass-mittens', 'weir-shield', 'wayfarer-quilted-coat', 'clinging-ring', 'snowpass-helm', 'blue-quill'];
  let s = begin(...ids, ...Array<string>(6 * 6).fill(materials[0]!));
  s.player.coins = 1000;
  for (const item of ids) {
    s = equip(s, item);
    const g = itemById(item);
    if (g?.kind !== 'gear') throw Error(item);
    if (g.curse) s = act(s, { type: 'lift', item });
    if (g.perk.kind === 'hint') continue;
    for (const n of [2, 4]) s = act(s, { type: 'temper', item, with: Array<string>(n).fill(materials[0]!) });
  }
  s.sylvie.level = 20;
  s.sylvie.skills = ['dawn-drill', 'first-step', 'slant-moon', 'stand-firm', 'look-first', 'no-retreat', 'look-twice'];
  expect(perksIn(s)).toMatchObject({ slash: .4, guard: .35, time: .42, hint: 2 });
});
