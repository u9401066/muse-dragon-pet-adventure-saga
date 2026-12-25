import { forceOf } from '../src/engine/breath.ts';
import { levelOf } from '../src/engine/growth.ts';
/** 旅伴頁的數值要和戰鬥真正算出來的一樣 */
import { describe, expect, test } from 'bun:test';
import { NO_PERKS } from '../src/engine/gear.ts';
import { cast, newDuel } from '../src/engine/duel.ts';
import { statsOf } from '../src/engine/stats.ts';
import { defaultSave } from '../src/save/types.ts';

describe('角色數值', () => {
  const save = defaultSave('小騎士', 3);
  save.sylvie = { ...save.sylvie, battleXp: 80 * 9, level: 4 }; save.dragon.xp = 500; save.progress.subjects.math.mastery = 40;
  const perks = { ...NO_PERKS, slash: 0.2, breath: 0.1 }, s = statsOf(save, perks);
  test('劍技、龍息與戰鬥公式相同', () => {
    const team = { perks, stage: save.dragon.stage, hunger: save.dragon.needs.hunger, sylvieLevel: 4, mastery: forceOf(save, 'fire') }, fresh = { ...newDuel(9999, team), stars: 5 };
    expect(cast({ ...fresh, team: { ...team, level: levelOf(save.dragon.xp) } }, 'breath').dealt).toBe(s.breaths.find((b) => b.id === 'fire')!.power.now);
    expect(s.slash[2].now).toBeGreaterThan(s.slash[2].base);
  });
  test('等級進度不會超出這一級', () => {
    for (const x of [s.sylvie, s.dragon]) { expect(x.have).toBeGreaterThanOrEqual(0); expect(x.have).toBeLessThan(x.want); }
    expect(s.sylvie).toEqual({ level: 4, have: 0, want: 80 * 7 });
  });
});
