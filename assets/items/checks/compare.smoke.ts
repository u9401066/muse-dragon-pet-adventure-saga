import { test, expect } from 'bun:test';
import '../../../src/ui/packs-all.ts';
import { itemById, sets } from '../../../src/ui/content.ts';
import { itemFileSchema } from '../../../src/content/schema.ts';
import items from '../../../src/content/items.json';
import gear from '../../../src/content/gear.json';
import { files } from '../../../src/content/goods/index.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { statsOf } from '../../../src/engine/stats.ts';
import { answer, cast, newDuel } from '../../../src/engine/duel.ts';
import { teamFor } from '../../../src/ui/useBattle.ts';
import { compareGear } from './compare.ts';

const all = [items, gear, ...files].flatMap(f => itemFileSchema.parse(f).items);
const wear = all.filter(g => g.kind === 'gear');
test('換裝預覽不改存檔，提醒詛咒、套裝門檻和不限時', () => {
  const s = defaultSave('旅人', 3);
  s.settings.time = 'off';
  const original = JSON.stringify(s);
  for (const g of wear) {
    const text = compareGear(s, g, itemById, sets);
    expect(text).toContain('換上後');
    if (g.curse) expect(text).toContain('解咒');
    if (g.perk.kind === 'time') expect(text).toContain('不限時');
    if (g.set) expect(text).toContain(sets.find(t => t.id === g.set)!.name);
  }
  expect(JSON.stringify(s)).toEqual(original);
});

test('旅伴頁的第一劍、合擊與龍息，和戰鬥裡真的打出來的相同；等級進度不超出這一級', () => {
  const s = defaultSave('旅人', 3);
  s.sylvie = { ...s.sylvie, battleXp: 80 * 9, level: 4 }; s.dragon.xp = 500; s.progress.subjects.math.mastery = 40;
  for (const g of wear) {
    if (g.perk.kind !== 'slash') continue;
    s.equipment[g.slot] = g.id;
    s.progress.lifted = [g.id];
    const team = teamFor(s, 'stone-ox'), stats = statsOf(s, team.perks);
    const d = newDuel(9999, team);
    for (const difficulty of [1, 2, 3] as const) {
      expect(answer(d, true, { difficulty }, { period: 3, power: 10 }, 0).dealt).toBe(stats.slash[difficulty].now);
    }
    expect(cast({ ...d, difficulty: 2, stars: 5 }, 'combo').dealt).toBe(stats.combo.now);
    expect(cast({ ...newDuel(9999, team), stars: 5 }, 'breath').dealt).toBe(stats.breaths.find((b) => b.id === 'fire')!.power.now);
    for (const x of [stats.sylvie, stats.dragon]) { expect(x.have).toBeGreaterThanOrEqual(0); expect(x.have).toBeLessThan(x.want); }
    s.equipment[g.slot] = null;
  }
});

test('穿上最後一件時，預覽有套裝加成，已鎖住的部位明說不可替換', () => {
  const s = defaultSave('旅人', 3);
  const set = wear.filter(g => g.set === 'road-3');
  const last = set.pop()!;
  for (const g of set) s.equipment[g.slot] = g.id;
  expect(compareGear(s, last, itemById, sets)).toContain('已生效');
  s.equipment.weapon = 'debt-sword';
  expect(compareGear(s, wear.find(g => g.id === 'ridge-sword')!, itemById, sets)).toContain('被鎖住');
});
