/**
 * Edge case test 範例：邊界與異常（依 AGENTS.md / SPEC §6）
 * 需求值下限保護、封頂、熟練度邊界、工作 XP 每日封頂。
 */
import { describe, expect, test } from 'bun:test';
import { decayNeeds, NEED_FLOOR } from '../src/engine/dragon.ts';
import { comboStreakNeeded, critRate, slashDamage } from '../src/engine/battle.ts';
import { applyAnswer, workXpGain, WORK_XP_DAILY_CAP } from '../src/engine/mastery.ts';
import { defaultSave } from '../src/save/types.ts';

describe('edge：需求值與封頂邊界', () => {
  test('離線長假衰減停在下限 5，不餓死', () => {
    const needs = decayNeeds({ hunger: 80, energy: 80, mood: 70, bond: 10 }, 24 * 30);
    expect(needs.hunger).toBe(NEED_FLOOR);
    expect(needs.energy).toBe(NEED_FLOOR);
    expect(needs.mood).toBeGreaterThanOrEqual(NEED_FLOOR);
  });

  test('斬擊等級加成封頂 +40%、暴擊率封頂 40%', () => {
    const capped = slashDamage({ difficulty: 3, sylvieLevel: 999, streak: 0 });
    expect(capped).toBe(Math.round(30 * 1.4));
    expect(critRate(100, 100)).toBeLessThanOrEqual(0.4);
  });

  test('連攜門檻最低連對 3', () => {
    expect(comboStreakNeeded(0)).toBe(5);
    expect(comboStreakNeeded(100)).toBe(3);
    expect(comboStreakNeeded(9999)).toBe(3);
  });

  test('熟練度答錯不低於 0、答對不超過 100', () => {
    const save = defaultSave();
    const wrong = applyAnswer(save.progress.subjects.math, false, 1);
    expect(wrong.mastery).toBe(0);
    const maxed = applyAnswer(
      { answered: 99, correct: 99, mastery: 99, reach: 3, unitsDone: [] },
      true,
      3,
    );
    expect(maxed.mastery).toBe(100);
  });

  test('工作 XP 每日封頂 60，超額不累積', () => {
    const { gained, capped } = workXpGain(['emailHandled', 'councilDecision', 'taskDone', 'taskDone'], 50);
    expect(gained).toBe(WORK_XP_DAILY_CAP - 50);
    expect(capped).toBe(true);
  });
});
